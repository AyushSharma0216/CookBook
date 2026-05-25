<?php

namespace App\Http\Controllers;

use App\Models\AdminAction;
use App\Models\CommunityPost;
use App\Models\KitchenTip;
use App\Models\Recipe;
use App\Models\Report;
use App\Models\Story;
use App\Models\User;
use App\Services\NotificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * AdminController — all dashboard endpoints live here.
 *
 * Every route is gated by the `admin` middleware (EnsureAdmin) in
 * routes/api.php. That middleware authenticates the session AND
 * verifies the email is in config('admin.emails'), so this controller
 * can safely assume the caller is the admin and only worry about
 * domain logic.
 *
 * MongoDB notes:
 *   - We use `whereDate('created_at', ...)` where possible. For
 *     bucketed time series we fetch the small window we need (7 or 30
 *     days) and group in PHP — clearer than building $dateToString
 *     pipelines for tiny payloads.
 *   - All admin actions are logged via $this->log() so the activity
 *     timeline reflects reality.
 */
class AdminController extends Controller
{
    public function __construct(
        protected NotificationService $notifications
    ) {}

    /* ============================================================== */
    /* HELPERS                                                         */
    /* ============================================================== */

    /** Resolve the calling admin from the middleware-stored attribute. */
    protected function admin(Request $request): ?User
    {
        $u = $request->attributes->get('admin_user');
        return $u instanceof User ? $u : null;
    }

    /** Record an audit log entry. Never throws — logging must not break the action. */
    protected function log(Request $request, string $action, string $targetType, ?string $targetId = null, array $meta = []): void
    {
        try {
            $admin = $this->admin($request);
            AdminAction::create([
                'admin_id'       => $admin?->getKey() ? (string) $admin->getKey() : null,
                'admin_email'    => $admin?->email,
                'admin_username' => $admin?->username,
                'action'         => $action,
                'target_type'    => $targetType,
                'target_id'      => $targetId,
                'meta'           => $meta,
            ]);
        } catch (\Throwable $e) {
            // swallow — audit logging is best-effort.
        }
    }

    /* ============================================================== */
    /* 1) ANALYTICS — GET /api/admin/stats                             */
    /* ============================================================== */

