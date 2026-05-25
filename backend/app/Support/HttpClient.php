<?php

namespace App\Support;

use GuzzleHttp\Client;

class HttpClient
{
    public static function guzzleOptions(): array
    {
        $bundle = base_path('cacert.pem');

        if (file_exists($bundle)) {
            return ['verify' => $bundle];
        }

        // Windows dev fallback when cacert.pem is missing (local only).
        if (app()->environment('local')) {
            return ['verify' => false];
        }

        return ['verify' => true];
    }

    public static function make(): Client
    {
        return new Client(static::guzzleOptions());
    }
}
