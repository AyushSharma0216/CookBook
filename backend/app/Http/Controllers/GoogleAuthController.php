<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Support\HttpClient;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Laravel\Socialite\Contracts\User as SocialiteUser;
use Laravel\Socialite\Facades\Socialite;

class GoogleAuthController extends Controller
{
    public function redirect(Request $request): RedirectResponse
    {
        $frontend = $this->frontendOrigin($request);
        $request->session()->put('oauth_frontend_origin', $frontend);

        return $this->google()
            ->redirectUrl($this->callbackUrl($frontend))
            ->redirect();
    }

    public function callback(Request $request): RedirectResponse
    {
        $frontend = rtrim(
            $request->session()->pull('oauth_frontend_origin')
                ?: $this->frontendOrigin($request),
            '/'
        );

        try {
            $googleUser = $this->google()
                ->redirectUrl($this->callbackUrl($frontend))
                ->user();
        } catch (\Throwable $e) {
            Log::warning('Google OAuth failed', [
                'exception' => $e::class,
                'error'     => $e->getMessage(),
            ]);

            return redirect("{$frontend}/login?error=google");
        }

        if (! $googleUser->getEmail()) {
            return redirect("{$frontend}/login?error=google");
        }

        try {
            $user = $this->findOrCreateUser($googleUser);
        } catch (\Throwable $e) {
            Log::warning('Google OAuth user persist failed', [
                'exception' => $e::class,
                'error'     => $e->getMessage(),
            ]);

            return redirect("{$frontend}/login?error=google");
        }

        // Auto-promote: if this email is on the admin allowlist
        // (config/admin.php), make sure the is_admin flag is set so the
        // EnsureAdmin middleware accepts the session.
        $this->syncAdminFlag($user);

        $request->session()->regenerate();
        $request->session()->put('user_id', (string) $user->getKey());
        $request->session()->save();

        return redirect("{$frontend}/auth/callback");
    }

    /** Stateless OAuth — no session state check against Google. */
    private function google()
    {
        return Socialite::driver('google')
            ->stateless()
            ->setHttpClient(HttpClient::make());
    }

    /**
     * Must match the URL Google redirects to. In dev this is the Vite origin
     * (e.g. http://localhost:5173/api/...) so the session cookie is on :5173.
     */
    private function callbackUrl(string $frontendOrigin): string
    {
        return rtrim($frontendOrigin, '/').'/api/auth/google/callback';
    }

    private function frontendOrigin(Request $request): string
    {
        $origin = $request->query('origin');
        if (is_string($origin) && preg_match('#^https?://[a-z0-9.\-]+(:\d+)?$#i', $origin)) {
            return $origin;
        }

        return rtrim(config('app.frontend_url', 'http://localhost:5173'), '/');
    }

    private function findOrCreateUser(SocialiteUser $googleUser): User
    {
        $user = User::where('google_id', $googleUser->getId())->first();

        if (! $user) {
            $user = User::where('email', $googleUser->getEmail())->first();

            if ($user) {
                $user->google_id = $googleUser->getId();
                if (! $user->avatar_url && $googleUser->getAvatar()) {
                    $user->avatar_url = $googleUser->getAvatar();
                }
                $user->save();

                return $user;
            }
        }

        if ($user) {
            return $user;
        }

        return User::create([
            'username'   => $this->uniqueUsername($googleUser),
            'email'      => $googleUser->getEmail(),
            'google_id'  => $googleUser->getId(),
            'avatar_url' => $googleUser->getAvatar(),
        ]);
    }

    /**
     * Auto-grant admin to anyone on the config('admin.emails') allowlist.
     *
     * This means designated admins never have to manually flip a DB flag
     * — sign in once and the middleware accepts them. If the email is
     * later removed from the allowlist, the next login leaves the flag
     * alone (we only set, never unset, since unset is a manual action).
     */
    private function syncAdminFlag(User $user): void
    {
        $email   = strtolower(trim((string) $user->email));
        $allowed = collect(config('admin.emails', []))
            ->map(fn ($e) => strtolower(trim($e)))
            ->filter()
            ->all();

        if ($email !== '' && in_array($email, $allowed, true) && ! ($user->is_admin ?? false)) {
            $user->is_admin = true;
            $user->save();
        }
    }

    private function uniqueUsername(SocialiteUser $googleUser): string
    {
        $base = Str::slug(
            $googleUser->getNickname()
                ?: Str::before($googleUser->getEmail(), '@')
                ?: 'cook',
            '_'
        );
        $base = Str::limit($base, 24, '') ?: 'cook';
        $base = preg_replace('/[^A-Za-z0-9_.\- ]/', '', $base) ?: 'cook';

        $candidate = $base;
        $n         = 0;

        while (User::where('username', $candidate)->exists()) {
            $n++;
            $suffix    = (string) $n;
            $candidate = Str::limit($base, 30 - strlen($suffix), '') . $suffix;
        }

        return $candidate;
    }
}