    public function stats(Request $request): JsonResponse
    {
        // Period filter — drives the trend window for the chart row and a
        // few derived numbers. The headline counters stay all-time.
        $period = (string) $request->query('period', '7d');
        [$rangeStart, $rangeDays] = match ($period) {
            '24h'   => [now()->copy()->subDay(),       1],
            '30d'   => [now()->copy()->subDays(29),    30],
            '90d'   => [now()->copy()->subDays(89),    90],
            'all'   => [null,                          null],
            default => [now()->copy()->subDays(6),     7],
        };

        $now      = now();
        $today    = $now->copy()->startOfDay();
        $weekAgo  = $now->copy()->subDays(6)->startOfDay();

        /* ---- headline counters ------------------------------------ */
        $totalUsers      = User::count();
        $totalRecipes    = Recipe::count();
        $totalStories    = Story::count();
        $totalPosts      = CommunityPost::count();
        $usersThisWeek   = User::where('created_at', '>=', $weekAgo)->count();
        $recipesToday    = Recipe::where('created_at', '>=', $today)->count();
        $recipesThisWeek = Recipe::where('created_at', '>=', $weekAgo)->count();
        $pendingReports  = Report::where('status', 'pending')->count();
        $bannedUsers     = User::where('is_banned', true)->count();
        $flaggedAccounts = User::where('flagged', true)->count();

        $activeToday = User::where(function ($q) use ($today) {
            $q->where('last_seen_at', '>=', $today)
              ->orWhere('updated_at', '>=', $today);
        })->count();

        $totalLikes = (int) Recipe::sum('likes_count');
        $totalSaves = collect(User::pluck('saved_recipe_ids')->all())
            ->flatten()
            ->count();

        $engagement = $totalRecipes > 0
            ? round(($totalLikes + $totalSaves) / $totalRecipes, 2)
            : 0;

        /* ---- time series: user growth + recipe uploads ------------ */
        $userGrowth    = $this->bucketByDay(User::class,   $rangeStart, $rangeDays);
        $recipeUploads = $this->bucketByDay(Recipe::class, $rangeStart, $rangeDays);

        /* ---- top-5 lists ------------------------------------------ */
        $mostLiked    = Recipe::orderByDesc('likes_count')
            ->limit(5)->get()->map(fn ($r) => $this->thinRecipe($r))->all();

        $mostReported = Recipe::where('report_count', '>', 0)
            ->orderByDesc('report_count')->limit(5)->get()
            ->map(fn ($r) => $this->thinRecipe($r))->all();

        $topCreators = User::orderByDesc('followers_count')
            ->limit(5)
            ->get()
            ->map(fn (User $u) => [
                'id'              => (string) $u->getKey(),
                'username'        => $u->username,
                'avatar_url'      => $u->avatar_url,
                'followers_count' => (int) ($u->followers_count ?? 0),
                'recipes_count'   => Recipe::where('user_id', (string) $u->getKey())->count(),
            ])
            ->all();

        /* ---- cuisine breakdown ------------------------------------ */
        $cuisineBuckets = Recipe::all(['cuisine'])
            ->groupBy(fn ($r) => trim((string) ($r->cuisine ?: 'Unspecified')) ?: 'Unspecified')
            ->map(fn ($v) => $v->count())
            ->sortDesc()
            ->take(7);
        $cuisineMix = $cuisineBuckets
            ->map(fn ($count, $label) => ['label' => $label, 'value' => (int) $count])
            ->values()
            ->all();

        /* ---- weekday activity (recipes by day-of-week) ------------ */
        $weekdayCounts = array_fill(0, 7, 0); // 0=Sun .. 6=Sat
        Recipe::all(['created_at'])->each(function ($r) use (&$weekdayCounts) {
            if (! $r->created_at) return;
            $dow = (int) $r->created_at->dayOfWeek; // 0=Sun
            $weekdayCounts[$dow]++;
        });
        $weekdayLabels = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
        $weekdayActivity = [];
        foreach ($weekdayCounts as $i => $c) {
            $weekdayActivity[] = ['label' => $weekdayLabels[$i], 'value' => $c];
        }

        /* ---- recent admin activity preview ------------------------ */
        $recentActions = AdminAction::orderByDesc('created_at')
            ->limit(6)
            ->get()
            ->map(fn ($a) => [
                'id'         => (string) $a->getKey(),
                'action'     => $a->action,
                'target'     => $a->target_type . ($a->target_id ? ':' . $a->target_id : ''),
                'admin'      => $a->admin_username,
                'meta'       => $a->meta,
                'created_at' => $a->created_at,
            ])
            ->all();

        return response()->json([
            'period' => $period,
            'totals' => [
                'users'            => $totalUsers,
                'recipes'          => $totalRecipes,
                'stories'          => $totalStories,
                'community_posts'  => $totalPosts,
                'active_today'     => $activeToday,
                'recipes_today'    => $recipesToday,
                'recipes_week'     => $recipesThisWeek,
                'new_users_week'   => $usersThisWeek,
                'pending_reports'  => $pendingReports,
                'banned_users'     => $bannedUsers,
                'flagged_accounts' => $flaggedAccounts,
                'total_likes'      => $totalLikes,
                'total_saves'      => $totalSaves,
                'engagement_rate'  => $engagement,
            ],
            'user_growth'      => $userGrowth,
            'recipe_uploads'   => $recipeUploads,
            'cuisine_mix'      => $cuisineMix,
            'weekday_activity' => $weekdayActivity,
            'most_liked'       => $mostLiked,
            'most_reported'    => $mostReported,
            'top_creators'     => $topCreators,
            'recent_actions'   => $recentActions,
            'generated_at'     => $now->toIso8601String(),
        ]);
    }

    /**
     * Bucket a model's documents by day-of-creation over `$days` days
     * ending today. Returns an array of `{date, value}` entries.
     *
     * Pass `$start = null` (and `$days = null`) for "all time" — we then
     * find the earliest doc and bucket the whole range, capped at 90
     * days so the chart payload stays small.
     */
    protected function bucketByDay(string $modelClass, ?\Carbon\Carbon $start, ?int $days): array
    {
        $now = now();
        if ($start === null) {
            $earliest = $modelClass::orderBy('created_at', 'asc')->first(['created_at']);
            if (! $earliest || ! $earliest->created_at) {
                return [];
            }
            $start = $earliest->created_at->copy()->startOfDay();
            $days  = min(90, $now->diffInDays($start) + 1);
            $start = $now->copy()->subDays($days - 1)->startOfDay();
        } else {
            $start = $start->copy()->startOfDay();
        }

        $rows = $modelClass::where('created_at', '>=', $start)
            ->get(['created_at'])
            ->groupBy(fn ($r) => optional($r->created_at)->toDateString());

        $out = [];
        for ($i = $days - 1; $i >= 0; $i--) {
            $day = $now->copy()->subDays($i)->toDateString();
            $out[] = ['date' => $day, 'value' => $rows->get($day, collect())->count()];
        }
        return $out;
    }

