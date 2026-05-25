<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\Schema;
use MongoDB\Laravel\Schema\Blueprint;

return new class extends Migration
{
    protected $connection = 'mongodb';

    public function up(): void
    {
        Schema::connection('mongodb')->table('recipes', function (Blueprint $collection) {
            // Fast lookups for "my recipes" + cuisine/category filters on the feed
            $collection->index('user_id');
            $collection->index('cuisine');
            $collection->index('category');
            $collection->index('difficulty');
            // Newest-first feed ordering
            $collection->index(['created_at' => -1]);
        });
    }

    public function down(): void
    {
        Schema::connection('mongodb')->table('recipes', function (Blueprint $collection) {
            $collection->dropIndex('user_id_1');
            $collection->dropIndex('cuisine_1');
            $collection->dropIndex('category_1');
            $collection->dropIndex('difficulty_1');
            $collection->dropIndex('created_at_-1');
        });
    }
};
