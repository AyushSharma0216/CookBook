<?php

namespace App\Http\Controllers;

use App\Models\Recipe;
use App\Models\User;
use App\Services\PreferenceService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use MongoDB\BSON\Regex;

/**
 * Live-search suggestion endpoint.
 *
 * Everything here is plain MongoDB aggregation via the laravel-mongodb
 * package — no Atlas Search, no Algolia, no Elastic. The trick is:
 *
 *   1. Cast the query into THREE regex patterns:
 *        - prefix   ^q           (highest weight)
 *        - word     (^|\s|-)q    (middle weight)
 *        - contains q anywhere   (low weight)
 *
 *   2. For queries with ≥4 chars, build a "fuzzy" subsequence regex
 *      (`p.{0,2}a.{0,2}n.{0,2}e.{0,2}e.{0,2}r`) so single-character typos
 *      and small omissions still match.
 *
 *   3. Use $regexMatch inside $addFields to compute a weighted _score
 *      per document, mix in a log-scaled popularity boost
 *      (`ln(likes_count + 1)`), then $sort by _score.
 *
 *   4. Return everything grouped by section: recipes / creators
 *      / collections / tags.
 */
class SearchController extends Controller
{
    public function __construct(protected PreferenceService $preferences)
    {
    }

    public function suggest(Request $request): JsonResponse
    {
        $q = trim((string) $request->query('q', ''));
        if ($q === '') {
            return response()->json([
                'q'           => '',
                'recipes'     => [],
                'creators'    => [],
                'collections' => [],
                'tags'        => [],
            ]);
        }

        // Defensive cap — nobody types a 200-char autocomplete query.
        if (strlen($q) > 60) $q = substr($q, 0, 60);

        $escaped = preg_quote($q, '/');

        $contains = new Regex($escaped, 'i');
        $prefix   = new Regex('^' . $escaped, 'i');
        $word     = new Regex('(^|[\s\-/])' . $escaped, 'i');

        // Fuzzy subsequence regex — only when the query is long enough that
        // it won't explode into spurious matches. e.g. "panre" -> p.{0,2}a.{0,2}n.{0,2}r.{0,2}e
        $fuzzy = null;
        if (mb_strlen($q) >= 4) {
            $chars = preg_split('//u', $escaped, -1, PREG_SPLIT_NO_EMPTY);
            $fuzzy = new Regex(implode('.{0,2}', $chars), 'i');
        }

        // Record this search as a preference signal — every word the
        // user typed counts as a tag/ingredient interest. We use a low
        // weight (WEIGHT_SEARCH = 3) so searching for something doesn't
        // drown out actual saves/likes.
        $userId = $request->session()->get('user_id');
        if ($userId) {
            // Split on whitespace + comma so "paneer, tomato" → ["paneer", "tomato"].
            $tokens = array_values(array_filter(
                preg_split('/[\s,]+/', strtolower($q)),
                fn ($t) => strlen($t) >= 3
            ));
            if (! empty($tokens)) {
                $this->preferences->record(
                    $userId,
                    PreferenceService::WEIGHT_SEARCH,
                    ['tags' => $tokens, 'ingredients' => $tokens]
                );
            }
        }

        return response()->json([
            'q'           => $q,
            'recipes'     => $this->searchRecipes($contains, $prefix, $word, $fuzzy),
            'creators'    => $this->searchCreators($contains, $prefix, $fuzzy),
            'collections' => $this->searchCollections($contains),
            'tags'        => $this->searchTags($contains),
        ]);
    }