    /* ============================================================== */
    /* 2) RECIPE MANAGEMENT                                            */
    /* ============================================================== */

    public function recipes(Request $request): JsonResponse
    {
        $q       = trim((string) $request->query('q', ''));
        $status  = $request->query('status'); // 'active' | 'removed' | 'hidden'
        $sort    = $request->query('sort', 'recent'); // recent | likes | reports
        $page    = max(1, (int) $request->query('page', 1));
        $perPage = min(50, max(10, (int) $request->query('per_page', 20)));

        $query = Recipe::query();

        if ($q !== '') {
            $query->where('title', 'regexp', '/'.preg_quote($q, '/').'/i');
        }
        if ($status) {
            $query->where('moderation_status', $status);
        }

        switch ($sort) {
            case 'likes':    $query->orderByDesc('likes_count');  break;
            case 'reports':  $query->orderByDesc('report_count'); break;
            default:         $query->orderByDesc('created_at');
        }

        $total = (clone $query)->count();
        $items = $query->skip(($page - 1) * $perPage)->take($perPage)->get()
            ->map(fn ($r) => $this->thinRecipe($r, withMedia: true))
            ->all();

        return response()->json([
            'items'    => $items,
            'page'     => $page,
            'per_page' => $perPage,
            'total'    => $total,
        ]);
    }

    public function deleteRecipe(string $id, Request $request): JsonResponse
    {
        $recipe = Recipe::find($id);
        if (! $recipe) {
            return response()->json(['message' => 'Recipe not found.'], 404);
        }

        $snapshot = ['title' => $recipe->title, 'author' => $recipe->author_username];
        $recipe->delete();

        $this->log($request, 'recipe.delete', 'recipe', $id, $snapshot);
        return response()->json(['message' => 'Recipe deleted.']);
    }

    public function bulkDeleteRecipes(Request $request): JsonResponse
    {
        $ids = (array) $request->input('ids', []);
        $ids = array_values(array_filter($ids, 'is_string'));
        if (empty($ids)) {
            return response()->json(['message' => 'No ids provided.'], 422);
        }

        $deleted = Recipe::whereIn('_id', $ids)->delete();
        $this->log($request, 'recipe.bulk_delete', 'recipe', null, ['count' => $deleted, 'ids' => $ids]);

        return response()->json(['message' => 'Deleted.', 'count' => $deleted]);
    }

    public function toggleFeature(string $id, Request $request): JsonResponse
    {
        $recipe = Recipe::find($id);
        if (! $recipe) return response()->json(['message' => 'Not found.'], 404);

        $next = ! ($recipe->featured ?? false);
        $recipe->featured = $next;
        $recipe->featured_at = $next ? now() : null;
        $recipe->save();

        $this->log($request, 'recipe.' . ($next ? 'feature' : 'unfeature'), 'recipe', $id, [
            'title' => $recipe->title,
        ]);

        return response()->json(['message' => $next ? 'Featured.' : 'Unfeatured.', 'featured' => $next]);
    }

    public function togglePin(string $id, Request $request): JsonResponse
    {
        $recipe = Recipe::find($id);
        if (! $recipe) return response()->json(['message' => 'Not found.'], 404);

        $next = ! ($recipe->pinned ?? false);
        $recipe->pinned = $next;
        $recipe->save();

        $this->log($request, 'recipe.' . ($next ? 'pin' : 'unpin'), 'recipe', $id, [
            'title' => $recipe->title,
        ]);

        return response()->json(['message' => $next ? 'Pinned.' : 'Unpinned.', 'pinned' => $next]);
    }

    /* ============================================================== */
    /* 3) USER MANAGEMENT                                              */
    /* ============================================================== */

