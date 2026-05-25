<?php

namespace App\Http\Middleware;

use App\Models\User;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Inverse of EnsureAdmin — used on "regular user" write endpoints so
 * admins cannot pose as ordinary users (post recipes, save, like,
 * follow, comment, etc.).
 *
 * Per platform brief: the admin account is admin-only. Reads stay open
 * (admins can technically GET public feeds, but the frontend bounces
 * them to /admin so they never see them). Writes are hard-blocked here.
 *
 * Returns 403 with a clear message so the frontend can surface it if
 * an admin somehow ends up on a write path (e.g. via a stale browser
 * tab they had before being promoted).
 */
class EnsureNotAdmin
{
    public function handle(Request $request, Closure $next): Response
    {
        $userId = $request->session()->get('user_id');
        $user   = $userId ? User::find($userId) : null;

        if ($user && ($user->is_admin ?? false)) {
            return response()->json([
                'message' => 'Admin accounts cannot perform this action. Use the admin dashboard instead.',
                'code'    => 'admin_restricted',
            ], 403);
        }

        return $next($request);
    }
}
