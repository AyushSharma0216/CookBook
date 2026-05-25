<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\GuardsAccountAccess;
use App\Models\Recipe;
use App\Models\User;
use App\Services\NotificationService;
use App\Services\PreferenceService;
use App\Services\RecipeModerationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use MongoDB\BSON\Regex;

class RecipeController extends Controller
{
    use GuardsAccountAccess;

    public function __construct(
        protected RecipeModerationService $moderation,
        protected PreferenceService $preferences,
        protected NotificationService $notifications
    ) {}

    /** Recipes hidden from public feeds (threshold-based, not deleted). */
    protected function applyPublicVisibility($query, ?string $viewerId, ?User $viewer)
    {
        if ($this->moderation->isModerator($viewer)) {
            return $query;
        }

        return $query->where(function ($q) use ($viewerId) {
            $q->whereNull('moderation_status')
                ->orWhereIn('moderation_status', ['active', 'flagged']);

            if ($viewerId) {
                $q->orWhere('user_id', $viewerId);
            }
        });
    }

    /**
     * Convert a Recipe into a response array, decorated with computed
     * fields the frontend needs:
     *   - average_rating  (rounded to 1 decimal)
     *   - ratings_count
     *   - my_like         (boolean — is the current user liking this?)
     *   - my_rating       (1–5 if the current user has rated this, else null)
     */
    protected function decorate(Recipe $recipe, ?array $userLikes = [], ?string $userId = null): array
    {
        $arr     = $recipe->toArray();
        $ratings = $recipe->ratings ?? [];

        $sum   = 0;
        $count = 0;
        $myRating = null;
        foreach ($ratings as $r) {
            $score = (int) ($r['score'] ?? 0);
            $sum  += $score;
            $count++;
            if ($userId !== null && ($r['user_id'] ?? null) === $userId) {
                $myRating = $score;
            }
        }

        $arr['id']             = (string) $recipe->getKey();
        $arr['average_rating'] = $count > 0 ? round($sum / $count, 1) : 0;
        $arr['ratings_count']  = $count;
        $arr['my_like']        = in_array((string) $recipe->getKey(), $userLikes ?? [], true);
        $arr['my_rating']      = $myRating;
        $arr['likes_count']    = (int) ($recipe->likes_count ?? 0);

        // Normalize comments: ensure required fields exist + tag the
        // viewer's own comments with `mine` for the UI.
        $rawComments = is_array($recipe->comments ?? null) ? $recipe->comments : [];
        $arr['comments'] = array_map(function ($c) use ($userId) {
            if (! is_array($c)) return $c;
            $c['author']     = $c['author']     ?? 'chef';
            $c['handle']     = $c['handle']     ?? ($c['author'] ?? 'chef');
            $c['avatar']     = $c['avatar']     ?? null;
            $c['text']       = $c['text']       ?? '';
            $c['image']      = $c['image']      ?? null;
            $c['created_at'] = $c['created_at'] ?? null;
            $c['mine']       = $userId !== null
                && isset($c['user_id'])
                && (string) $c['user_id'] === (string) $userId;
            return $c;
        }, $rawComments);
        $arr['comments_count'] = count($arr['comments']);

        // Strip the raw ratings array from the public response (it contains
        // user_ids). Average + count + my_rating are enough for the UI.
        unset($arr['ratings']);

        return $arr;
    }

    /* -------------------------------------------------------------------- */
    /* GET /api/recipes/{id}/comments — public list                          */
    /* -------------------------------------------------------------------- */
    public function listComments(string $id, Request $request): JsonResponse
    {
        $recipe = Recipe::find($id);
        if (! $recipe) {
            return response()->json(['message' => 'Recipe not found.'], 404);
        }

        $userId = $request->session()->get('user_id');
        $raw    = is_array($recipe->comments ?? null) ? $recipe->comments : [];
        $normalized = array_map(function ($c) use ($userId) {
            if (! is_array($c)) return $c;
            $c['author']     = $c['author']     ?? 'chef';
            $c['handle']     = $c['handle']     ?? ($c['author'] ?? 'chef');
            $c['avatar']     = $c['avatar']     ?? null;
            $c['text']       = $c['text']       ?? '';
            $c['image']      = $c['image']      ?? null;
            $c['created_at'] = $c['created_at'] ?? null;
            $c['mine']       = $userId !== null
                && isset($c['user_id'])
                && (string) $c['user_id'] === (string) $userId;
            return $c;
        }, $raw);

        return response()->json(['comments' => $normalized]);
    }