    public function users(Request $request): JsonResponse
    {
        $q       = trim((string) $request->query('q', ''));
        $filter  = $request->query('filter'); // 'banned' | 'flagged' | 'shadow'
        $page    = max(1, (int) $request->query('page', 1));
        $perPage = min(50, max(10, (int) $request->query('per_page', 20)));

        $query = User::query();

        if ($q !== '') {
            $pattern = '/'.preg_quote($q, '/').'/i';
            $query->where(function ($w) use ($pattern) {
                $w->where('username', 'regexp', $pattern)
                  ->orWhere('email',  'regexp', $pattern);
            });
        }

        if ($filter === 'banned')  $query->where('is_banned', true);
        if ($filter === 'flagged') $query->where('flagged', true);
        if ($filter === 'shadow')  $query->where('shadow_banned', true);

        $total = (clone $query)->count();
        $rows  = $query->orderByDesc('created_at')
            ->skip(($page - 1) * $perPage)
            ->take($perPage)
            ->get();

        // Decorate each user with per-row counts (upload count, reports
        // received). Cheaper than a $lookup pipeline for typical page
        // sizes.
        $items = $rows->map(function (User $u) {
            $uid          = (string) $u->getKey();
            $uploadCount  = Recipe::where('user_id', $uid)->count();
            $totalLikes   = (int) Recipe::where('user_id', $uid)->sum('likes_count');
            $reportsRecv  = Report::whereIn('recipe_id', Recipe::where('user_id', $uid)->pluck('_id')->map(fn ($v) => (string) $v)->all())
                ->where('status', 'pending')->count();

            return [
                'id'              => $uid,
                'username'        => $u->username,
                'email'           => $u->email,
                'avatar_url'      => $u->avatar_url,
                'joined'          => $u->created_at,
                'last_seen'       => $u->last_seen_at,
                'is_banned'       => (bool) ($u->is_banned ?? false),
                'shadow_banned'   => (bool) ($u->shadow_banned ?? false),
                'flagged'         => (bool) ($u->flagged ?? false),
                'verified_badge'  => (bool) ($u->verified_badge ?? false),
                'is_admin'        => (bool) ($u->is_admin ?? false),
                'warning_count'   => (int)  ($u->warning_count ?? 0),
                'ban_reason'      => $u->ban_reason,
                'uploads'         => $uploadCount,
                'likes_received'  => $totalLikes,
                'reports_received'=> $reportsRecv,
                'mod_notes'       => $u->mod_notes ?? [],
            ];
        });

        return response()->json([
            'items'    => $items,
            'page'     => $page,
            'per_page' => $perPage,
            'total'    => $total,
        ]);
    }

    public function banUser(string $id, Request $request): JsonResponse
    {
        $user = User::find($id);
        if (! $user) return response()->json(['message' => 'Not found.'], 404);
        if ($user->is_admin) return response()->json(['message' => 'Cannot ban an admin.'], 422);

        $reason = trim((string) $request->input('reason', ''));
        $user->is_banned  = true;
        $user->banned_at  = now();
        $user->ban_reason = $reason !== '' ? $reason : 'Violates community guidelines.';
        $user->save();

        $admin = $this->admin($request);
        $this->notifications->notifyUser(
            userId:  (string) $user->getKey(),
            type:    'moderation.ban',
            message: "Your account has been suspended. Reason: {$user->ban_reason}",
            link:    '/contact',
            actor:   $admin
        );

        $this->log($request, 'user.ban', 'user', $id, [
            'username' => $user->username,
            'reason'   => $user->ban_reason,
        ]);

        return response()->json(['message' => 'User banned.']);
    }

    public function unbanUser(string $id, Request $request): JsonResponse
    {
        $user = User::find($id);
        if (! $user) return response()->json(['message' => 'Not found.'], 404);

        $user->is_banned  = false;
        $user->banned_at  = null;
        $user->ban_reason = null;
        $user->save();

        $admin = $this->admin($request);
        $this->notifications->notifyUser(
            userId:  (string) $user->getKey(),
            type:    'moderation.unban',
            message: "Your account access has been restored. Welcome back to the kitchen.",
            link:    '/home',
            actor:   $admin
        );

        $this->log($request, 'user.unban', 'user', $id, [
            'username' => $user->username,
        ]);

        return response()->json(['message' => 'User unbanned.']);
    }

    public function toggleShadowBan(string $id, Request $request): JsonResponse
    {
        $user = User::find($id);
        if (! $user) return response()->json(['message' => 'Not found.'], 404);
        if ($user->is_admin) return response()->json(['message' => 'Cannot shadow-ban an admin.'], 422);

        $next = ! ($user->shadow_banned ?? false);
        $user->shadow_banned = $next;
        $user->save();

        // Shadow-ban is *silent by design* — we don't notify the user.
        // That's literally the point. Audit log only.

        $this->log($request, 'user.' . ($next ? 'shadow_ban' : 'unshadow_ban'), 'user', $id, [
            'username' => $user->username,
        ]);

        return response()->json(['message' => $next ? 'Shadow-banned.' : 'Shadow-ban lifted.']);
    }

