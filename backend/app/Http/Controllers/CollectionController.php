<?php

namespace App\Http\Controllers;

use App\Models\Collection;
use App\Models\Recipe;
use App\Models\User;
use App\Services\PreferenceService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Collections endpoints — user-curated cookbook shelves.
 *
 * Endpoints:
 *   GET    /api/collections                                    — public/trending feed
 *   GET    /api/collections/mine                               — my own (auth)
 *   POST   /api/collections                                    — create (auth)
 *   GET    /api/collections/{id}                               — detail (recipes hydrated)
 *   PATCH  /api/collections/{id}                               — update (auth, owner)
 *   DELETE /api/collections/{id}                               — delete (auth, owner)
 *   POST   /api/collections/{id}/recipes/{recipeId}            — add recipe (auth)
 *   DELETE /api/collections/{id}/recipes/{recipeId}            — remove recipe (auth)
 *   POST   /api/collections/{id}/follow                        — toggle follow (auth)
 *   GET    /api/users/{username}/collections                   — that user's collections
 *   GET    /api/recipes/{recipeId}/collections-state           — my collections + which already contain this recipe (auth)
 */
class CollectionController extends Controller
{
    public function __construct(protected PreferenceService $preferences)
    {
    }

    /**
     * Shape a Collection for the API response.
     *
     * If $recipeIndex is passed (id → recipe array), the recipes are
     * hydrated into the response for the detail view.
     */
    protected function decorate(
        Collection $c,
        ?string $userId = null,
        ?array $recipeIndex = null
    ): array {
        $arr = $c->toArray();
        $recipeIds = $arr['recipe_ids'] ?? [];
        $followers = $arr['followers']  ?? [];

        $arr['recipes_count']   = count($recipeIds);
        $arr['followers_count'] = count($followers);
        $arr['my_follow']       = $userId ? in_array($userId, $followers, true) : false;
        $arr['is_mine']         = $userId !== null && ($arr['user_id'] ?? null) === $userId;

        if ($recipeIndex !== null) {
            // Preserve the order recipes were added in.
            $arr['recipes'] = array_values(array_filter(array_map(
                fn ($id) => $recipeIndex[$id] ?? null,
                $recipeIds
            )));
        }

        // Don't leak the raw followers list to public callers.
        unset($arr['followers']);

        return $arr;
    }

    /**
     * Build an "id → decorated recipe" lookup for hydrating a collection's recipes.
     */
    protected function recipeIndex(array $ids): array
    {
        if (empty($ids)) return [];
        $recipes = Recipe::whereIn('_id', $ids)->get();
        $byId = [];
        foreach ($recipes as $r) {
            $arr = $r->toArray();
            $arr['id'] = (string) $r->getKey();
            $ratings = $arr['ratings'] ?? [];
            $sum = 0; $count = 0;
            foreach ($ratings as $rt) {
                $sum  += (int) ($rt['score'] ?? 0);
                $count++;
            }
            $arr['ratings_count']  = $count;
            $arr['average_rating'] = $count > 0 ? round($sum / $count, 1) : 0;
            $arr['likes_count']    = (int) ($arr['likes_count'] ?? 0);
            unset($arr['ratings']);
            $byId[(string) $r->getKey()] = $arr;
        }
        return $byId;
    }

    /* ----------------------------------------------------------------- */
    /* GET /api/collections — trending public feed                       */
    /* ----------------------------------------------------------------- */
    public function index(Request $request): JsonResponse
    {
        $userId = $request->session()->get('user_id');

        // Sort by follower count, then recipe count, then recency.
        $cursor = Collection::raw(function ($coll) {
            return $coll->aggregate([
                ['$match' => ['visibility' => 'public']],
                ['$addFields' => [
                    'followers_count' => ['$size' => ['$ifNull' => ['$followers', []]]],
                    'recipes_count'   => ['$size' => ['$ifNull' => ['$recipe_ids', []]]],
                    'id'              => ['$toString' => '$_id'],
                ]],
                ['$sort'  => ['followers_count' => -1, 'recipes_count' => -1, 'created_at' => -1]],
                ['$limit' => 60],
                ['$project' => [
                    '_id'                => 0,
                    'id'                 => 1,
                    'user_id'            => 1,
                    'creator_username'   => 1,
                    'creator_avatar_url' => 1,
                    'title'              => 1,
                    'description'        => 1,
                    'visibility'         => 1,
                    'cover_image'        => 1,
                    'recipe_ids'         => 1,
                    'followers'          => 1,
                    'followers_count'    => 1,
                    'recipes_count'      => 1,
                    'created_at'         => 1,
                ]],
            ]);
        });

        $out = [];
        foreach ($cursor as $doc) {
            $arr        = json_decode(json_encode($doc), true);
            $followers  = $arr['followers'] ?? [];
            $arr['my_follow'] = $userId ? in_array($userId, $followers, true) : false;
            $arr['is_mine']   = $userId !== null && ($arr['user_id'] ?? null) === $userId;
            unset($arr['followers']);
            $out[] = $arr;
        }

        return response()->json(['collections' => $out]);
    }