    /* -------------------------------------------------------------------- */
    /* POST /api/recipes/{id}/comments — append a comment (auth)             */
    /* -------------------------------------------------------------------- */
    public function addComment(string $id, Request $request): JsonResponse
    {
        // Banned users can't comment.
        if ($resp = $this->blockIfBanned($request)) return $resp;

        $recipe = Recipe::find($id);
        if (! $recipe) {
            return response()->json(['message' => 'Recipe not found.'], 404);
        }

        $userId = $request->session()->get('user_id');
        $user   = User::find($userId);
        if (! $user) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        $data = $request->validate([
            'text'  => ['nullable', 'string', 'max:1500'],
            'image' => ['nullable', 'string'],
        ]);

        $text  = trim((string) ($data['text'] ?? ''));
        $image = $data['image'] ?? null;

        if ($text === '' && ! $image) {
            return response()->json(['message' => 'Comment is empty.'], 422);
        }

        $comment = [
            'id'         => (string) (new \MongoDB\BSON\ObjectId()),
            'author'     => $user->username,
            'handle'     => $user->username,
            'avatar'     => $user->avatar_url,
            'user_id'    => (string) $user->getKey(),
            'text'       => $text,
            'image'      => $image,
            'created_at' => now()->toIso8601String(),
        ];

        // Shadow ban: pretend the comment posted. We hand back the
        // commenter's own comment so their optimistic-swap logic resolves
        // cleanly, but we don't persist or surface it to anyone else.
        if ($this->isShadowBanned($request)) {
            $existing = is_array($recipe->comments ?? null) ? $recipe->comments : [];
            $comment['mine'] = true;
            return response()->json([
                'comment'  => $comment,
                'comments' => $existing,
            ], 201);
        }

        $existing = is_array($recipe->comments ?? null) ? $recipe->comments : [];
        $existing[] = $comment;
        $recipe->comments = $existing;
        $recipe->save();

        $comment['mine'] = true;

        return response()->json([
            'comment'  => $comment,
            'comments' => array_map(function ($c) use ($userId) {
                if (! is_array($c)) return $c;
                $c['mine'] = $userId !== null
                    && isset($c['user_id'])
                    && (string) $c['user_id'] === (string) $userId;
                return $c;
            }, $existing),
        ], 201);
    }

    /** Helper — get the signed-in user's liked recipe ids, or [] if guest. */
    protected function currentLikes(Request $request): array
    {
        $userId = $request->session()->get('user_id');
        if (! $userId) return [];
        $user = User::find($userId);
        return $user?->liked_recipe_ids ?? [];
    }