    public function toggleFlag(string $id, Request $request): JsonResponse
    {
        $user = User::find($id);
        if (! $user) return response()->json(['message' => 'Not found.'], 404);

        $next = ! ($user->flagged ?? false);
        $user->flagged = $next;
        $user->save();

        // Only notify when flagging on — un-flagging is a silent admin tidy-up.
        if ($next) {
            $admin = $this->admin($request);
            $this->notifications->notifyUser(
                userId:  (string) $user->getKey(),
                type:    'moderation.flag',
                message: "Your account has been flagged for review. A moderator will follow up if needed.",
                link:    '/contact',
                actor:   $admin
            );
        }

        $this->log($request, 'user.' . ($next ? 'flag' : 'unflag'), 'user', $id, [
            'username' => $user->username,
        ]);

        return response()->json(['message' => $next ? 'Flagged.' : 'Unflagged.']);
    }

    public function warnUser(string $id, Request $request): JsonResponse
    {
        $user = User::find($id);
        if (! $user) return response()->json(['message' => 'Not found.'], 404);

        $message = trim((string) $request->input('message', ''));
        $user->warning_count = ((int) ($user->warning_count ?? 0)) + 1;
        $notes = (array) ($user->mod_notes ?? []);
        $notes[] = [
            'kind'    => 'warning',
            'message' => $message ?: 'Verbal warning issued.',
            'at'      => now()->toIso8601String(),
        ];
        $user->mod_notes = $notes;
        $user->save();

        $admin = $this->admin($request);
        $this->notifications->notifyUser(
            userId:  (string) $user->getKey(),
            type:    'moderation.warning',
            message: $message !== ''
                ? "You've received a warning from our team: \"{$message}\""
                : "You've received a warning from our team. Please review our community guidelines.",
            link:    '/contact',
            actor:   $admin
        );

        $this->log($request, 'user.warn', 'user', $id, [
            'username' => $user->username,
            'message'  => $message,
        ]);

        return response()->json(['message' => 'User warned.', 'warning_count' => $user->warning_count]);
    }

    public function addNote(string $id, Request $request): JsonResponse
    {
        $user = User::find($id);
        if (! $user) return response()->json(['message' => 'Not found.'], 404);

        $message = trim((string) $request->input('message', ''));
        if ($message === '') return response()->json(['message' => 'Note is empty.'], 422);

        $notes = (array) ($user->mod_notes ?? []);
        $notes[] = [
            'kind'    => 'note',
            'message' => $message,
            'at'      => now()->toIso8601String(),
        ];
        $user->mod_notes = $notes;
        $user->save();

        $this->log($request, 'user.note', 'user', $id, [
            'username' => $user->username,
            'note'     => $message,
        ]);

        return response()->json(['message' => 'Note added.']);
    }

    public function deleteUser(string $id, Request $request): JsonResponse
    {
        $user = User::find($id);
        if (! $user) return response()->json(['message' => 'Not found.'], 404);
        if ($user->is_admin) return response()->json(['message' => 'Cannot delete an admin.'], 422);

        $snapshot = ['username' => $user->username, 'email' => $user->email];

        // Cascade-ish: blow away this user's recipes too so the platform
        // doesn't end up with author-less ghost posts.
        Recipe::where('user_id', $id)->delete();
        $user->delete();

        $this->log($request, 'user.delete', 'user', $id, $snapshot);
        return response()->json(['message' => 'User and their recipes deleted.']);
    }

    /* ============================================================== */
    /* 4) REPORTS — admin variant of moderation feed                   */
    /* ============================================================== */

