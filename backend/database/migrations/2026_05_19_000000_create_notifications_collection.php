<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\Schema;
use MongoDB\Laravel\Schema\Blueprint;

return new class extends Migration
{
    protected $connection = 'mongodb';

    public function up(): void
    {
        Schema::connection('mongodb')->table('notifications', function (Blueprint $collection) {
            $collection->index('user_id', 'notifications_user_id_idx');
            $collection->index(['user_id' => 1, 'read' => 1], 'notifications_user_read_idx');
            $collection->index('created_at', 'notifications_created_at_idx');
        });
    }

    public function down(): void
    {
        Schema::connection('mongodb')->table('notifications', function (Blueprint $collection) {
            $collection->dropIndex('notifications_user_id_idx');
            $collection->dropIndex('notifications_user_read_idx');
            $collection->dropIndex('notifications_created_at_idx');
        });
    }
};