    /**
     * POST /api/recipes — publish a new recipe.
     */
    public function store(Request $request): JsonResponse
    {
        // Hard block — banned users get a 403 the frontend turns into
        // the "you are banned" modal.
        if ($resp = $this->blockIfBanned($request)) return $resp;

        $data = $request->validate([
            'title'           => ['required', 'string', 'min:3', 'max:200'],
            'cuisine'         => ['required', 'string', 'max:50'],
            'category'        => ['required', 'string', 'max:50'],
            'description'     => ['required', 'string', 'max:160'],
            'servings'        => ['required', 'integer', 'min:1', 'max:99'],
            'cook_time'       => ['nullable', 'string', 'max:50'],

            'ingredients'              => ['nullable', 'array'],
            'ingredients.*.qty'        => ['nullable', 'string', 'max:30'],
            'ingredients.*.unit'       => ['nullable', 'string', 'max:30'],
            'ingredients.*.name'       => ['nullable', 'string', 'max:120'],

            'steps'                    => ['nullable', 'array'],
            'steps.*'                  => ['nullable', 'string', 'max:600'],

            // User-uploaded photos as base64 data URLs (resized on the
            // client to ~1080px JPEG before upload). 6 photo cap to
            // keep the document under MongoDB's 16MB ceiling.
            'photos'                   => ['nullable', 'array', 'max:6'],
            'photos.*'                 => ['string', 'max:2000000'],

            // User-uploaded short video clips as base64 data URLs. Hard
            // cap at 2 clips, ~9MB encoded each, since MongoDB documents
            // top out at 16MB and we still need room for photos + text.
            'videos'                   => ['nullable', 'array', 'max:2'],
            'videos.*'                 => ['string', 'max:9000000'],

            'video_urls'               => ['nullable', 'array'],
            'video_urls.*'             => ['nullable', 'url', 'max:500'],
            'cover_index'              => ['nullable', 'integer', 'min:0'],
            'photo_count'              => ['nullable', 'integer', 'min:0'],
            'video_count'              => ['nullable', 'integer', 'min:0'],

            'tags'                     => ['nullable', 'array'],
            'tags.*'                   => ['string', 'max:30'],

            'dietary'                  => ['nullable', 'array'],
            'dietary.*'                => ['string', 'max:30'],

            'difficulty'               => ['nullable', 'string', 'in:Easy,Medium,Hard'],

            'allergens'                => ['nullable', 'array'],
            'allergens.*'              => ['string', 'max:30'],

            'allow_comments'           => ['nullable', 'boolean'],
            'allow_save'               => ['nullable', 'boolean'],
        ]);

        $userId = $request->session()->get('user_id');
        $user   = User::find($userId);

        $data['user_id']           = $userId;
        $data['author_username']   = $user?->username;
        $data['author_avatar_url'] = $user?->avatar_url;
        $data['likes_count']       = 0;
        $data['ratings']           = [];
        $data['report_count']      = 0;
        $data['moderation_status'] = 'active';

        // Strip empty ingredient rows and empty steps before saving.
        if (! empty($data['ingredients'])) {
            $data['ingredients'] = array_values(array_filter(
                $data['ingredients'],
                fn ($row) => ! empty($row['name'])
            ));
        }
        if (! empty($data['steps'])) {
            $data['steps'] = array_values(array_filter(
                $data['steps'],
                fn ($s) => trim($s ?? '') !== ''
            ));
        }
        if (! empty($data['video_urls'])) {
            $data['video_urls'] = array_values(array_filter(
                $data['video_urls'],
                fn ($u) => trim($u ?? '') !== ''
            ));
        }

        // Shadow ban: pretend the publish worked but don't persist. The
        // author sees their optimistic UI; on the next refresh nothing
        // is there because the recipe was never saved.
        if ($this->isShadowBanned($request)) {
            $fake = array_merge($data, [
                'id'            => 'shadow-' . uniqid('', true),
                'average_rating'=> 0,
                'ratings_count' => 0,
                'my_like'       => false,
                'my_rating'     => null,
                'comments'      => [],
                'comments_count'=> 0,
            ]);
            return response()->json([
                'message' => 'Recipe published successfully.',
                'recipe'  => $fake,
            ], 201);
        }

        $recipe = Recipe::create($data);

        // Publishing your own recipe is a strong implicit signal about
        // what you like to cook with — record those tags + cuisine.
        $this->preferences->recordFromRecipe(
            $userId,
            PreferenceService::WEIGHT_PUBLISH,
            $recipe
        );

        if ($user) {
            $this->notifications->notifyFollowers(
                $user,
                'recipe',
                "@{$user->username} published a new recipe: {$recipe->title}",
                '/recipes/' . $recipe->getKey(),
                (string) $recipe->getKey()
            );
        }

        return response()->json([
            'message' => 'Recipe published successfully.',
            'recipe'  => $this->decorate($recipe, [], $userId),
        ], 201);
    }

    /**
     * PATCH /api/recipes/{id} — owner-only update.
     *
     * Same validation as store() but everything is `sometimes` so the
     * caller can patch any subset of fields. We refuse with 403 if the
     * recipe doesn't belong to the signed-in user. Engagement-related
     * fields (likes_count, ratings, viewers, etc.) are intentionally
     * NOT writable here — those have dedicated endpoints.
     */
    public function update(string $id, Request $request): JsonResponse
    {
        $recipe = Recipe::find($id);
        if (! $recipe) {
            return response()->json(['message' => 'Recipe not found.'], 404);
        }

        $userId = $request->session()->get('user_id');
        if ($recipe->user_id !== $userId) {
            return response()->json(['message' => 'Forbidden.'], 403);
        }

        $data = $request->validate([
            'title'           => ['sometimes', 'string', 'min:3', 'max:200'],
            'cuisine'         => ['sometimes', 'string', 'max:50'],
            'category'        => ['sometimes', 'string', 'max:50'],
            'description'     => ['sometimes', 'string', 'max:160'],
            'servings'        => ['sometimes', 'integer', 'min:1', 'max:99'],
            'cook_time'       => ['sometimes', 'nullable', 'string', 'max:50'],

            'ingredients'         => ['sometimes', 'array'],
            'ingredients.*.qty'   => ['nullable', 'string', 'max:30'],
            'ingredients.*.unit'  => ['nullable', 'string', 'max:30'],
            'ingredients.*.name'  => ['nullable', 'string', 'max:120'],

            'steps'   => ['sometimes', 'array'],
            'steps.*' => ['nullable', 'string', 'max:600'],

            'photos'        => ['sometimes', 'array', 'max:6'],
            'photos.*'      => ['string', 'max:2000000'],

            'videos'        => ['sometimes', 'array', 'max:2'],
            'videos.*'      => ['string', 'max:9000000'],

            'video_urls'    => ['sometimes', 'array'],
            'video_urls.*'  => ['nullable', 'url', 'max:500'],
            'cover_index'   => ['sometimes', 'nullable', 'integer', 'min:0'],
            'photo_count'   => ['sometimes', 'nullable', 'integer', 'min:0'],
            'video_count'   => ['sometimes', 'nullable', 'integer', 'min:0'],

            'tags'   => ['sometimes', 'array'],
            'tags.*' => ['string', 'max:30'],

            'dietary'   => ['sometimes', 'array'],
            'dietary.*' => ['string', 'max:30'],

            'difficulty' => ['sometimes', 'nullable', 'string', 'in:Easy,Medium,Hard'],

            'allergens'   => ['sometimes', 'array'],
            'allergens.*' => ['string', 'max:30'],

            'allow_comments' => ['sometimes', 'boolean'],
            'allow_save'     => ['sometimes', 'boolean'],
        ]);

        // Clean empty rows from collection-style fields (same logic as
        // store()) so an edit doesn't leave ghost ingredients/steps.
        if (array_key_exists('ingredients', $data)) {
            $data['ingredients'] = array_values(array_filter(
                $data['ingredients'] ?? [],
                fn ($row) => ! empty($row['name'])
            ));
        }
        if (array_key_exists('steps', $data)) {
            $data['steps'] = array_values(array_filter(
                $data['steps'] ?? [],
                fn ($s) => trim($s ?? '') !== ''
            ));
        }
        if (array_key_exists('video_urls', $data)) {
            $data['video_urls'] = array_values(array_filter(
                $data['video_urls'] ?? [],
                fn ($u) => trim($u ?? '') !== ''
            ));
        }

        $recipe->fill($data);
        $recipe->save();

        $likes = $this->currentLikes($request);

        return response()->json([
            'message' => 'Recipe updated.',
            'recipe'  => $this->decorate($recipe, $likes, $userId),
        ]);
    }