    public function reports(Request $request): JsonResponse
    {
        $status = $request->query('status', 'pending');

        $reports = Report::when($status !== 'all', fn ($q) => $q->where('status', $status))
            ->orderByDesc('created_at')
            ->limit(100)
            ->get();

        $items = $reports->map(function (Report $r) {
            $recipe   = Recipe::find($r->recipe_id);
            $reporter = User::find($r->reporter_id);
            return [
                'id'          => (string) $r->getKey(),
                'reason'      => $r->reason,
                'description' => $r->description,
                'status'      => $r->status,
                'created_at'  => $r->created_at,
                'reporter'    => $reporter ? [
                    'id'       => (string) $reporter->getKey(),
                    'username' => $reporter->username,
                ] : null,
                'recipe'      => $recipe ? [
                    'id'                => (string) $recipe->getKey(),
                    'title'             => $recipe->title,
                    'author_username'   => $recipe->author_username,
                    'report_count'      => (int) ($recipe->report_count ?? 0),
                    'moderation_status' => $recipe->moderation_status ?? 'active',
                ] : null,
            ];
        });

        return response()->json([
            'items' => $items,
            'count' => $items->count(),
        ]);
    }

    /* ============================================================== */
    /* 4b) COMMUNITY MANAGEMENT — posts + stories                      */
    /* ============================================================== */

    public function communityPosts(Request $request): JsonResponse
    {
        $q       = trim((string) $request->query('q', ''));
        $kind    = $request->query('kind');
        $page    = max(1, (int) $request->query('page', 1));
        $perPage = min(50, max(10, (int) $request->query('per_page', 20)));

        $query = CommunityPost::query();

        if ($q !== '') {
            $pattern = '/' . preg_quote($q, '/') . '/i';
            $query->where(function ($w) use ($pattern) {
                $w->where('author_username', 'regexp', $pattern)
                  ->orWhere('post.text', 'regexp', $pattern)
                  ->orWhere('post.caption', 'regexp', $pattern);
            });
        }
        if ($kind) $query->where('kind', $kind);

        $total = (clone $query)->count();
        $items = $query->orderByDesc('created_at')
            ->skip(($page - 1) * $perPage)
            ->take($perPage)
            ->get()
            ->map(function (CommunityPost $p) {
                $post = (array) ($p->post ?? []);
                return [
                    'id'                => (string) $p->getKey(),
                    'kind'              => $p->kind,
                    'author_username'   => $p->author_username,
                    'author_avatar_url' => $p->author_avatar_url,
                    'preview'           => $post['text'] ?? $post['caption'] ?? $post['question'] ?? '',
                    'image'             => $post['image'] ?? $post['photo'] ?? null,
                    'likes'             => (int) ($post['likes'] ?? 0),
                    'comments'          => is_array($post['comments'] ?? null) ? count($post['comments']) : 0,
                    'created_at'        => $p->created_at,
                ];
            })
            ->all();

        return response()->json([
            'items'    => $items,
            'page'     => $page,
            'per_page' => $perPage,
            'total'    => $total,
        ]);
    }

    public function deleteCommunityPost(string $id, Request $request): JsonResponse
    {
        $post = CommunityPost::find($id);
        if (! $post) return response()->json(['message' => 'Not found.'], 404);

        $snapshot = [
            'kind'   => $post->kind,
            'author' => $post->author_username,
        ];
        $post->delete();

        $this->log($request, 'community_post.delete', 'community_post', $id, $snapshot);
        return response()->json(['message' => 'Post deleted.']);
    }

    public function stories(Request $request): JsonResponse
    {
        $q       = trim((string) $request->query('q', ''));
        $type    = $request->query('type'); // 'photo' | 'text' | 'recipe'
        $page    = max(1, (int) $request->query('page', 1));
        $perPage = min(50, max(10, (int) $request->query('per_page', 20)));

        $query = Story::query();

        if ($q !== '') {
            $pattern = '/' . preg_quote($q, '/') . '/i';
            $query->where(function ($w) use ($pattern) {
                $w->where('author_username', 'regexp', $pattern)
                  ->orWhere('caption', 'regexp', $pattern)
                  ->orWhere('text_body', 'regexp', $pattern);
            });
        }
        if ($type) $query->where('media_type', $type);

        $total = (clone $query)->count();
        $items = $query->orderByDesc('created_at')
            ->skip(($page - 1) * $perPage)
            ->take($perPage)
            ->get()
            ->map(function (Story $s) {
                $viewers = (array) ($s->viewers ?? []);
                return [
                    'id'                => (string) $s->getKey(),
                    'media_type'        => $s->media_type,
                    'author_username'   => $s->author_username,
                    'author_avatar_url' => $s->author_avatar_url,
                    'caption'           => $s->caption,
                    'text_body'         => $s->text_body,
                    'media_url'         => $s->media_url,
                    'is_live'           => (bool) ($s->is_live ?? false),
                    'viewers_count'     => count($viewers),
                    'reactions_count'   => is_array($s->reactions ?? null) ? count($s->reactions) : 0,
                    'created_at'        => $s->created_at,
                    'expires_at'        => $s->expires_at,
                ];
            })
            ->all();

        return response()->json([
            'items'    => $items,
            'page'     => $page,
            'per_page' => $perPage,
            'total'    => $total,
        ]);
    }