    /* -------------------------------------------------------------------- */
    /* RECIPES                                                              */
    /* -------------------------------------------------------------------- */
    protected function searchRecipes(Regex $contains, Regex $prefix, Regex $word, ?Regex $fuzzy): array
    {
        $matchOr = [
            ['title'            => $contains],
            ['cuisine'          => $contains],
            ['category'         => $contains],
            ['description'      => $contains],
            ['tags'             => $contains],
            ['ingredients.name' => $contains],
            ['author_username'  => $contains],
        ];
        if ($fuzzy) {
            $matchOr[] = ['title' => $fuzzy];
            $matchOr[] = ['tags'  => $fuzzy];
        }

        $cursor = Recipe::raw(function ($collection) use ($matchOr, $contains, $prefix, $word, $fuzzy) {
            $scoreParts = [
                // Title is the strongest signal.
                ['$cond' => [
                    ['$regexMatch' => ['input' => ['$ifNull' => ['$title', '']], 'regex' => $prefix]],
                    140, 0,
                ]],
                ['$cond' => [
                    ['$regexMatch' => ['input' => ['$ifNull' => ['$title', '']], 'regex' => $word]],
                    80, 0,
                ]],
                ['$cond' => [
                    ['$regexMatch' => ['input' => ['$ifNull' => ['$title', '']], 'regex' => $contains]],
                    35, 0,
                ]],
                // Cuisine + category.
                ['$cond' => [
                    ['$regexMatch' => ['input' => ['$ifNull' => ['$cuisine', '']], 'regex' => $prefix]],
                    30, 0,
                ]],
                ['$cond' => [
                    ['$regexMatch' => ['input' => ['$ifNull' => ['$cuisine', '']], 'regex' => $contains]],
                    14, 0,
                ]],
                ['$cond' => [
                    ['$regexMatch' => ['input' => ['$ifNull' => ['$category', '']], 'regex' => $contains]],
                    12, 0,
                ]],
                // Author.
                ['$cond' => [
                    ['$regexMatch' => ['input' => ['$ifNull' => ['$author_username', '']], 'regex' => $contains]],
                    18, 0,
                ]],
                // Description is a weak signal — many words.
                ['$cond' => [
                    ['$regexMatch' => ['input' => ['$ifNull' => ['$description', '']], 'regex' => $contains]],
                    6, 0,
                ]],
                // Popularity boost — log-scaled so 1000 likes doesn't completely
                // drown out the relevance signal.
                ['$multiply' => [
                    ['$ln' => ['$add' => [['$ifNull' => ['$likes_count', 0]], 1]]],
                    4,
                ]],
                // Rating count is another popularity signal.
                ['$multiply' => [
                    ['$size' => ['$ifNull' => ['$ratings', []]]],
                    1.5,
                ]],
            ];
            // Fuzzy match earns half a normal title-contains hit.
            if ($fuzzy) {
                $scoreParts[] = ['$cond' => [
                    ['$regexMatch' => ['input' => ['$ifNull' => ['$title', '']], 'regex' => $fuzzy]],
                    18, 0,
                ]];
            }

            return $collection->aggregate([
                ['$match'     => ['$or' => $matchOr]],
                ['$addFields' => [
                    '_score' => ['$add' => $scoreParts],
                    // Project the ObjectId to a plain string here so the JSON
                    // response is `id: "abc123"` instead of `_id: {"$oid": "..."}`.
                    'id'     => ['$toString' => '$_id'],
                ]],
                ['$sort'      => ['_score' => -1, 'likes_count' => -1, 'created_at' => -1]],
                ['$limit'     => 6],
                ['$project'   => [
                    '_id'               => 0,
                    'id'                => 1,
                    'title'             => 1,
                    'cuisine'           => 1,
                    'category'          => 1,
                    'cook_time'         => 1,
                    'difficulty'        => 1,
                    'likes_count'       => 1,
                    'ratings'           => 1,
                    'author_username'   => 1,
                    'author_avatar_url' => 1,
                    // Include the uploaded photos + cover index so the
                    // search suggestion thumbnail matches the same
                    // image rendered everywhere else.
                    'photos'            => 1,
                    'cover_index'       => 1,
                ]],
            ]);
        });

        $out = [];
        foreach ($cursor as $doc) {
            $arr     = json_decode(json_encode($doc), true);
            $ratings = $arr['ratings'] ?? [];
            $arr['ratings_count'] = is_array($ratings) ? count($ratings) : 0;
            unset($arr['ratings']);
            $out[] = $arr;
        }
        return $out;
    }

    /* -------------------------------------------------------------------- */
    /* CREATORS (users)                                                     */
    /* -------------------------------------------------------------------- */
    protected function searchCreators(Regex $contains, Regex $prefix, ?Regex $fuzzy): array
    {
        $matchOr = [
            ['username' => $contains],
            ['bio'      => $contains],
            ['location' => $contains],
        ];
        if ($fuzzy) $matchOr[] = ['username' => $fuzzy];

        $cursor = User::raw(function ($collection) use ($matchOr, $contains, $prefix, $fuzzy) {
            $scoreParts = [
                ['$cond' => [
                    ['$regexMatch' => ['input' => ['$ifNull' => ['$username', '']], 'regex' => $prefix]],
                    120, 0,
                ]],
                ['$cond' => [
                    ['$regexMatch' => ['input' => ['$ifNull' => ['$username', '']], 'regex' => $contains]],
                    50, 0,
                ]],
                ['$cond' => [
                    ['$regexMatch' => ['input' => ['$ifNull' => ['$bio', '']], 'regex' => $contains]],
                    10, 0,
                ]],
                ['$cond' => [
                    ['$regexMatch' => ['input' => ['$ifNull' => ['$location', '']], 'regex' => $contains]],
                    8, 0,
                ]],
                ['$multiply' => [
                    ['$ln' => ['$add' => [['$ifNull' => ['$followers_count', 0]], 1]]],
                    5,
                ]],
            ];
            if ($fuzzy) {
                $scoreParts[] = ['$cond' => [
                    ['$regexMatch' => ['input' => ['$ifNull' => ['$username', '']], 'regex' => $fuzzy]],
                    20, 0,
                ]];
            }

            return $collection->aggregate([
                ['$match'     => ['$or' => $matchOr]],
                ['$addFields' => [
                    '_score' => ['$add' => $scoreParts],
                    'id'     => ['$toString' => '$_id'],
                ]],
                ['$sort'      => ['_score' => -1, 'followers_count' => -1]],
                ['$limit'     => 4],
                ['$project'   => [
                    '_id'             => 0,
                    'id'              => 1,
                    'username'        => 1,
                    'avatar_url'      => 1,
                    'bio'             => 1,
                    'location'        => 1,
                    'followers_count' => 1,
                ]],
            ]);
        });

        $out = [];
        foreach ($cursor as $doc) {
            $out[] = json_decode(json_encode($doc), true);
        }
        return $out;
    }