    /**
     * GET /api/recipes — public feed (newest 50).
     * When a user is signed in, their own recipes are filtered out so the
     * home feed always shows other cooks' work.
     */
    public function index(Request $request): JsonResponse
    {
        $userId  = $request->session()->get('user_id');
        $viewer  = $userId ? User::find($userId) : null;
        $likes   = $this->currentLikes($request);

        $query = Recipe::orderBy('created_at', 'desc');
        $query = $this->applyPublicVisibility($query, $userId, $viewer);
        if ($userId) {
            $query->where('user_id', '!=', $userId);
        }

        $recipes = $query->take(50)->get();

        return response()->json([
            'recipes' => $recipes->map(fn ($r) => $this->decorate($r, $likes, $userId)),
        ]);
    }

    /**
     * GET /api/recipes/mine — the signed-in user's own recipes.
     */
    public function mine(Request $request): JsonResponse
    {
        $userId  = $request->session()->get('user_id');
        $likes   = $this->currentLikes($request);

        $recipes = Recipe::where('user_id', $userId)
            ->orderBy('created_at', 'desc')
            ->get();

        return response()->json([
            'recipes' => $recipes->map(fn ($r) => $this->decorate($r, $likes, $userId)),
        ]);
    }

    /**
     * GET /api/recipes/saved — recipes the signed-in user has bookmarked.
     */
    public function saved(Request $request): JsonResponse
    {
        $userId = $request->session()->get('user_id');
        $user   = User::find($userId);

        $ids = $user?->saved_recipe_ids ?? [];

        $recipes = empty($ids)
            ? collect()
            : Recipe::whereIn('_id', $ids)->orderBy('created_at', 'desc')->get();

        $likes = $user?->liked_recipe_ids ?? [];

        return response()->json([
            'recipes' => $recipes->map(fn ($r) => $this->decorate($r, $likes, $userId)),
            'saved_ids' => $ids,
        ]);
    }

    /**
     * GET /api/recipes/{id}
     */
    public function show(string $id, Request $request): JsonResponse
    {
        $recipe = Recipe::find($id);
        if (! $recipe) {
            return response()->json(['message' => 'Recipe not found.'], 404);
        }

        $userId = $request->session()->get('user_id');
        $viewer = $userId ? User::find($userId) : null;

        if (! $this->moderation->canViewRecipe($recipe, $userId, $viewer)) {
            return response()->json([
                'message' => 'This recipe is not available.',
            ], 404);
        }

        $likes = $this->currentLikes($request);

        // Record a low-weight "view" signal so the For-You feed learns
        // from what the user actually clicks into. Author viewing their
        // own recipe is excluded — that's not preference data.
        if ($userId && $recipe->user_id !== $userId) {
            $this->preferences->recordFromRecipe(
                $userId,
                PreferenceService::WEIGHT_VIEW,
                $recipe
            );
        }

        return response()->json([
            'recipe' => $this->decorate($recipe, $likes, $userId),
        ]);
    }