    public function deleteStory(string $id, Request $request): JsonResponse
    {
        $story = Story::find($id);
        if (! $story) return response()->json(['message' => 'Not found.'], 404);

        $snapshot = [
            'author'     => $story->author_username,
            'media_type' => $story->media_type,
        ];
        $story->delete();

        $this->log($request, 'story.delete', 'story', $id, $snapshot);
        return response()->json(['message' => 'Story removed.']);
    }

    /* ============================================================== */
    /* 4c) KITCHEN TIPS — "tip of the day"                             */
    /* ============================================================== */

    public function listTips(): JsonResponse
    {
        $items = KitchenTip::orderByDesc('active')
            ->orderByDesc('created_at')
            ->limit(100)
            ->get()
            ->map(fn (KitchenTip $t) => $this->thinTip($t))
            ->all();

        return response()->json(['items' => $items]);
    }

    public function createTip(Request $request): JsonResponse
    {
        $data = $request->validate([
            'body'        => ['required', 'string', 'min:6', 'max:280'],
            'attribution' => ['nullable', 'string', 'max:60'],
            'active'      => ['sometimes', 'boolean'],
        ]);

        $admin = $this->admin($request);
        $makeActive = (bool) ($data['active'] ?? false);

        if ($makeActive) {
            // Only one tip is "active" at a time — flip everything else
            // off in a single sweep before saving the new row.
            KitchenTip::where('active', true)->update(['active' => false]);
        }

        $tip = KitchenTip::create([
            'body'                => trim($data['body']),
            'attribution'         => isset($data['attribution']) ? trim($data['attribution']) : null,
            'active'              => $makeActive,
            'created_by'          => $admin?->getKey() ? (string) $admin->getKey() : null,
            'created_by_username' => $admin?->username,
        ]);

        $this->log($request, 'tip.create', 'tip', (string) $tip->getKey(), [
            'body'   => $tip->body,
            'active' => $tip->active,
        ]);

        return response()->json(['message' => 'Tip saved.', 'tip' => $this->thinTip($tip)], 201);
    }

    public function updateTip(string $id, Request $request): JsonResponse
    {
        $tip = KitchenTip::find($id);
        if (! $tip) return response()->json(['message' => 'Not found.'], 404);

        $data = $request->validate([
            'body'        => ['sometimes', 'string', 'min:6', 'max:280'],
            'attribution' => ['sometimes', 'nullable', 'string', 'max:60'],
        ]);

        if (array_key_exists('body', $data))        $tip->body = trim($data['body']);
        if (array_key_exists('attribution', $data)) $tip->attribution = $data['attribution'] ? trim($data['attribution']) : null;
        $tip->save();

        $this->log($request, 'tip.update', 'tip', $id, ['body' => $tip->body]);

        return response()->json(['message' => 'Tip updated.', 'tip' => $this->thinTip($tip)]);
    }

    public function activateTip(string $id, Request $request): JsonResponse
    {
        $tip = KitchenTip::find($id);
        if (! $tip) return response()->json(['message' => 'Not found.'], 404);

        // Single-active-tip invariant — flip the rest off, then this on.
        KitchenTip::where('active', true)
            ->where('_id', '!=', $id)
            ->update(['active' => false]);

        $tip->active = true;
        $tip->save();

        $this->log($request, 'tip.activate', 'tip', $id, ['body' => $tip->body]);

        return response()->json(['message' => 'Tip is now live.', 'tip' => $this->thinTip($tip)]);
    }

    public function deactivateTip(string $id, Request $request): JsonResponse
    {
        $tip = KitchenTip::find($id);
        if (! $tip) return response()->json(['message' => 'Not found.'], 404);

        $tip->active = false;
        $tip->save();

        $this->log($request, 'tip.deactivate', 'tip', $id, ['body' => $tip->body]);

        return response()->json(['message' => 'Tip taken down.', 'tip' => $this->thinTip($tip)]);
    }

    public function deleteTip(string $id, Request $request): JsonResponse
    {
        $tip = KitchenTip::find($id);
        if (! $tip) return response()->json(['message' => 'Not found.'], 404);

        $snapshot = ['body' => $tip->body];
        $tip->delete();

        $this->log($request, 'tip.delete', 'tip', $id, $snapshot);
        return response()->json(['message' => 'Tip deleted.']);
    }

