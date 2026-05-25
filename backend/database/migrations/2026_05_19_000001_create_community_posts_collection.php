<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\Schema;
use MongoDB\Laravel\Schema\Blueprint;

return new class extends Migration
{
    protected $connection = 'mongodb';

    public function up(): void
    {
        Schema::connection('mongodb')->table('community_posts', function (Blueprint $collection) {
            $collection->index('user_id', 'community_posts_user_id_idx');
            $collection->index('created_at', 'community_posts_created_at_idx');
        });
    }

    public function down(): void
    {
        Schema::connection('mongodb')->table('community_posts', function (Blueprint $collection) {
            $collection->dropIndex('community_posts_user_id_idx');
            $collection->dropIndex('community_posts_created_at_idx');
        });
    }
};