    /**
     * POST /api/recipes/{id}/save — toggle save / unsave.
     */
    public function toggleSave(string $id, Request $request): JsonResponse
    {
        $recipe = Recipe::find($id);
        if (! $recipe) {
            return response()->json(['message' => 'Recipe not found.'], 404);
        }

        $userId = $request->session()->get('user_id');
        $user   = User::find($userId);
        if (! $user) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        $ids   = $user->saved_recipe_ids ?? [];
        $saved = in_array($id, $ids, true);

        if ($saved) {
            $ids = array_values(array_filter($ids, fn ($x) => $x !== $id));
        } else {
            $ids[] = $id;
            // Only record on the "+save" half of the toggle. Unsaving
            // doesn't decrement — the preference signal is permanent
            // and decays naturally as other tags accumulate weight.
            $this->preferences->recordFromRecipe(
                $userId,
                PreferenceService::WEIGHT_SAVE,
                $recipe
            );
        }

        $user->saved_recipe_ids = $ids;
        $user->save();

        return response()->json([
            'saved'     => ! $saved,
            'saved_ids' => $ids,
            'message'   => $saved ? 'Removed from saved.' : 'Saved.',
        ]);
    }

    /**
     * POST /api/recipes/{id}/like — toggle like.
     * Also keeps the recipe's denormalized `likes_count` in sync.
     */
    public function toggleLike(string $id, Request $request): JsonResponse
    {
        $recipe = Recipe::find($id);
        if (! $recipe) {
            return response()->json(['message' => 'Recipe not found.'], 404);
        }

        $userId = $request->session()->get('user_id');
        $user   = User::find($userId);
        if (! $user) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        $ids   = $user->liked_recipe_ids ?? [];
        $liked = in_array($id, $ids, true);

        if ($liked) {
            $ids = array_values(array_filter($ids, fn ($x) => $x !== $id));
            $recipe->likes_count = max(0, ((int) $recipe->likes_count) - 1);
        } else {
            $ids[] = $id;
            $recipe->likes_count = ((int) $recipe->likes_count) + 1;
            // Record the like as a preference signal — but only on the
            // +like half (un-liking is silent).
            $this->preferences->recordFromRecipe(
                $userId,
                PreferenceService::WEIGHT_LIKE,
                $recipe
            );
        }

        $user->liked_recipe_ids = $ids;
        $user->save();
        $recipe->save();

        return response()->json([
            'liked'       => ! $liked,
            'likes_count' => (int) $recipe->likes_count,
        ]);
    }

    /**
     * POST /api/recipes/{id}/rate — set or update the signed-in user's rating.
     */
    public function rate(string $id, Request $request): JsonResponse
    {
        $data = $request->validate([
            'score' => ['required', 'integer', 'min:1', 'max:5'],
        ]);

        $recipe = Recipe::find($id);
        if (! $recipe) {
            return response()->json(['message' => 'Recipe not found.'], 404);
        }

        $userId = $request->session()->get('user_id');
        if (! $userId) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        $ratings = $recipe->ratings ?? [];

        // Replace if the user already rated, else append.
        $found = false;
        foreach ($ratings as $i => $r) {
            if (($r['user_id'] ?? null) === $userId) {
                $ratings[$i]['score'] = $data['score'];
                $found = true;
                break;
            }
        }
        if (! $found) {
            $ratings[] = ['user_id' => $userId, 'score' => $data['score']];
        }
        $recipe->ratings = $ratings;
        $recipe->save();

        $count = count($ratings);
        $sum   = array_sum(array_column($ratings, 'score'));

        return response()->json([
            'my_rating'      => $data['score'],
            'average_rating' => $count > 0 ? round($sum / $count, 1) : 0,
            'ratings_count'  => $count,
        ]);
    }

