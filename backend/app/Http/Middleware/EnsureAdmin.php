<?php

namespace App\Http\Middleware;

use App\Models\User;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Hard gate for /api/admin/*.
 *
 * Three checks, in order — any failure → 403:
 *   1. session is signed in
 *   2. the user's email is in config('admin.emails')
 *   3. the user has is_admin = true on their document
 *
 * The email whitelist is the primary gate (per platform brief — only
 * cookbook016002@gmail.com is admin). The `is_admin` flag is defense in
 * depth: if the row is ever flipped to false (e.g. emergency revocation)
 * the gate slams shut even before we audit config.
 */
class EnsureAdmin
{
    public function handle(Request $request, Closure $next): Response
    {
        $userId = $request->session()->get('user_id');
        if (! $userId) {
            return response()->json(['message' => 'Authentication required.'], 401);
        }

        /** @var User|null $user */
        $user = User::find($userId);
        if (! $user) {
            return response()->json(['message' => 'Authentication required.'], 401);
        }

        $allowed = collect(config('admin.emails', []))
            ->map(fn ($e) => strtolower(trim($e)))
            ->filter()
            ->all();

        $email = strtolower((string) ($user->email ?? ''));

        if (! in_array($email, $allowed, true) || ! ($user->is_admin ?? false)) {
            return response()->json(['message' => 'Forbidden — admin access only.'], 403);
        }

        // Stamp last activity so we can show admin "last seen" later.
        $user->last_seen_at = now();
        $user->save();

        // Make the resolved admin available to controllers without another
        // DB round-trip.
        $request->attributes->set('admin_user', $user);

        return $next($request);
    }
}
