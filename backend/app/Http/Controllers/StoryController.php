<?php

namespace App\Http\Controllers;

use App\Models\Recipe;
use App\Models\Story;
use App\Models\User;
use App\Services\NotificationService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Story endpoints.
 *
 *   GET    /api/stories            — list active stories grouped by user
 *   POST   /api/stories            — create (auth)
 *   GET    /api/stories/{id}       — single (rare; used for direct deep-links)
 *   POST   /api/stories/{id}/view  — mark viewed (auth)
 *   DELETE /api/stories/{id}       — delete own (auth)
 *
 * Stories auto-expire 24 hours after creation via the TTL index seeded
 * in StoryIndexesSeeder. The aggregation pipeline here also filters by
 * `expires_at > now` defensively so a slow TTL cleanup never leaks a
 * stale doc into the home story bar.
 */
class StoryController extends Controller
{
    public function __construct(protected NotificationService $notifications) {}

    /**
     * Decorate a Story for the response.
     *
     * The frontend gets:
     *   - my_view (bool)  — has the current viewer seen this story?
     *   - reactions_count
     *   - viewers_count
     *   - is_mine
     * `viewers` and `reactions` themselves are stripped so we don't
     * leak user_ids to the public.
     */
    protected function decorate(Story $s, ?string $userId): array
    {
        $arr     = $s->toArray();
        $arr['id'] = (string) $s->getKey();
        $viewers = $arr['viewers'] ?? [];
        $reactions = $arr['reactions'] ?? [];

        $arr['viewers_count']   = count($viewers);
        $arr['reactions_count'] = count($reactions);
        $arr['my_view']         = $userId !== null && in_array($userId, array_map('strval', $viewers), true);
        $arr['is_mine']         = $userId !== null && (string) ($arr['user_id'] ?? '') === (string) $userId;

        unset($arr['_id'], $arr['viewers'], $arr['reactions']);
        return $arr;
    }

    /* ----------------------------------------------------------------- */
    /* GET /api/stories                                                   */
    /* ----------------------------------------------------------------- */
    public function index(Request $request): JsonResponse
    {
        $userId = $request->session()->get('user_id');

        // Stories from chefs you follow + your own. Signed-out users get nothing.
        if (! $userId) {
            return response()->json(['buckets' => []]);
        }

        $userId = (string) $userId;
        $me     = User::find($userId);

        $visibleAuthorIds = array_values(array_unique(array_map(
            fn ($id) => (string) $id,
            array_merge($me?->following_user_ids ?? [], [$userId])
        )));

        if (empty($visibleAuthorIds)) {
            $visibleAuthorIds = [$userId];
        }

        $cutoff = Carbon::now()->subHours(24);

        $stories = Story::query()
            ->whereIn('user_id', $visibleAuthorIds)
            ->where('created_at', '>', $cutoff)
            ->orderBy('created_at', 'asc')
            ->get();

        $buckets = [];
        foreach ($stories->groupBy(fn ($s) => (string) $s->user_id) as $authorId => $authorStories) {
            $first     = $authorStories->first();
            $decorated = [];
            $anyUnseen = false;
            $isLive    = false;

            foreach ($authorStories as $story) {
                $d = $this->decorate($story, $userId);
                if (! $d['my_view']) {
                    $anyUnseen = true;
                }
                if ($d['is_live'] ?? false) {
                    $isLive = true;
                }
                $decorated[] = $d;
            }

            $buckets[] = [
                'user_id'           => (string) $authorId,
                'author_username'   => $first->author_username ?? '',
                'author_avatar_url' => $first->author_avatar_url,
                'stories'           => $decorated,
                'is_live'           => $isLive,
                'any_unseen'        => $anyUnseen,
                'is_mine'           => (string) $authorId === $userId,
                'count'             => count($decorated),
            ];
        }

        usort($buckets, function ($a, $b) {
            if ($a['is_live'] !== $b['is_live']) {
                return $b['is_live'] <=> $a['is_live'];
            }
            if ($a['is_mine'] !== $b['is_mine']) {
                return $b['is_mine'] <=> $a['is_mine'];
            }
            if ($a['any_unseen'] !== $b['any_unseen']) {
                return $b['any_unseen'] <=> $a['any_unseen'];
            }
            return 0;
        });

        return response()->json(['buckets' => $buckets]);
    }

    /* ----------------------------------------------------------------- */
    /* POST /api/stories                                                  */
    /* ----------------------------------------------------------------- */
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'media_type'  => ['required', 'in:photo,text,recipe'],
            'media_url'   => ['nullable', 'string', 'max:8000000'],   // base64 data URL ~6MB resized
            'caption'     => ['nullable', 'string', 'max:280'],
            'text_body'   => ['nullable', 'string', 'max:280'],
            'bg_gradient' => ['nullable', 'string', 'in:sunset,forest,butter,rose,noir'],
            'recipe_id'   => ['nullable', 'string', 'max:40'],
            'is_live'     => ['nullable', 'boolean'],

