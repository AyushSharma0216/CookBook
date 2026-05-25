<?php

namespace App\Services;

use App\Models\Recipe;
use App\Models\UserPreference;
use Carbon\Carbon;
use MongoDB\BSON\UTCDateTime;

/**
 * Records weighted preference signals against a user's evolving profile,
 * and reads back the top-N tags / cuisines / creators for the For-You feed.
 *
 * Signal weights (callers should pass these constants when recording):
 *
 *   WEIGHT_SAVE      = 5     — strongest implicit "I want this"
 *   WEIGHT_COLLECT   = 5     — same magnitude as save
 *   WEIGHT_FOLLOW    = 5     — strong author signal
 *   WEIGHT_COOK      = 7     — cooked the recipe (future hook)
 *   WEIGHT_LIKE      = 3
 *   WEIGHT_SEARCH    = 3
 *   WEIGHT_VIEW      = 2     — opened the recipe detail page
 *   WEIGHT_PUBLISH   = 4     — published a recipe with these tags
 *
 * Why MongoDB raw `$inc` instead of Eloquent:
 * $inc on dotted-path nested fields like `tags.paneer` is atomic and
 * lets us upsert in a single round-trip. Doing it through Eloquent
 * would require a read-modify-write that races under concurrent likes.
 */
class PreferenceService
{
    public const WEIGHT_SAVE     = 5;
    public const WEIGHT_COLLECT  = 5;
    public const WEIGHT_FOLLOW   = 5;
    public const WEIGHT_COOK     = 7;
    public const WEIGHT_LIKE     = 3;
    public const WEIGHT_SEARCH   = 3;
    public const WEIGHT_VIEW     = 2;
    public const WEIGHT_PUBLISH  = 4;

    /**
     * Bump the user's preference scores by `$weight` for every tag /
     * cuisine / ingredient / creator listed.
     *
     * @param  string|null         $userId
     * @param  int                 $weight
     * @param  array{tags?:string[], cuisine?:?string, ingredients?:string[], creator?:?string, dietary?:string[]} $signals
     */
    public function record(?string $userId, int $weight, array $signals): void
    {
        if (! $userId || $weight === 0) return;

        $inc = [];

        foreach (($signals['tags'] ?? []) as $tag) {
            $key = $this->slug($tag);
            if ($key !== '') $inc["tags.{$key}"] = $weight;
        }
        if (! empty($signals['cuisine'])) {
            $inc["cuisines." . $this->keyish($signals['cuisine'])] = $weight;
        }
        foreach (($signals['ingredients'] ?? []) as $ing) {
            $key = $this->slug($ing);
            if ($key !== '') $inc["ingredients.{$key}"] = $weight;
        }
        if (! empty($signals['creator'])) {
            $inc["creators." . $this->keyish($signals['creator'])] = $weight;
        }
        foreach (($signals['dietary'] ?? []) as $d) {
            $key = $this->keyish($d);
            if ($key !== '') $inc["dietary.{$key}"] = $weight;
        }

        if (empty($inc)) return;

        UserPreference::raw(function ($coll) use ($userId, $inc) {
            $coll->updateOne(
                ['user_id' => $userId],
                [
                    '$inc' => $inc,
                    '$set' => [
                        'user_id'    => $userId,
                        'updated_at' => new UTCDateTime((int) (microtime(true) * 1000)),
                    ],
                ],
                ['upsert' => true]
            );
            return null;
        });
    }

    /**
     * Convenience: record from a Recipe model. Pulls tags + cuisine +
     * ingredients + author + dietary off the recipe so the caller
     * doesn't have to plumb them through.
     */
    public function recordFromRecipe(?string $userId, int $weight, Recipe $recipe): void
    {
        $ingredientNames = [];
        foreach (($recipe->ingredients ?? []) as $row) {
            $name = $row['name'] ?? null;
            if ($name) $ingredientNames[] = $name;
        }
        $this->record($userId, $weight, [
            'tags'        => $recipe->tags ?? [],
            'cuisine'     => $recipe->cuisine,
            'ingredients' => $ingredientNames,
            'creator'     => $recipe->author_username,
            'dietary'     => $recipe->dietary ?? [],
        ]);
    }

    /**
     * Read the full preference document for a user. Returns an empty
     * shape if none exists yet (i.e. brand-new user) so callers can
     * treat the result uniformly.
     */
    public function forUser(?string $userId): array
    {
        $empty = [
            'tags'        => [],
            'cuisines'    => [],
            'creators'    => [],
            'ingredients' => [],
            'dietary'     => [],
        ];
        if (! $userId) return $empty;

        $doc = UserPreference::where('user_id', $userId)->first();
        if (! $doc) return $empty;

        return [
            'tags'        => $doc->tags ?? [],
            'cuisines'    => $doc->cuisines ?? [],
            'creators'    => $doc->creators ?? [],
            'ingredients' => $doc->ingredients ?? [],
            'dietary'     => $doc->dietary ?? [],
        ];
    }

    /**
     * Total signal weight across the user's tag map. Used to detect
     * "new users" — anyone under ~10 total weight gets a trending-heavy
     * feed instead of a personalized one.
     */
    public function totalWeight(array $prefs): int
    {
        return array_sum($prefs['tags'] ?? []);
    }

    /* ----------------------------- helpers --------------------------- */

    /** Lowercase, dash-normalize, strip anything but [a-z0-9-] */
    protected function slug(string $s): string
    {
        $s = strtolower(trim($s));
        $s = preg_replace('/[\s_]+/', '-', $s);
        $s = preg_replace('/[^a-z0-9\-]/', '', $s);
        return trim($s, '-');
    }

    /** Preserve original case but strip chars MongoDB doesn't like in dotted keys ($, .). */
    protected function keyish(string $s): string
    {
        $s = trim($s);
        $s = str_replace(['$', '.'], '', $s);
        return $s === '' ? '_' : $s;
    }
}
