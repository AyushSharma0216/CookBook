<?php

namespace App\Support;

use GuzzleHttp\Client;

class HttpClient
{
    public static function guzzleOptions(): array
    {
        // Local dev on Windows frequently has no CA bundle configured and a
        // bundled cacert.pem can go stale; skip verification entirely so
        // Google OAuth works out of the box. Never applied in prod.
        if (app()->environment('local')) {
            return ['verify' => false];
        }

        $bundle = base_path('cacert.pem');
        if (file_exists($bundle)) {
            return ['verify' => $bundle];
        }

        return ['verify' => true];
    }

    public static function make(): Client
    {
        return new Client(static::guzzleOptions());
    }
}