    /* -------------------------------------------------------------------- */
    /* GET /api/recipes/from-pantry — recipes you can mostly cook now       */
    /* -------------------------------------------------------------------- */
    /**
     * Return recipes scored by how many of their ingredients are
     * already in the signed-in user's pantry. Each recipe is annotated
     * with:
     *
     *   pantry_total      — # of (non-empty) ingredients in the recipe
     *   pantry_matched    — # of those the user already has
     *   pantry_coverage   — matched / total, in [0..1]
     *   pantry_missing    — array of ingredient names you'd still need
     *
     * We filter to recipes with ≥ 50% coverage AND at least 2 matches,
     * then sort by absolute matches desc, then coverage desc — so a
     * recipe where you have 6/8 ingredients ranks above one where you
     * have 2/2.
     */
    public function fromPantry(Request $request): JsonResponse
    {
        $userId = $request->session()->get('user_id');
        if (! $userId) {
            return response()->json([
                'recipes' => [],
                'message' => 'Sign in to see what you can cook from your pantry.',
            ]);
        }

        $user = User::find($userId);
        $pantry = array_map(
            fn ($x) => \App\Http\Controllers\PantryController::normalize((string) $x),
            $user?->pantry_ingredients ?? []
        );
        $pantry = array_values(array_unique(array_filter($pantry)));

        if (empty($pantry)) {
            return response()->json([
                'recipes' => [],
                'pantry_size' => 0,
            ]);
        }

        // We fetch a generous candidate pool then score in PHP — the
        // ingredient match is substring-based (so "fresh paneer" in the
        // recipe matches "paneer" in the pantry), which is awkward to
        // express purely in MongoDB aggregation.
        $candidates = Recipe::orderBy('likes_count', 'desc')
            ->where('user_id', '!=', $userId)
            ->take(200)
            ->get();

        $likes = $this->currentLikes($request);

        $scored = [];
        foreach ($candidates as $recipe) {
            $ingredients = $recipe->ingredients ?? [];
            $names = [];
            foreach ($ingredients as $row) {
                $n = trim((string) ($row['name'] ?? ''));
                if ($n !== '') $names[] = $n;
            }
            $total = count($names);
            if ($total === 0) continue;

            $matched = 0;
            $missing = [];
            foreach ($names as $name) {
                $norm = \App\Http\Controllers\PantryController::normalize($name);
                $hit = false;
                foreach ($pantry as $p) {
                    // Match if the pantry item appears anywhere in the
                    // recipe ingredient name OR vice-versa. So
                    // pantry "paneer" matches recipe "fresh paneer",
                    // and pantry "cherry tomato" matches recipe "tomato".
                    if (
                        str_contains($norm, $p) ||
                        str_contains($p, $norm)
                    ) {
                        $hit = true;
                        break;
                    }
                }
                if ($hit) {
                    $matched++;
                } else {
                    $missing[] = $name;
                }
            }
            $coverage = $matched / $total;

            // Quality gate: at least half the ingredients on hand, and
            // at least 2 actual matches so a tiny 3-ingredient recipe
            // doesn't dominate the rail.
            if ($coverage < 0.5 || $matched < 2) continue;

            $decorated = $this->decorate($recipe, $likes, $userId);
            $decorated['pantry_total']    = $total;
            $decorated['pantry_matched']  = $matched;
            $decorated['pantry_coverage'] = round($coverage, 2);
            $decorated['pantry_missing']  = array_slice($missing, 0, 6);
            $scored[] = $decorated;
        }

        // Sort: most matches first, then highest coverage, then likes.
        usort($scored, function ($a, $b) {
            if ($a['pantry_matched'] !== $b['pantry_matched']) {
                return $b['pantry_matched'] <=> $a['pantry_matched'];
            }
            if ($a['pantry_coverage'] !== $b['pantry_coverage']) {
                return $b['pantry_coverage'] <=> $a['pantry_coverage'];
            }
            return ($b['likes_count'] ?? 0) <=> ($a['likes_count'] ?? 0);
        });

        return response()->json([
            'recipes'     => array_slice($scored, 0, 24),
            'pantry_size' => count($pantry),
        ]);
    }