    /* -------------------------------------------------------------------- */
    /* COLLECTIONS — synthesized from cuisine/category groupings            */
    /* -------------------------------------------------------------------- */
    protected function searchCollections(Regex $contains): array
    {
        $cursor = Recipe::raw(function ($collection) use ($contains) {
            return $collection->aggregate([
                ['$match' => [
                    '$or' => [
                        ['cuisine'  => $contains],
                        ['category' => $contains],
                        ['tags'     => $contains],
                    ],
                ]],
                ['$facet' => [
                    'by_cuisine' => [
                        ['$match' => ['cuisine' => ['$ne' => null]]],
                        ['$group' => [
                            '_id'   => '$cuisine',
                            'count' => ['$sum' => 1],
                        ]],
                        ['$sort'  => ['count' => -1]],
                        ['$limit' => 3],
                    ],
                    'by_category' => [
                        ['$match' => ['category' => ['$ne' => null]]],
                        ['$group' => [
                            '_id'   => '$category',
                            'count' => ['$sum' => 1],
                        ]],
                        ['$sort'  => ['count' => -1]],
                        ['$limit' => 2],
                    ],
                ]],
            ]);
        });

        $out = [];
        foreach ($cursor as $facets) {
            $facets = json_decode(json_encode($facets), true);
            foreach ($facets['by_cuisine'] ?? [] as $row) {
                // Aggregation rows aren't guaranteed to have `_id` — a
                // recipe with a null cuisine bucket groups under `null`,
                // which json-encodes to a missing key.
                $val = $row['_id'] ?? null;
                if (! $val) continue;
                $out[] = [
                    'title'   => $val . ' classics',
                    'kind'    => 'cuisine',
                    'cuisine' => $val,
                    'count'   => $row['count'] ?? 0,
                ];
            }
            foreach ($facets['by_category'] ?? [] as $row) {
                $val = $row['_id'] ?? null;
                if (! $val) continue;
                $out[] = [
                    'title'    => 'Best ' . strtolower($val),
                    'kind'     => 'category',
                    'category' => $val,
                    'count'    => $row['count'] ?? 0,
                ];
            }
        }
        return array_slice($out, 0, 4);
    }

    /* -------------------------------------------------------------------- */
    /* TAGS + INGREDIENTS                                                   */
    /* -------------------------------------------------------------------- */
    protected function searchTags(Regex $contains): array
    {
        $cursor = Recipe::raw(function ($collection) use ($contains) {
            return $collection->aggregate([
                // Combine tags + ingredient names + dietary into one stream of terms.
                ['$project' => [
                    'terms' => [
                        '$concatArrays' => [
                            ['$ifNull' => ['$tags', []]],
                            ['$ifNull' => ['$dietary', []]],
                            ['$map' => [
                                'input' => ['$ifNull' => ['$ingredients', []]],
                                'as'    => 'i',
                                'in'    => '$$i.name',
                            ]],
                        ],
                    ],
                ]],
                ['$unwind' => '$terms'],
                ['$match'  => ['terms' => $contains]],
                ['$group'  => [
                    '_id'   => ['$toLower' => '$terms'],
                    'label' => ['$first' => '$terms'],
                    'count' => ['$sum' => 1],
                ]],
                ['$sort'  => ['count' => -1]],
                ['$limit' => 6],
            ]);
        });

        $out = [];
        foreach ($cursor as $doc) {
            $arr = json_decode(json_encode($doc), true);
            $label = (string) ($arr['label'] ?? $arr['_id'] ?? '');
            if (trim($label) === '') continue;
            $out[] = [
                'label' => $label,
                'count' => (int) ($arr['count'] ?? 0),
            ];
        }
        return $out;
    }
}
