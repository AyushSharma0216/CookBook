<?php

namespace App\Http\Controllers;

use App\Mail\SignupOtpMail;
use App\Models\User;
use App\Services\RecipeModerationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;

class AuthController extends Controller
{
    /**
     * POST /api/auth/signup/send-otp
     *
     * Step 1 of the multi-step signup. Verifies the username + email are
     * available, generates a 6-digit code, caches it under the email
     * (10-minute TTL), and emails the code to the user.
     *
     * Rate-limited to 3 OTP sends per email per 10 minutes so a bad
     * actor can't burn through somebody's inbox.
     */
    public function sendSignupOtp(Request $request): JsonResponse
    {
        $data = $request->validate([
            'username' => ['required', 'string', 'min:3', 'max:30', 'unique:users,username'],
            'email'    => ['required', 'email:rfc', 'max:255', 'unique:users,email'],
        ]);

        $emailKey = strtolower(trim($data['email']));
        $rateKey  = "signup-otp:rate:{$emailKey}";
        if ((int) Cache::get($rateKey, 0) >= 3) {
            return response()->json([
                'message' => 'Too many codes requested. Wait a few minutes and try again.',
            ], 429);
        }

        // Cryptographically random 6-digit code. random_int avoids the
        // bias mt_rand has and keeps the code unguessable.
        $code = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);

        Cache::put(
            "signup-otp:{$emailKey}",
            [
                'code'      => $code,
                'username'  => $data['username'],
                'tries'     => 0,
            ],
            now()->addMinutes(10)
        );
        Cache::put($rateKey, (int) Cache::get($rateKey, 0) + 1, now()->addMinutes(10));

        try {
            Mail::to($data['email'])->send(new SignupOtpMail(
                code:     $code,
                username: $data['username'],
            ));
        } catch (\Throwable $e) {
            Log::error('Signup OTP send failed', [
                'error' => $e->getMessage(),
                'email' => $data['email'],
            ]);

            // Local dev fallback: if the configured SMTP creds don't work
            // (common when the Gmail App Password is revoked or missing),
            // log the OTP code so the developer can finish the signup flow
            // by reading it from storage/logs/laravel.log. Never used in
            // production — real users must receive the email.
            if (app()->environment('local')) {
                Log::warning('Signup OTP (dev fallback — read code below)', [
                    'email' => $data['email'],
                    'code'  => $code,
                ]);
                return response()->json([
                    'message'        => 'Verification code generated. (Dev: mail failed — read code from storage/logs/laravel.log)',
                    'expires_in_sec' => 600,
                    'dev_fallback'   => true,
                ]);
            }

            return response()->json([
                'message' => 'Couldn\'t send the verification email. Try again in a minute.',
            ], 502);
        }

