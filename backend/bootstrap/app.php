<?php

use App\Http\Middleware\EnsureAdmin;
use App\Http\Middleware\EnsureModerator;
use App\Http\Middleware\EnsureNotAdmin;
use App\Http\Middleware\EnsureSession;
use Illuminate\Cookie\Middleware\EncryptCookies;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Session\Middleware\StartSession;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web:      __DIR__.'/../routes/web.php',
        api:      __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health:   '/up',
    )
    ->withMiddleware(function (Middleware $middleware) {
        // Session support on the JSON API so we can use cookies for auth.
        $middleware->api(prepend: [
            EncryptCookies::class,
            StartSession::class,
        ]);

        // Route alias for our session-auth guard.
        $middleware->alias([
            'session.auth'  => EnsureSession::class,
            'moderator'     => EnsureModerator::class,
            'admin'         => EnsureAdmin::class,
            'not-admin'     => EnsureNotAdmin::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions) {
        //
    })
    ->create();
