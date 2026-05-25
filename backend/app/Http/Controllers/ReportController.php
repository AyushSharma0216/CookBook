<?php

namespace App\Http\Controllers;

use App\Models\Recipe;
use App\Models\Report;
use App\Models\User;
use App\Services\RecipeModerationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;

class ReportController extends Controller
{
    public function __construct(
        protected RecipeModerationService $moderation
    ) {}

    /**
     * GET /api/recipes/{id}/report-status
     */
    public function status(string $id, Request $request): JsonResponse
    {
        $recipe = Recipe::find($id);
        if (! $recipe) {
            return response()->json(['message' => 'Recipe not found.'], 404);
        }

        $userId = $request->session()->get('user_id');
        if (! $userId) {
            return response()->json([
                'can_report'      => false,
                'already_reported' => false,
            ]);
        }

        $isOwner = (string) $recipe->user_id === (string) $userId;

        return response()->json([
            'can_report'       => ! $isOwner,
            'already_reported' => ! $isOwner && $this->moderation->userAlreadyReported($userId, $id),
            'reasons'          => config('moderation.reasons'),
        ]);
    }

    /**
     * POST /api/recipes/{id}/report
     */
    public function store(string $id, Request $request): JsonResponse
    {
        $userId = $request->session()->get('user_id');
        if (! $userId) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        $key = 'report:'.$userId;
        $max = config('moderation.report_rate_limit', 8);

        if (RateLimiter::tooManyAttempts($key, $max)) {
            $seconds = RateLimiter::availableIn($key);

            return response()->json([
                'message' => "Too many reports. Please try again in {$seconds} seconds.",
            ], 429);
        }

        $recipe = Recipe::find($id);
        if (! $recipe) {
            return response()->json(['message' => 'Recipe not found.'], 404);
        }

        if ((string) $recipe->user_id === (string) $userId) {
            return response()->json(['message' => 'You cannot report your own recipe.'], 422);
        }

        if ($this->moderation->userAlreadyReported($userId, $id)) {
            return response()->json([
                'message' => 'You already reported this recipe. Our team is on it.',
            ], 422);
        }

        $data = $request->validate([
            'reason'      => ['required', 'string', 'in:'.implode(',', config('moderation.reasons'))],
            'description' => ['nullable', 'string', 'max:1000'],
        ]);

        Report::create([
            'reporter_id' => $userId,
            'recipe_id'   => $id,
            'reason'      => $data['reason'],
            'description' => isset($data['description']) ? trim($data['description']) : null,
            'status'      => 'pending',
        ]);

        RateLimiter::hit($key, 3600);

        $this->moderation->syncRecipeReportMeta($recipe->fresh());

        return response()->json([
            'message' => 'Thanks for helping keep CookBook safe & cozy.',
        ], 201);
    }
}