    /* -------------------------------------------------------------------- */
    /* GET /api/recipes/for-you — personalized recommendation feed          */
    /* -------------------------------------------------------------------- */
    public function forYou(Request $request): JsonResponse
    {
        $userId = $request->session()->get('user_id');
        $likes  = $this->currentLikes($request);
        $prefs  = $this->preferences->forUser($userId);
        $total  = $this->preferences->totalWeight($prefs);

        // --- "new user" fallback: not enough signal to personalize yet.
        if (! $userId || $total < 10) {
            return response()->json([
                'recipes'       => $this->trendingPool($userId, $likes, 20),
                'personalized'  => false,
                'reason_global' => $total < 10
                    ? "Trending in the kitchen right now"
                    : "Popular recipes",
            ]);
        }

        // --- Top tags / cuisines / creators ------------------------------
        $tags = $prefs['tags'] ?? [];
        arsort($tags);
        $topTags        = array_slice($tags, 0, 12, true);
        $topTagKeys     = array_keys($topTags);
        $topTagWeights  = array_values($topTags);

        $cuisines = $prefs['cuisines'] ?? [];
        arsort($cuisines);
        $topCuisines      = array_slice($cuisines, 0, 5, true);
        $topCuisineKeys   = array_keys($topCuisines);
        $topCuisineWeights = array_values($topCuisines);

        $creators = $prefs['creators'] ?? [];
        arsort($creators);
        $topCreators       = array_slice($creators, 0, 8, true);
        $topCreatorKeys    = array_keys($topCreators);
        $topCreatorWeights = array_values($topCreators);

        // --- Aggregation: score each candidate recipe --------------------
        $matchOr = [];
        if (! empty($topTagKeys))     $matchOr[] = ['tags' => ['$in' => $topTagKeys]];
        if (! empty($topCuisineKeys)) $matchOr[] = ['cuisine' => ['$in' => $topCuisineKeys]];
        if (! empty($topCreatorKeys)) $matchOr[] = ['author_username' => ['$in' => $topCreatorKeys]];

        // Should never happen given total >= 10, but just in case:
        if (empty($matchOr)) {
            return response()->json([
                'recipes'      => $this->trendingPool($userId, $likes, 20),
                'personalized' => false,
            ]);
        }

        $cursor = Recipe::raw(function ($coll) use (
            $userId, $matchOr, $topTagKeys, $topTagWeights,
            $topCuisineKeys, $topCuisineWeights,
            $topCreatorKeys, $topCreatorWeights
        ) {
            return $coll->aggregate([
                // 1. Don't show the viewer their own recipes (boring).
                ['$match' => [
                    'user_id' => ['$ne' => $userId],
                    '$or'     => $matchOr,
                ]],

                // 2. Compute the personalized score by looking up each
                //    of the recipe's tags in the user's tag weights and
                //    summing them, plus cuisine + creator bonuses, plus
                //    a log-popularity bump (so a 1000-like recipe outranks
                //    a 5-like one with the same tag match) and a small
                //    freshness bonus on `created_at`.
                ['$addFields' => [
                    'tag_score' => [
                        '$sum' => [
                            '$map' => [
                                'input' => ['$ifNull' => ['$tags', []]],
                                'as'    => 't',
                                'in'    => [
                                    '$cond' => [
                                        ['$in' => ['$$t', $topTagKeys]],
                                        ['$arrayElemAt' => [
                                            $topTagWeights,
                                            ['$indexOfArray' => [$topTagKeys, '$$t']],
                                        ]],
                                        0,
                                    ],
                                ],
                            ],
                        ],
                    ],
                    'cuisine_score' => [
                        '$cond' => [
                            ['$in' => [['$ifNull' => ['$cuisine', '']], $topCuisineKeys]],
                            ['$arrayElemAt' => [
                                $topCuisineWeights,
                                ['$indexOfArray' => [$topCuisineKeys, '$cuisine']],
                            ]],
                            0,
                        ],
                    ],
                    'creator_score' => [
                        '$cond' => [
                            ['$in' => [['$ifNull' => ['$author_username', '']], $topCreatorKeys]],
                            ['$arrayElemAt' => [
                                $topCreatorWeights,
                                ['$indexOfArray' => [$topCreatorKeys, '$author_username']],
                            ]],
                            0,
                        ],
                    ],
                    'pop_score' => [
                        '$multiply' => [
                            ['$ln' => ['$add' => [['$ifNull' => ['$likes_count', 0]], 1]]],
                            2,
                        ],
                    ],
                ]],
                ['$addFields' => [
                    '_score' => [
                        '$add' => [
                            '$tag_score',
                            '$cuisine_score',
                            '$creator_score',
                            '$pop_score',
                        ],
                    ],
                ]],
                ['$sort'  => ['_score' => -1, 'created_at' => -1]],
                ['$limit' => 60],
            ]);
        });

        // --- Diversify in PHP --------------------------------------------
        $candidates = [];
        foreach ($cursor as $doc) {
            $arr = json_decode(json_encode($doc), true);
            // Raw aggregation cursors serialize ObjectId as ['$oid' => '...']
            // — unwrap it so the frontend gets a plain string id.
            $rawId = $arr['_id'] ?? '';
            $idStr = is_array($rawId) ? ($rawId['$oid'] ?? '') : (string) $rawId;
            $arr['id'] = $idStr;
            $ratings   = $arr['ratings'] ?? [];
            $sum = 0; $count = 0;
            foreach ($ratings as $rt) {
                $sum  += (int) ($rt['score'] ?? 0);
                $count++;
            }
            $arr['average_rating'] = $count > 0 ? round($sum / $count, 1) : 0;
            $arr['ratings_count']  = $count;
            $arr['my_like']        = in_array($idStr, $likes, true);
            unset($arr['_id'], $arr['ratings']);
            $candidates[] = $arr;
        }

        $picked = $this->diversify($candidates, 16);

        // Annotate each pick with a human reason it's here.
        foreach ($picked as &$r) {
            $r['reason'] = $this->reasonFor($r, $topTags, $topCuisines, $topCreators);
        }
        unset($r);

        // --- Exploration: 10–20% recipes OUTSIDE the user's preferences ---
        $exploredCount = max(2, (int) round(count($picked) * 0.15));
        $explored = $this->explorationPool(
            $userId,
            $likes,
            array_column($picked, 'id'),
            $topTagKeys,
            $topCuisineKeys,
            $exploredCount
        );
        foreach ($explored as &$e) {
            $e['reason'] = "Something new to try";
            $e['exploration'] = true;
        }
        unset($e);

        // Sprinkle exploration into the middle of the feed (every ~5
        // positions) so the user gets fresh content without feeling
        // like they hit a "discover" cliff.
        $merged = [];
        $exIdx = 0;
        foreach ($picked as $i => $rec) {
            $merged[] = $rec;
            if ($exIdx < count($explored) && ($i + 1) % 5 === 0) {
                $merged[] = $explored[$exIdx++];
            }
        }
        while ($exIdx < count($explored)) $merged[] = $explored[$exIdx++];

        return response()->json([
            'recipes'      => $merged,
            'personalized' => true,
        ]);
    }

