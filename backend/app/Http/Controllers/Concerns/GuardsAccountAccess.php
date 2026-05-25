<?php

namespace App\Http\Controllers\Concerns;

use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Shared ban / shadow-ban guards for write endpoints.
 *
 * Use these at the top of any controller method that mutates content:
 *
 *   if ($resp = $this->blockIfBanned($request)) return $resp;
 *   if ($this->isShadowBanned($request)) {
 *       return response()->json([...fake success shape...], 201);
 *   }
 *
 * - **Banned** users get a real 403 with `banned: true` so the frontend
 *   can pop the "you are banned" modal.
 * - **Shadow-banned** users see a fake success from the caller's chosen
 *   response so their post / comment looks like it went through. The
 *   data is never persisted, so on the next refresh / poll it vanishes
 *   — which is exactly the deception shadow-ban is meant to provide.
 */
trait GuardsAccountAccess
{
    protected function currentUser(Request $request): ?User
    {
        $id = $request->session()->get('user_id');
        return $id ? User::find($id) : null;
    }

    /** Returns a 403 JsonResponse if the current user is banned, else null. */
    protected function blockIfBanned(Request $request): ?JsonResponse
    {
        $user = $this->currentUser($request);
        if (! $user) return null;
        if (! ($user->is_banned ?? false)) return null;

        $reason = trim((string) ($user->ban_reason ?? ''));
        return response()->json([
            'message' => 'Your account has been banned.'
                . ($reason !== '' ? " Reason: {$reason}" : ''),
            'banned'  => true,
            'reason'  => $reason !== '' ? $reason : null,
        ], 403);
    }

    /** True if the current session belongs to a shadow-banned user. */
    protected function isShadowBanned(Request $request): bool
    {
        $user = $this->currentUser($request);
        return (bool) ($user?->shadow_banned ?? false);
    }
}