        return response()->json([
            'message'        => 'Verification code sent.',
            'expires_in_sec' => 600,
        ]);
    }

    /**
     * POST /api/auth/signup/verify-otp
     *
     * Step 2: user enters the code. On match we hand back a short-lived
     * signup token (also cached) that the final register() call must
     * present. Five wrong tries burns the code so brute-forcing the
     * 1-in-a-million space is infeasible.
     */
    public function verifySignupOtp(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'email:rfc'],
            'code'  => ['required', 'string', 'size:6'],
        ]);

        $emailKey = strtolower(trim($data['email']));
        $stored   = Cache::get("signup-otp:{$emailKey}");

        if (! $stored) {
            return response()->json([
                'message' => 'Code expired. Request a new one.',
            ], 410);
        }

        if (($stored['tries'] ?? 0) >= 5) {
            Cache::forget("signup-otp:{$emailKey}");
            return response()->json([
                'message' => 'Too many wrong attempts. Request a new code.',
            ], 429);
        }

        if (! hash_equals((string) $stored['code'], (string) $data['code'])) {
            $stored['tries'] = ($stored['tries'] ?? 0) + 1;
            Cache::put("signup-otp:{$emailKey}", $stored, now()->addMinutes(10));
            return response()->json([
                'message' => 'Incorrect code. Try again.',
            ], 422);
        }

        // Code consumed — issue a one-use signup token tied to this email.
        Cache::forget("signup-otp:{$emailKey}");
        $token = Str::random(48);
        Cache::put(
            "signup-token:{$token}",
            [
                'email'    => $emailKey,
                'username' => $stored['username'] ?? null,
            ],
            now()->addMinutes(15)
        );

        return response()->json([
            'message' => 'Email verified.',
            'token'   => $token,
        ]);
    }

    /**
     * POST /api/auth/register
     *
     * Final signup step. Requires a `signup_token` proving the user
     * verified an OTP for this email in the last 15 minutes. The token
     * is one-use — consumed on success.
     */
    public function register(Request $request): JsonResponse
    {
        $data = $request->validate([
            'username'     => ['required', 'string', 'min:3', 'max:30', 'unique:users,username'],
            'email'        => ['required', 'email:rfc', 'max:255', 'unique:users,email'],
            'password'     => ['required', 'string', 'min:6', 'max:255', 'confirmed'],
            'signup_token' => ['required', 'string'],
        ]);

        $tokenKey = "signup-token:{$data['signup_token']}";
        $bound    = Cache::get($tokenKey);

        if (! $bound) {
            return response()->json([
                'message' => 'Verification expired. Request a new code.',
            ], 410);
        }

        if (
            strtolower(trim($data['email'])) !== ($bound['email'] ?? '')
            || ($bound['username'] ?? '') !== $data['username']
        ) {
            return response()->json([
                'message' => 'Verification doesn\'t match the username/email you submitted.',
            ], 422);
        }

        Cache::forget($tokenKey);

        $user = User::create([
            'username' => $data['username'],
            'email'    => $data['email'],
            'password' => $data['password'],
        ]);
        $this->syncAdminFlag($user);

        $request->session()->put('user_id', (string) $user->getKey());
        $request->session()->regenerate();

        return response()->json([
            'message' => 'Account created successfully.',
            'user'    => $user,
        ], 201);
    }

    /**
     * POST /api/auth/login
     */
    public function login(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email'    => ['required', 'email:rfc'],
            'password' => ['required', 'string'],
        ]);

        $user = User::where('email', $data['email'])->first();

        if (! $user || ! $user->password || ! Hash::check($data['password'], $user->password)) {
            return response()->json([
                'message' => 'These credentials do not match our records.',
            ], 401);
        }

        // Banned users can authenticate (credentials check out) but we
        // refuse to issue a session. The frontend pops a "you are banned"
        // modal off the `banned: true` flag in this response.
        if ($user->is_banned ?? false) {
            $reason = trim((string) ($user->ban_reason ?? ''));
            return response()->json([
                'message' => 'Your account has been banned.'
                    . ($reason !== '' ? " Reason: {$reason}" : ''),
                'banned'  => true,
                'reason'  => $reason !== '' ? $reason : null,
            ], 403);
        }

        $this->syncAdminFlag($user);

        $request->session()->put('user_id', (string) $user->getKey());
        $request->session()->regenerate();

        return response()->json([
            'message' => 'Signed in successfully.',
            'user'    => $user,
        ]);
    }

    /**
     * Sync the user's `is_admin` flag to whatever config('admin.emails')
     * says. Runs on register / login / /me so the flag tracks the
     * config in both directions:
     *   - Email newly added to the allowlist → flag set to true.
     *   - Email removed from the allowlist   → flag cleared back to false.
     * That keeps the config the single source of truth and prevents
     * orphan admin flags when access is revoked.
     */
    private function syncAdminFlag(?User $user): void
    {
        if (! $user) return;

        $email   = strtolower(trim((string) $user->email));
        $allowed = collect(config('admin.emails', []))
            ->map(fn ($e) => strtolower(trim($e)))
            ->filter()
            ->all();

        $shouldBeAdmin = $email !== '' && in_array($email, $allowed, true);
        $isAdminNow    = (bool) ($user->is_admin ?? false);

        if ($shouldBeAdmin !== $isAdminNow) {
            $user->is_admin = $shouldBeAdmin;
            $user->save();
        }
    }

    /**
     * GET /api/auth/me
     */
    public function me(Request $request): JsonResponse
    {
        $user = User::find($request->session()->get('user_id'));
        $this->syncAdminFlag($user);
        $mod  = app(RecipeModerationService::class);

        $followingUsernames = [];
        if ($user && ! empty($user->following_user_ids)) {
            $followingUsernames = User::whereIn('_id', $user->following_user_ids)
                ->pluck('username')
                ->all();
        }

        $userPayload = $user ? array_merge($user->toArray(), [
            'is_moderator'          => $mod->isModerator($user),
            'following_usernames'   => $followingUsernames,
        ]) : null;

        return response()->json([
            'user'             => $userPayload,
            'saved_recipe_ids' => $user?->saved_recipe_ids ?? [],
        ]);
    }

    /**
     * PATCH /api/auth/me — update editable profile fields.
     */
    public function update(Request $request): JsonResponse
    {
        $userId = $request->session()->get('user_id');
        $user   = User::find($userId);

        if (! $user) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        $data = $request->validate([
            'username'         => ['sometimes', 'string', 'min:3', 'max:30',
                                   'regex:/^[A-Za-z0-9_.\- ]+$/',
                                   'unique:users,username,' . $user->getKey() . ',_id'],
            'bio'              => ['nullable', 'string', 'max:160'],
            'location'         => ['nullable', 'string', 'max:80'],
            'quote'            => ['nullable', 'string', 'max:120'],
            'about'            => ['nullable', 'string', 'max:600'],
            'favorite_tools'   => ['nullable', 'array', 'max:6'],
            'favorite_tools.*' => ['string', 'max:40'],
            'obsessed_with'    => ['nullable', 'string', 'max:120'],
            // base64 data URL or http(s) URL; cap size around 500KB
            'avatar_url'       => ['nullable', 'string', 'max:500000'],
        ]);

        // Drop empty string values so we don't overwrite with "".
        foreach ($data as $k => $v) {
            if (is_string($v) && trim($v) === '') {
                $data[$k] = null;
            }
        }

        $user->fill($data)->save();

        return response()->json([
            'message' => 'Profile updated.',
            'user'    => $user->fresh(),
        ]);
    }

    /**
     * POST /api/auth/logout
     */
    public function logout(Request $request): JsonResponse
    {
        $request->session()->forget('user_id');
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->json([
            'message' => 'Signed out successfully.',
        ]);
    }
}
