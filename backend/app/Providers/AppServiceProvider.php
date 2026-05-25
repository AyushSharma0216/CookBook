<?php

namespace App\Providers;

use App\Support\HttpClient;
use GuzzleHttp\Client;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->singleton(Client::class, fn () => HttpClient::make());
    }

    public function boot(): void
    {
        Http::globalOptions(HttpClient::guzzleOptions());
    }
}