    protected function thinTip(KitchenTip $t): array
    {
        return [
            'id'          => (string) $t->getKey(),
            'body'        => $t->body,
            'attribution' => $t->attribution,
            'active'      => (bool) ($t->active ?? false),
            'created_by'  => $t->created_by_username,
            'created_at'  => $t->created_at,
        ];
    }

    /* ============================================================== */
    /* 5) ADMIN ACTIVITY LOG                                           */
    /* ============================================================== */

    public function activity(Request $request): JsonResponse
    {
        $limit = min(200, max(10, (int) $request->query('limit', 50)));

        $items = AdminAction::orderByDesc('created_at')
            ->limit($limit)
            ->get()
            ->map(fn (AdminAction $a) => [
                'id'             => (string) $a->getKey(),
                'action'         => $a->action,
                'target_type'    => $a->target_type,
                'target_id'      => $a->target_id,
                'admin_username' => $a->admin_username,
                'admin_email'    => $a->admin_email,
                'meta'           => $a->meta,
                'created_at'     => $a->created_at,
            ]);

        return response()->json(['items' => $items]);
    }

    /* ============================================================== */
    /* 6) BROADCAST / ANNOUNCEMENT (stub — wired but in-memory)        */
    /* ============================================================== */

    public function announce(Request $request): JsonResponse
    {
        $data = $request->validate([
            'message' => ['required', 'string', 'min:3', 'max:500'],
            'link'    => ['sometimes', 'nullable', 'string', 'max:200'],
        ]);

        $message = trim($data['message']);
        $link    = isset($data['link']) ? (trim((string) $data['link']) ?: null) : null;

        $admin = $this->admin($request);
        $count = $this->notifications->broadcast(
            type:    'admin.announcement',
            message: $message,
            link:    $link,
            actor:   $admin
        );

        $this->log($request, 'platform.announce', 'announcement', null, [
            'message'     => $message,
            'link'        => $link,
            'recipients'  => $count,
        ]);

        return response()->json([
            'message'    => 'Announcement sent.',
            'recipients' => $count,
            'preview'    => $message,
        ]);
    }

    /**
     * POST /api/admin/users/{id}/notify
     * Send a single targeted notification to one user. Useful for
     * "please reply to support" nudges, mod follow-ups, etc.
     */
    public function notifyUser(string $id, Request $request): JsonResponse
    {
        $data = $request->validate([
            'message' => ['required', 'string', 'min:3', 'max:500'],
            'link'    => ['sometimes', 'nullable', 'string', 'max:200'],
        ]);

        $user = User::find($id);
        if (! $user) return response()->json(['message' => 'Not found.'], 404);

        $admin = $this->admin($request);

        $this->notifications->notifyUser(
            userId:  (string) $user->getKey(),
            type:    'admin.direct',
            message: trim($data['message']),
            link:    isset($data['link']) ? (trim((string) $data['link']) ?: null) : null,
            actor:   $admin
        );

        $this->log($request, 'user.notify', 'user', $id, [
            'username' => $user->username,
            'message'  => $data['message'],
        ]);

        return response()->json(['message' => 'Notification delivered.']);
    }

    /* ============================================================== */
    /* INTERNAL — recipe payload shaper                                */
    /* ============================================================== */

    protected function thinRecipe(Recipe $r, bool $withMedia = false): array
    {
        $base = [
            'id'                => (string) $r->getKey(),
            'title'             => $r->title,
            'cuisine'           => $r->cuisine,
            'author_username'   => $r->author_username,
            'author_avatar_url' => $r->author_avatar_url,
            'likes_count'       => (int) ($r->likes_count ?? 0),
            'report_count'      => (int) ($r->report_count ?? 0),
            'cook_time'         => $r->cook_time,
            'difficulty'        => $r->difficulty,
            'moderation_status' => $r->moderation_status ?? 'active',
            'featured'          => (bool) ($r->featured ?? false),
            'pinned'            => (bool) ($r->pinned ?? false),
            'created_at'        => $r->created_at,
        ];

        if ($withMedia) {
            $photos = (array) ($r->photos ?? []);
            $cover  = $photos[(int) ($r->cover_index ?? 0)] ?? ($photos[0] ?? null);
            $base['cover'] = $cover;
        }
        return $base;
    }
}
