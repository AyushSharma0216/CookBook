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
            $collection->index('report_count', 'recipes_report_count_idx');
            $collection->index('moderation_status', 'recipes_moderation_status_idx');
        });
    }

    public function down(): void
    {
        Schema::connection('mongodb')->table('recipes', function (Blueprint $collection) {
            $collection->dropIndex('recipes_report_count_idx');
            $collection->dropIndex('recipes_moderation_status_idx');
        });
    }
};
