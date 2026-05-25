<?php

namespace App\Http\Middleware;

use App\Models\User;
use App\Services\RecipeModerationService;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureModerator
{
    public function handle(Request $request, Closure $next): Response
    {
        $userId = $request->session()->get('user_id');
        $user   = $userId ? User::find($userId) : null;

        if (! app(RecipeModerationService::class)->isModerator($user)) {
            return response()->json(['message' => 'Forbidden.'], 403);
        }

        return $next($request);
    }
}
