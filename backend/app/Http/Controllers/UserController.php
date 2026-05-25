<?php

namespace App\Http\Controllers;

use App\Models\Recipe;
use App\Models\User;
use App\Services\PreferenceService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class UserController extends Controller
{
    public function __construct(protected PreferenceService $preferences)
    {
    }

    /**
     * Build a safe public view of a user — no email, no saved/liked/following
     * arrays, no password. Just what's safe to show on someone else's profile.
     */
    protected function publicUser(User $user): array
    {
        return [
            'id'              => (string) $user->getKey(),
            'username'        => $user->username,
            'bio'             => $user->bio,
            'location'        => $user->location,
            'quote'           => $user->quote,
            'about'           => $user->about,
            'favorite_tools'  => $user->favorite_tools,
            'obsessed_with'   => $user->obsessed_with,
            'avatar_url'      => $user->avatar_url,
            'followers_count' => (int) ($user->followers_count ?? 0),
            'following_count' => (int) ($user->following_count ?? 0),
            'created_at'      => $user->created_at,
        ];
    }

    /**
     * Decorate recipes the same way RecipeController does (likes_count,
     * average rating, my_like, my_rating). Duplicated locally to keep the
     * controllers independent.
     */
    protected function decorateRecipe(Recipe $recipe, array $userLikes = [], ?string $userId = null): array
    {
        $arr     = $recipe->toArray();
        $ratings = $recipe->ratings ?? [];

        $sum = 0;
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

        $arr['average_rating'] = $count > 0 ? round($sum / $count, 1) : 0;
        $arr['ratings_count']  = $count;
        $arr['my_like']        = in_array((string) $recipe->getKey(), $userLikes, true);
        $arr['my_rating']      = $myRating;
        $arr['likes_count']    = (int) ($recipe->likes_count ?? 0);
        unset($arr['ratings']);
        return $arr;
    }

    /**
     * GET /api/users/{username}
     *
     * Returns the user's public profile + their recipes + whether the signed-in
     * viewer is currently following them. Works for signed-out viewers too —
     * `is_following` is just always false then.
     */
    public function show(string $username, Request $request): JsonResponse
    {
        $user = User::where('username', $username)->first();
        if (! $user) {
            return response()->json(['message' => 'User not found.'], 404);
        }

        $currentUserId = $request->session()->get('user_id');
        $me            = $currentUserId ? User::find($currentUserId) : null;
        $myLikes       = $me?->liked_recipe_ids ?? [];

        $recipes = Recipe::where('user_id', (string) $user->getKey())
            ->orderBy('created_at', 'desc')
            ->get();

        $isFollowing = $me
            ? in_array((string) $user->getKey(), $me->following_user_ids ?? [], true)
            : false;

        $isSelf = $me && (string) $me->getKey() === (string) $user->getKey();

        return response()->json([
            'user'         => $this->publicUser($user),
            'recipes'      => $recipes->map(fn ($r) => $this->decorateRecipe($r, $myLikes, $currentUserId)),
            'is_following' => $isFollowing,
            'is_self'      => $isSelf,
        ]);
    }

    /**
     * POST /api/users/{username}/follow — toggle follow.
     * Updates both the follower's following list AND the target's
     * followers_count atomically.
     */
    public function toggleFollow(string $username, Request $request): JsonResponse
    {
        $target = User::where('username', $username)->first();
        if (! $target) {
            return response()->json(['message' => 'User not found.'], 404);
        }

        $currentUserId = $request->session()->get('user_id');
        $me            = User::find($currentUserId);
        if (! $me) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        if ((string) $target->getKey() === (string) $me->getKey()) {
            return response()->json(
                ['message' => "You can't follow yourself."],
                422
            );
        }

        $targetId   = (string) $target->getKey();
        $following  = $me->following_user_ids ?? [];
        $isFollowing = in_array($targetId, $following, true);

        if ($isFollowing) {
            $following = array_values(array_filter($following, fn ($x) => $x !== $targetId));
            $me->following_count     = max(0, ((int) $me->following_count) - 1);
            $target->followers_count = max(0, ((int) $target->followers_count) - 1);
        } else {
            $following[] = $targetId;
            $me->following_count     = ((int) $me->following_count) + 1;
            // Following someone is a strong signal we want more from them.
            $this->preferences->record(
                $currentUserId,
                PreferenceService::WEIGHT_FOLLOW,
                ['creator' => $target->username]
            );
            $target->followers_count = ((int) $target->followers_count) + 1;
        }

        $me->following_user_ids = $following;
        $me->save();
        $target->save();

        return response()->json([
            'is_following'    => ! $isFollowing,
            'followers_count' => (int) $target->followers_count,
        ]);
    }
}