    /* -------------------------------------------------------------------- */
    /* Helpers for the For-You pipeline                                     */
    /* -------------------------------------------------------------------- */

    /**
     * Trending recipes for new users or fallback. Pure popularity +
     * recency, excluding the user's own work.
     */
    protected function trendingPool(?string $userId, array $likes, int $limit): array
    {
        $query = Recipe::orderBy('likes_count', 'desc')->orderBy('created_at', 'desc');
        if ($userId) {
            $query->where('user_id', '!=', $userId);
        }
        return $query->take($limit)->get()
            ->map(fn ($r) => $this->decorate($r, $likes, $userId))
            ->all();
    }

    /**
     * Pick recipes OUTSIDE the user's strong preferences so the feed
     * stays surprising. Excludes already-picked ids + the user's top
     * cuisines/tags so this row truly broadens horizons.
     */
    protected function explorationPool(
        ?string $userId,
        array $likes,
        array $excludeIds,
        array $excludeTags,
        array $excludeCuisines,
        int $limit
    ): array {
        $query = Recipe::query();
        if ($userId)            $query->where('user_id', '!=', $userId);
        if (! empty($excludeIds)) $query->whereNotIn('_id', $excludeIds);
        if (! empty($excludeCuisines)) {
            $query->whereNotIn('cuisine', $excludeCuisines);
        }
        // Bias toward recipes with at least some engagement so we don't
        // serve someone an untested draft.
        $candidates = $query->orderBy('likes_count', 'desc')
            ->take(50)
            ->get()
            ->all();

        // Shuffle and trim — controlled randomness.
        shuffle($candidates);
        $candidates = array_slice($candidates, 0, $limit);
        return array_map(fn ($r) => $this->decorate($r, $likes, $userId), $candidates);
    }

    /**
     * Cap any single creator to 2 recipes and any single cuisine to 4
     * so the feed doesn't degenerate into "all paneer" / "all by Ravi".
     */
    protected function diversify(array $candidates, int $target): array
    {
        $picked = [];
        $perCreator = [];
        $perCuisine = [];
        foreach ($candidates as $r) {
            $creator = $r['author_username'] ?? '';
            $cuisine = $r['cuisine'] ?? '';
            $perCreator[$creator] = ($perCreator[$creator] ?? 0);
            $perCuisine[$cuisine] = ($perCuisine[$cuisine] ?? 0);
            if ($perCreator[$creator] >= 2) continue;
            if ($perCuisine[$cuisine] >= 4) continue;
            $picked[] = $r;
            $perCreator[$creator]++;
            $perCuisine[$cuisine]++;
            if (count($picked) >= $target) break;
        }
        return $picked;
    }

    /**
     * Pick the single most compelling "Because…" line for a recipe by
     * checking which signal contributed most to its score.
     */
    protected function reasonFor(array $r, array $topTags, array $topCuisines, array $topCreators): string
    {
        // Creator wins if you follow them
        $author = $r['author_username'] ?? '';
        if (isset($topCreators[$author])) {
            return "From @{$author}, a cook you follow";
        }

        // Otherwise find the strongest tag match
        $matchingTags = [];
        foreach (($r['tags'] ?? []) as $t) {
            if (isset($topTags[$t])) {
                $matchingTags[$t] = $topTags[$t];
            }
        }
        if (! empty($matchingTags)) {
            arsort($matchingTags);
            $best = array_key_first($matchingTags);
            return "Because you love " . str_replace('-', ' ', $best);
        }

        // Fall back to cuisine match
        $c = $r['cuisine'] ?? '';
        if (isset($topCuisines[$c])) {
            return "More {$c} cooking for you";
        }

        return "Picked for you";
    }
}
