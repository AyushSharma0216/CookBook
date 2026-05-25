<?php

namespace App\Http\Controllers;

use App\Models\Recipe;
use App\Models\Report;
use App\Models\User;
use App\Services\NotificationService;
use App\Services\RecipeModerationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ModerationController extends Controller
{
    public function __construct(
        protected RecipeModerationService $moderation,
        protected NotificationService $notifications
    ) {}

    /**
     * GET /api/moderation/recipes — reported recipes, most reported first.
     */
    public function recipes(Request $request): JsonResponse
    {
        $recipes = Recipe::where('report_count', '>', 0)
            ->orderByDesc('report_count')
            ->orderByDesc('updated_at')
            ->take(50)
            ->get();

        $userId = $request->session()->get('user_id');

        $payload = $recipes->map(function (Recipe $recipe) {
            $pending = Report::where('recipe_id', (string) $recipe->getKey())
                ->where('status', 'pending')
                ->orderByDesc('created_at')
                ->get()
                ->map(fn (Report $r) => [
                    'id'          => (string) $r->getKey(),
                    'reason'      => $r->reason,
                    'description' => $r->description,
                    'status'      => $r->status,
                    'created_at'  => $r->created_at,
                ]);

            return [
                'recipe' => [
                    'id'                => (string) $recipe->getKey(),
                    'title'             => $recipe->title,
                    'author_username'   => $recipe->author_username,
                    'report_count'      => (int) ($recipe->report_count ?? 0),
                    'moderation_status' => $recipe->moderation_status ?? 'active',
                    'cuisine'           => $recipe->cuisine,
                    'created_at'        => $recipe->created_at,
                ],
                'pending_reports' => $pending,
            ];
        });

        return response()->json(['items' => $payload]);
    }

    /**
     * POST /api/moderation/reports/{reportId}/dismiss
     */
    public function dismissReport(string $reportId, Request $request): JsonResponse
    {
        $report = Report::find($reportId);
        if (! $report) {
            return response()->json(['message' => 'Report not found.'], 404);
        }

        $report->status      = 'dismissed';
        $report->reviewed_by = $request->session()->get('user_id');
        $report->reviewed_at = now();
        $report->save();

        $recipe = Recipe::find($report->recipe_id);
        if ($recipe) {
            $this->moderation->syncRecipeReportMeta($recipe);
        }

        return response()->json(['message' => 'Report dismissed.']);
    }

    /**
     * POST /api/moderation/reports/{reportId}/reviewed
     */
    public function markReviewed(string $reportId, Request $request): JsonResponse
    {
        $report = Report::find($reportId);
        if (! $report) {
            return response()->json(['message' => 'Report not found.'], 404);
        }

        $report->status      = 'reviewed';
        $report->reviewed_by = $request->session()->get('user_id');
        $report->reviewed_at = now();
        $report->save();

        return response()->json(['message' => 'Report marked reviewed.']);
    }

    /**
     * POST /api/moderation/recipes/{id}/dismiss-all — dismiss pending reports, restore recipe.
     */
    public function dismissAllForRecipe(string $id, Request $request): JsonResponse
    {
        $recipe = Recipe::find($id);
        if (! $recipe) {
            return response()->json(['message' => 'Recipe not found.'], 404);
        }

        $reviewer = $request->session()->get('user_id');

        Report::where('recipe_id', $id)
            ->where('status', 'pending')
            ->update([
                'status'      => 'dismissed',
                'reviewed_by' => $reviewer,
                'reviewed_at' => now(),
            ]);

        $recipe->moderation_status = 'active';
        $recipe->save();
        $this->moderation->syncRecipeReportMeta($recipe->fresh());

        return response()->json(['message' => 'All reports dismissed. Recipe restored.']);
    }

    /**
     * POST /api/moderation/recipes/{id}/remove — soft-remove (does not delete document).
     * Owner is notified so they know what happened.
     */
    public function removeRecipe(string $id, Request $request): JsonResponse
    {
        $recipe = Recipe::find($id);
        if (! $recipe) {
            return response()->json(['message' => 'Recipe not found.'], 404);
        }

        $reviewer = $request->session()->get('user_id');

        Report::where('recipe_id', $id)
            ->where('status', 'pending')
            ->update([
                'status'      => 'removed',
                'reviewed_by' => $reviewer,
                'reviewed_at' => now(),
            ]);

        $recipe->moderation_status = 'removed';
        $recipe->save();

        $this->notifyAuthor(
            $recipe,
            $reviewer,
            "Your recipe \"{$recipe->title}\" has been removed by a moderator."
        );

        return response()->json(['message' => 'Recipe removed from public view.']);
    }

    /**
     * POST /api/moderation/recipes/{id}/hide — temporarily hide the recipe.
     *
     * Sets `moderation_status = 'admin_hidden'`. The recipe is hidden from
     * every public surface (feeds, search, profile, even the direct URL
     * for non-owners), but unlike `remove` this status is meant to be
     * reversible via `restore`. Pending reports get marked `reviewed`
     * (not `removed`) so the moderator's intent stays distinguishable
     * in the audit trail. Owner is notified.
     */
    public function hideRecipe(string $id, Request $request): JsonResponse
    {
        $recipe = Recipe::find($id);
        if (! $recipe) {
            return response()->json(['message' => 'Recipe not found.'], 404);
        }

        $reviewer = $request->session()->get('user_id');

        Report::where('recipe_id', $id)
            ->where('status', 'pending')
            ->update([
                'status'      => 'reviewed',
                'reviewed_by' => $reviewer,
                'reviewed_at' => now(),
            ]);

        $recipe->moderation_status = 'admin_hidden';
        $recipe->save();

        $this->notifyAuthor(
            $recipe,
            $reviewer,
            "Your recipe \"{$recipe->title}\" has been temporarily hidden by a moderator while we review it."
        );

        return response()->json(['message' => 'Recipe hidden. Owner notified.']);
    }

    /**
     * POST /api/moderation/recipes/{id}/restore — bring a hidden/removed recipe back to active.
     * Resyncs report metadata so any leftover pending reports re-flag it
     * naturally; otherwise it lands at `active`.
     */
    public function restoreRecipe(string $id, Request $request): JsonResponse
    {
        $recipe = Recipe::find($id);
        if (! $recipe) {
            return response()->json(['message' => 'Recipe not found.'], 404);
        }

        $reviewer = $request->session()->get('user_id');

        $recipe->moderation_status = 'active';
        $recipe->save();
        $this->moderation->syncRecipeReportMeta($recipe->fresh());

        $this->notifyAuthor(
            $recipe,
            $reviewer,
            "Good news — your recipe \"{$recipe->title}\" is visible again."
        );

        return response()->json(['message' => 'Recipe restored.']);
    }

    /**
     * Notify the author of a moderation action. The actor is the
     * moderator that triggered the change, used to stamp the
     * notification record (not surfaced in the message).
     */
    protected function notifyAuthor(Recipe $recipe, ?string $actorId, string $message): void
    {
        $ownerId = (string) ($recipe->user_id ?? '');
        if ($ownerId === '') return;

        $actor = $actorId ? User::find($actorId) : null;

        $this->notifications->notifyUser(
            $ownerId,
            'moderation',
            $message,
            '/recipes/' . $recipe->getKey(),
            $actor,
            (string) $recipe->getKey()
        );
    }
}