            // Caption styling — only meaningful when a caption is set.
            'caption_style'          => ['nullable', 'array'],
            'caption_style.font'     => ['nullable', 'string', 'in:serif,hand,bold,mono,italic,tag'],
            'caption_style.x'        => ['nullable', 'numeric', 'min:0',   'max:1'],
            'caption_style.y'        => ['nullable', 'numeric', 'min:0',   'max:1'],
            'caption_style.rotation' => ['nullable', 'numeric', 'min:-360', 'max:360'],
        ]);

        $userId = (string) $request->session()->get('user_id');
        $user   = User::find($userId);

        // Per-type validation
        if ($data['media_type'] === 'photo' && empty($data['media_url'])) {
            return response()->json(['message' => 'A photo is required for a photo story.'], 422);
        }
        if ($data['media_type'] === 'text' && empty($data['text_body'])) {
            return response()->json(['message' => 'Write something for a text story.'], 422);
        }

        // For recipe stories: snapshot the recipe so the viewer doesn't
        // hit /api/recipes/{id} on every open.
        $snapshot = null;
        if ($data['media_type'] === 'recipe') {
            if (empty($data['recipe_id'])) {
                return response()->json(['message' => 'Pick a recipe to share.'], 422);
            }
            $r = Recipe::find($data['recipe_id']);
            if (! $r) {
                return response()->json(['message' => 'Recipe not found.'], 404);
            }
            // Owner check optional — users can share any recipe to story.
            $snapshot = [
                'title'      => $r->title,
                'cuisine'    => $r->cuisine,
                'cook_time'  => $r->cook_time,
                'difficulty' => $r->difficulty,
                'author'     => $r->author_username,
                // Use the cuisine-based cover-image map on the frontend —
                // we just store the cuisine name + recipe id.
            ];
        }

        $now = Carbon::now();

        $payload = [
            'user_id'           => $userId,
            'author_username'   => $user?->username,
            'author_avatar_url' => $user?->avatar_url,
            'media_type'        => $data['media_type'],
            'media_url'         => $data['media_url'] ?? null,
            'caption'           => $data['caption'] ?? null,
            'caption_style'     => $data['caption_style'] ?? null,
            'text_body'         => $data['text_body'] ?? null,
            'bg_gradient'       => $data['bg_gradient'] ?? 'sunset',
            'recipe_id'         => $data['recipe_id'] ?? null,
            'recipe_snapshot'   => $snapshot,
            'viewers'           => [],
            'reactions'         => [],
            'is_live'           => (bool) ($data['is_live'] ?? false),
            'created_at'        => $now,
            'updated_at'        => $now,
            // BSON UTCDateTime for MongoDB TTL index (24h auto-delete).
            'expires_at'        => new \MongoDB\BSON\UTCDateTime(
                (int) ($now->copy()->addHours(24)->timestamp * 1000)
            ),
        ];

        $story = Story::create($payload);

        if ($user) {
            $this->notifications->notifyFollowers(
                $user,
                'story',
                "@{$user->username} shared a new story",
                '/home',
                (string) $story->getKey()
            );
        }

        return response()->json([
            'story'   => $this->decorate($story, $userId),
            'message' => 'Story posted.',
        ], 201);
    }

    /* ----------------------------------------------------------------- */
    /* GET /api/stories/{id}                                              */
    /* ----------------------------------------------------------------- */
    public function show(string $id, Request $request): JsonResponse
    {
        $story = Story::find($id);
        if (! $story) {
            return response()->json(['message' => 'Story not found.'], 404);
        }
        // 24h-since-creation freshness check (same logic as index()).
        if ($story->created_at && Carbon::parse($story->created_at)->lt(Carbon::now()->subHours(24))) {
            return response()->json(['message' => 'Story has expired.'], 404);
        }
        $userId = $request->session()->get('user_id');
        return response()->json(['story' => $this->decorate($story, $userId)]);
    }

    /* ----------------------------------------------------------------- */
    /* POST /api/stories/{id}/view — mark viewed                          */
    /* ----------------------------------------------------------------- */
    public function markViewed(string $id, Request $request): JsonResponse
    {
        $story = Story::find($id);
        if (! $story) {
            return response()->json(['message' => 'Story not found.'], 404);
        }
        $userId = $request->session()->get('user_id');
        if (! $userId) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }
        // Don't count the author viewing their own story.
        if ((string) $story->user_id === (string) $userId) {
            return response()->json(['viewers_count' => count($story->viewers ?? [])]);
        }
        $viewers = $story->viewers ?? [];
        if (! in_array($userId, $viewers, true)) {
            $viewers[] = $userId;
            $story->viewers = $viewers;
            $story->save();
        }
        return response()->json(['viewers_count' => count($viewers)]);
    }

    /* ----------------------------------------------------------------- */
    /* DELETE /api/stories/{id}                                           */
    /* ----------------------------------------------------------------- */
    public function destroy(string $id, Request $request): JsonResponse
    {
        $story = Story::find($id);
        if (! $story) {
            return response()->json(['message' => 'Story not found.'], 404);
        }
        $userId = $request->session()->get('user_id');
        if ((string) $story->user_id !== (string) $userId) {
            return response()->json(['message' => 'Forbidden.'], 403);
        }
        $story->delete();
        return response()->json(['message' => 'Story deleted.']);
    }
}
