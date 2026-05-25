<?php

namespace App\Services;

use App\Models\Recipe;
use App\Models\Report;
use App\Models\User;

class RecipeModerationService
{
    public function isModerator(?User $user): bool
    {
        if (! $user) {
            return false;
        }

        if (! empty($user->is_admin)) {
            return true;
        }

        $admins = config('moderation.admin_usernames', []);

        return in_array($user->username, $admins, true);
    }

    public function canViewRecipe(Recipe $recipe, ?string $viewerId, ?User $viewer): bool
    {
        $status = $recipe->moderation_status ?? 'active';

        if (in_array($status, ['active', 'flagged'], true)) {
            return true;
        }

        if ($viewerId && (string) $recipe->user_id === (string) $viewerId) {
            return true;
        }

        return $this->isModerator($viewer);
    }

    public function pendingReportCount(string $recipeId): int
    {
        return Report::where('recipe_id', $recipeId)
            ->where('status', 'pending')
            ->count();
    }

    public function syncRecipeReportMeta(Recipe $recipe): void
    {
        $pending = $this->pendingReportCount((string) $recipe->getKey());
        $total   = Report::where('recipe_id', (string) $recipe->getKey())->count();

        $recipe->report_count = $total;

        $hideAt   = config('moderation.hide_threshold', 5);
        $reviewAt = config('moderation.review_threshold', 10);

        $status = $recipe->moderation_status ?? 'active';

        // `removed` (admin soft-delete) and `admin_hidden` (admin temp-hide)
        // are explicit moderator decisions — auto-sync never overrides them.
        // They only come back via the matching restore endpoint.
        if (! in_array($status, ['removed', 'admin_hidden'], true)) {
            if ($pending >= $reviewAt) {
                $status = 'review_required';
            } elseif ($pending >= $hideAt) {
                $status = 'hidden';
            } elseif ($pending > 0 && $status === 'active') {
                $status = 'flagged';
            } elseif ($pending === 0 && in_array($status, ['flagged', 'hidden', 'review_required'], true)) {
                $status = 'active';
            }
        }

        $recipe->moderation_status = $status;
        $recipe->save();
    }

    public function userAlreadyReported(string $reporterId, string $recipeId): bool
    {
        return Report::where('reporter_id', $reporterId)
            ->where('recipe_id', $recipeId)
            ->where('status', 'pending')
            ->exists();
    }
}
