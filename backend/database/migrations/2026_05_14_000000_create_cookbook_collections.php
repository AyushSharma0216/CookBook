<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\Schema;
use MongoDB\Laravel\Schema\Blueprint;

return new class extends Migration
{
    protected $connection = 'mongodb';

    public function up(): void
    {
        // Users — unique indexes on username + email
        Schema::connection('mongodb')->table('users', function (Blueprint $collection) {
            $collection->unique('username');
            $collection->unique('email');
        });
    }

    public function down(): void
    {
        Schema::connection('mongodb')->table('users', function (Blueprint $collection) {
            $collection->dropIndex('username_1');
            $collection->dropIndex('email_1');
        });
    }
};
