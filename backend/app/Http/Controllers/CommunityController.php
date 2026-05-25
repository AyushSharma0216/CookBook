<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\GuardsAccountAccess;
use App\Models\CommunityPost;
use App\Models\Recipe;
use App\Models\User;
use App\Services\NotificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CommunityController extends Controller
{
    use GuardsAccountAccess;

    public function __construct(protected NotificationService $notifications) {}

    /**
     * GET /api/community/feed
     *
     * Returns persisted community posts. When signed in, posts from chefs
     * the viewer follows are listed first, then everyone else — both groups
     * sorted newest-first.
     */
    public function feed(Request $request): JsonResponse
    {
        $viewerId = $request->session()->get('user_id');
        $viewer   = $viewerId ? User::find($viewerId) : null;
        $following = $viewer?->following_user_ids ?? [];

        $posts = CommunityPost::orderBy('created_at', 'desc')
            ->limit(100)
            ->get();

        $followingSet = array_flip($following);

        $followingPosts = $posts->filter(
            fn ($p) => isset($followingSet[(string) $p->user_id])
        )->values();

        $otherPosts = $posts->filter(
            fn ($p) => ! isset($followingSet[(string) $p->user_id])
        )->values();

        $ordered = $followingPosts->concat($otherPosts);

        return response()->json([
            'posts' => $ordered->map(fn ($p) => $this->formatPost($p, $viewerId))->all(),
            'following_user_ids' => $following,
        ]);
    }

    /**
     * GET /api/community/following-preview
     *
     * Two latest posts for the Home "From cooks you follow" section.
     */
    public function followingPreview(Request $request): JsonResponse
    {
        $userId = $request->session()->get('user_id');
        if (! $userId) {
            return response()->json(['items' => []]);
        }

        $user = User::find($userId);
        $following = $user?->following_user_ids ?? [];
        if (empty($following)) {
            return response()->json(['items' => []]);
        }

        $items = [];

        $community = CommunityPost::whereIn('user_id', $following)
            ->orderBy('created_at', 'desc')
            ->limit(6)
            ->get();

        foreach ($community as $p) {
            $items[] = $this->previewFromCommunity($p);
        }

        $recipes = Recipe::whereIn('user_id', $following)
            ->orderBy('created_at', 'desc')
            ->limit(6)
            ->get();

        foreach ($recipes as $r) {
            $items[] = $this->previewFromRecipe($r);
        }

        usort($items, fn ($a, $b) => strcmp($b['sort_at'] ?? '', $a['sort_at'] ?? ''));

        $items = array_slice($items, 0, 2);
        foreach ($items as &$item) {
            unset($item['sort_at']);
        }

        return response()->json(['items' => $items]);
    }

    /**
     * POST /api/community/posts
     */
    public function store(Request $request): JsonResponse
    {
        // Banned users get the modal-triggering 403.
        if ($resp = $this->blockIfBanned($request)) return $resp;

        $userId = $request->session()->get('user_id');
        $user   = User::find($userId);
        if (! $user) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        $data = $request->validate([
            'kind' => ['required', 'string', 'in:post,photo,recipe,quote,poll,repost'],
            'post' => ['required', 'array'],
        ]);

        $postPayload = $data['post'];
        $postPayload['author'] = $user->username;
        $postPayload['handle'] = $user->username;
        $postPayload['avatar'] = $user->avatar_url;

        // Shadow ban: return what looks like a successful publish but
        // never touch the database. The author's optimistic post shows
        // briefly, then disappears on the next feed poll.
        if ($this->isShadowBanned($request)) {
            $postPayload['id']         = 'shadow-' . uniqid('', true);
            $postPayload['kind']       = $data['kind'];
            $postPayload['when']       = 'just now';
            $postPayload['created_at'] = now()->toIso8601String();
            $postPayload['likes']      = 0;
            $postPayload['liked']      = false;
            $postPayload['comments']   = [];
            return response()->json([
                'message' => 'Post published.',
                'post'    => $postPayload,
            ], 201);
        }

        $record = CommunityPost::create([
            'user_id'            => $userId,
            'author_username'    => $user->username,
            'author_avatar_url'  => $user->avatar_url,
            'kind'               => $data['kind'],
            'post'               => $postPayload,
        ]);

        $postPayload['id'] = (string) $record->getKey();
        $postPayload['when'] = 'just now';

        $kindLabel = match ($data['kind']) {
            'recipe' => 'shared a new recipe',
            'photo'  => 'posted a photo',
            'quote'  => 'shared a kitchen thought',
            'poll'   => 'started a poll',
            default  => 'posted in the community',
        };

        $this->notifications->notifyFollowers(
            $user,
            'community_post',
            "@{$user->username} {$kindLabel}",
            '/community',
            (string) $record->getKey()
        );

        return response()->json([
            'message' => 'Post published.',
            'post'    => $this->formatPost($record, (string) $userId),
        ], 201);
    }

    protected function formatPost(CommunityPost $record, ?string $viewerId = null): array
    {
        $post = $record->post ?? [];
        $post['id'] = (string) $record->getKey();
        $post['kind'] = $record->kind ?? $post['kind'] ?? 'post';
        $post['author'] = $record->author_username ?? $post['author'] ?? 'chef';
        $post['handle'] = $record->author_username ?? $post['handle'] ?? 'chef';
        $post['avatar'] = $this->resolveAvatar(
            $record->author_avatar_url ?? $post['avatar'] ?? null,
            $record->user_id
        );
        // ISO timestamp lets the frontend compute Instagram-style relative
        // time ("5m", "2h", "3d") that stays accurate across page loads.
        $post['created_at'] = $record->created_at?->toIso8601String();
        if (empty($post['when'])) {
            $post['when'] = $record->created_at?->diffForHumans() ?? 'just now';
        }

        // Likes — count is denormalized; `liked_by` (user ids) stays
        // server-side so we don't leak who liked. The viewer just gets
        // their own boolean.
        $likedBy = is_array($post['liked_by'] ?? null) ? $post['liked_by'] : [];
        $post['likes'] = (int) ($post['likes'] ?? count($likedBy));
        $post['liked'] = $viewerId !== null && in_array((string) $viewerId, $likedBy, true);
        unset($post['liked_by']);

        // Comments — keep as a plain array; normalize the shape so older
        // posts without created_at still render fine on the client. We
        // tag each comment with a `mine` flag for the viewing user so
        // the UI can label their own comments without a separate lookup.
        $comments = is_array($post['comments'] ?? null) ? $post['comments'] : [];
        $post['comments'] = array_map(function ($c) use ($viewerId) {
            if (! is_array($c)) return $c;
            $c['author']     = $c['author']     ?? 'chef';
            $c['handle']     = $c['handle']     ?? ($c['author'] ?? 'chef');
            $c['avatar']     = $c['avatar']     ?? null;
            $c['text']       = $c['text']       ?? '';
            $c['image']      = $c['image']      ?? null;
            $c['created_at'] = $c['created_at'] ?? null;
            $c['mine']       = $viewerId !== null
                && isset($c['user_id'])
                && (string) $c['user_id'] === (string) $viewerId;
            return $c;
        }, $comments);

        return $post;
    }

    /* -------------------------------------------------------------------- */
    /* POST /api/community/posts/{id}/like — toggle like for current user.  */
    /* -------------------------------------------------------------------- */
    public function toggleLike(string $id, Request $request): JsonResponse
    {
        $record = CommunityPost::find($id);
        if (! $record) {
            return response()->json(['message' => 'Post not found.'], 404);
        }

        $userId = (string) $request->session()->get('user_id');
        if (! $userId) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        $post = $record->post ?? [];
        $likedBy = is_array($post['liked_by'] ?? null) ? array_map('strval', $post['liked_by']) : [];
        $alreadyLiked = in_array($userId, $likedBy, true);

        if ($alreadyLiked) {
            $likedBy = array_values(array_filter($likedBy, fn ($x) => $x !== $userId));
        } else {
            $likedBy[] = $userId;
        }

        $post['liked_by'] = $likedBy;
        $post['likes']    = count($likedBy);
        $record->post     = $post;
        $record->save();

        return response()->json([
            'liked' => ! $alreadyLiked,
            'likes' => count($likedBy),
        ]);
    }

    /* -------------------------------------------------------------------- */
    /* POST /api/community/posts/{id}/comments — append a comment.          */
    /* -------------------------------------------------------------------- */
    public function addComment(string $id, Request $request): JsonResponse
    {
        if ($resp = $this->blockIfBanned($request)) return $resp;

        $record = CommunityPost::find($id);
        if (! $record) {
            return response()->json(['message' => 'Post not found.'], 404);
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

        // Shadow ban: hand the optimistic-swap a comment to settle on,
        // but never actually save it to the post.
        if ($this->isShadowBanned($request)) {
            $post = $record->post ?? [];
            $existing = is_array($post['comments'] ?? null) ? $post['comments'] : [];
            $comment['mine'] = true;
            return response()->json([
                'comment'  => $comment,
                'comments' => $existing,
            ], 201);
        }

        $post = $record->post ?? [];
        $comments = is_array($post['comments'] ?? null) ? $post['comments'] : [];
        $comments[] = $comment;
        $post['comments'] = $comments;
        $record->post     = $post;
        $record->save();

        return response()->json([
            'comment'  => $comment,
            'comments' => $comments,
        ], 201);
    }

    protected function resolveAvatar(?string $stored, ?string $userId): ?string
    {
        $candidates = [$stored];

        if ($userId) {
            $user = User::find($userId);
            if ($user?->avatar_url) {
                $candidates[] = $user->avatar_url;
            }
        }

        foreach ($candidates as $url) {
            if (! $url || ! is_string($url)) {
                continue;
            }
            $url = trim($url);
            if (
                str_starts_with($url, 'http://')
                || str_starts_with($url, 'https://')
                || str_starts_with($url, 'data:image/')
            ) {
                return $url;
            }
        }

        return null;
    }

    protected function previewFromCommunity(CommunityPost $record): array
    {
        $post = $record->post ?? [];
        $image = $post['image']
            ?? ($post['recipe']['image'] ?? null)
            ?? 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80';

        $text = $post['caption']
            ?? $post['quote']
            ?? $post['question']
            ?? ($post['recipe']['title'] ?? 'Shared something new');

        return [
            'id'       => (string) $record->getKey(),
            'type'     => 'community',
            'author'   => $record->author_username,
            'time'     => $record->created_at?->diffForHumans() ?? 'just now',
            'avatar'   => $this->resolveAvatar($record->author_avatar_url, $record->user_id),
            'text'     => $text,
            'image'    => $image,
            'likes'    => (int) ($post['likes'] ?? 0),
            'comments' => count($post['comments'] ?? []),
            'link'     => '/community',
            'sort_at'  => $record->created_at?->toIso8601String() ?? '',
        ];
    }

    protected function previewFromRecipe(Recipe $recipe): array
    {
        $photos = is_array($recipe->photos) ? $recipe->photos : [];
        $image = $photos[0] ?? 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80';

        return [
            'id'       => (string) $recipe->getKey(),
            'type'     => 'recipe',
            'author'   => $recipe->author_username ?? 'chef',
            'time'     => $recipe->created_at?->diffForHumans() ?? 'just now',
            'avatar'   => $this->resolveAvatar($recipe->author_avatar_url, $recipe->user_id),
            'text'     => "Published {$recipe->title}",
            'image'    => $image,
            'likes'    => (int) ($recipe->likes_count ?? 0),
            'comments' => 0,
            'link'     => '/recipes/' . $recipe->getKey(),
            'sort_at'  => $recipe->created_at?->toIso8601String() ?? '',
        ];
    }
}