    /* ----------------------------------------------------------------- */
    /* GET /api/collections/mine                                          */
    /* ----------------------------------------------------------------- */
    public function mine(Request $request): JsonResponse
    {
        $userId = $request->session()->get('user_id');
        $collections = Collection::where('user_id', $userId)
            ->orderBy('updated_at', 'desc')
            ->get();

        return response()->json([
            'collections' => $collections
                ->map(fn ($c) => $this->decorate($c, $userId))
                ->all(),
        ]);
    }

    /* ----------------------------------------------------------------- */
    /* POST /api/collections                                              */
    /* ----------------------------------------------------------------- */
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'title'         => ['required', 'string', 'min:1', 'max:80'],
            'description'   => ['nullable', 'string', 'max:300'],
            'visibility'    => ['required', 'in:public,private'],
            'cover_image'   => ['nullable', 'string', 'max:500000'],
            'recipe_ids'    => ['nullable', 'array'],
            'recipe_ids.*'  => ['string', 'max:40'],
        ]);

        $userId = $request->session()->get('user_id');
        $user   = User::find($userId);

        $data['user_id']            = $userId;
        $data['creator_username']   = $user?->username;
        $data['creator_avatar_url'] = $user?->avatar_url;
        $data['recipe_ids']         = $data['recipe_ids'] ?? [];
        $data['followers']          = [];

        $collection = Collection::create($data);

        return response()->json([
            'collection' => $this->decorate($collection, $userId),
            'message'    => 'Collection created.',
        ], 201);
    }

    /* ----------------------------------------------------------------- */
    /* GET /api/collections/{id}                                          */
    /* ----------------------------------------------------------------- */
    public function show(string $id, Request $request): JsonResponse
    {
        $collection = Collection::find($id);
        if (! $collection) {
            return response()->json(['message' => 'Collection not found.'], 404);
        }

        $userId = $request->session()->get('user_id');

        // Private collections are visible only to their owner.
        if ($collection->visibility !== 'public' && $collection->user_id !== $userId) {
            return response()->json(['message' => 'Collection not found.'], 404);
        }

        $recipeIndex = $this->recipeIndex($collection->recipe_ids ?? []);

        return response()->json([
            'collection' => $this->decorate($collection, $userId, $recipeIndex),
        ]);
    }

    /* ----------------------------------------------------------------- */
    /* PATCH /api/collections/{id}                                        */
    /* ----------------------------------------------------------------- */
    public function update(string $id, Request $request): JsonResponse
    {
        $collection = Collection::find($id);
        if (! $collection) {
            return response()->json(['message' => 'Collection not found.'], 404);
        }
        $userId = $request->session()->get('user_id');
        if ($collection->user_id !== $userId) {
            return response()->json(['message' => 'Forbidden.'], 403);
        }

        $data = $request->validate([
            'title'       => ['sometimes', 'string', 'min:1', 'max:80'],
            'description' => ['sometimes', 'nullable', 'string', 'max:300'],
            'visibility'  => ['sometimes', 'in:public,private'],
            'cover_image' => ['sometimes', 'nullable', 'string', 'max:500000'],
        ]);

        $collection->fill($data);
        $collection->save();

        return response()->json([
            'collection' => $this->decorate($collection, $userId),
            'message'    => 'Collection updated.',
        ]);
    }

    /* ----------------------------------------------------------------- */
    /* DELETE /api/collections/{id}                                       */
    /* ----------------------------------------------------------------- */
    public function destroy(string $id, Request $request): JsonResponse
    {
        $collection = Collection::find($id);
        if (! $collection) {
            return response()->json(['message' => 'Collection not found.'], 404);
        }
        $userId = $request->session()->get('user_id');
        if ($collection->user_id !== $userId) {
            return response()->json(['message' => 'Forbidden.'], 403);
        }
        $collection->delete();

        return response()->json(['message' => 'Collection deleted.']);
    }

    /* ----------------------------------------------------------------- */
    /* POST /api/collections/{id}/recipes/{recipeId}                      */
    /* ----------------------------------------------------------------- */
    public function addRecipe(string $id, string $recipeId, Request $request): JsonResponse
    {
        $collection = Collection::find($id);
        if (! $collection) {
            return response()->json(['message' => 'Collection not found.'], 404);
        }
        $userId = $request->session()->get('user_id');
        if ($collection->user_id !== $userId) {
            return response()->json(['message' => 'Forbidden.'], 403);
        }

        // Make sure the recipe actually exists (cheap sanity check).
        $recipe = Recipe::find($recipeId);
        if (! $recipe) {
            return response()->json(['message' => 'Recipe not found.'], 404);
        }

        $ids = $collection->recipe_ids ?? [];
        if (! in_array($recipeId, $ids, true)) {
            $ids[] = $recipeId;
            $collection->recipe_ids = $ids;
            $collection->save();

            // Adding a recipe to a collection is a strong "I want this
            // around" signal — same weight as a save.
            $this->preferences->recordFromRecipe(
                $userId,
                PreferenceService::WEIGHT_COLLECT,
                $recipe
            );
        }

        return response()->json([
            'collection' => $this->decorate($collection, $userId),
            'message'    => 'Recipe added to collection.',
        ]);
    }

    /* ----------------------------------------------------------------- */
    /* DELETE /api/collections/{id}/recipes/{recipeId}                    */
    /* ----------------------------------------------------------------- */
    public function removeRecipe(string $id, string $recipeId, Request $request): JsonResponse
    {
        $collection = Collection::find($id);
        if (! $collection) {
            return response()->json(['message' => 'Collection not found.'], 404);
        }
        $userId = $request->session()->get('user_id');
        if ($collection->user_id !== $userId) {
            return response()->json(['message' => 'Forbidden.'], 403);
        }

        $ids = array_values(array_filter(
            $collection->recipe_ids ?? [],
            fn ($x) => $x !== $recipeId
        ));
        $collection->recipe_ids = $ids;
        $collection->save();

        return response()->json([
            'collection' => $this->decorate($collection, $userId),
            'message'    => 'Recipe removed from collection.',
        ]);
    }

    /* ----------------------------------------------------------------- */
    /* POST /api/collections/{id}/follow — toggle                         */
    /* ----------------------------------------------------------------- */
    public function toggleFollow(string $id, Request $request): JsonResponse
    {
        $collection = Collection::find($id);
        if (! $collection) {
            return response()->json(['message' => 'Collection not found.'], 404);
        }
        if ($collection->visibility !== 'public') {
            return response()->json(['message' => 'Cannot follow a private collection.'], 403);
        }
        $userId = $request->session()->get('user_id');
        if (! $userId) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }
        // Owners can't follow their own collection.
        if ($collection->user_id === $userId) {
            return response()->json(['message' => 'Cannot follow your own collection.'], 422);
        }

        $followers = $collection->followers ?? [];
        $isFollowing = in_array($userId, $followers, true);
        if ($isFollowing) {
            $followers = array_values(array_filter($followers, fn ($x) => $x !== $userId));
        } else {
            $followers[] = $userId;
        }
        $collection->followers = $followers;
        $collection->save();

        return response()->json([
            'following'       => ! $isFollowing,
            'followers_count' => count($followers),
        ]);
    }

    /* ----------------------------------------------------------------- */
    /* GET /api/users/{username}/collections                              */
    /* ----------------------------------------------------------------- */
    public function byUser(string $username, Request $request): JsonResponse
    {
        $user = User::where('username', $username)->first();
        if (! $user) {
            return response()->json(['collections' => []]);
        }

        $currentUserId = $request->session()->get('user_id');
        $isSelf = $currentUserId !== null && $currentUserId === (string) $user->getKey();

        $query = Collection::where('user_id', (string) $user->getKey());
        if (! $isSelf) {
            $query = $query->where('visibility', 'public');
        }
        $collections = $query->orderBy('updated_at', 'desc')->get();

        return response()->json([
            'collections' => $collections
                ->map(fn ($c) => $this->decorate($c, $currentUserId))
                ->all(),
        ]);
    }

    /* ----------------------------------------------------------------- */
    /* GET /api/recipes/{recipeId}/collections-state                      */
    /* Used by the "Save to collection" modal — returns the user's       */
    /* own collections, each tagged with whether it already contains    */
    /* the given recipe.                                                  */
    /* ----------------------------------------------------------------- */
    public function forRecipe(string $recipeId, Request $request): JsonResponse
    {
        $userId = $request->session()->get('user_id');
        $collections = Collection::where('user_id', $userId)
            ->orderBy('updated_at', 'desc')
            ->get();

        $out = [];
        foreach ($collections as $c) {
            $arr = $this->decorate($c, $userId);
            $arr['contains_recipe'] = in_array($recipeId, $c->recipe_ids ?? [], true);
            $out[] = $arr;
        }

        return response()->json([
            'recipe_id'   => $recipeId,
            'collections' => $out,
        ]);
    }
}
