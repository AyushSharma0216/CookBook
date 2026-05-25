<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\Schema;
use MongoDB\Laravel\Schema\Blueprint;

return new class extends Migration
{
    protected $connection = 'mongodb';

    public function up(): void
    {
        Schema::connection('mongodb')->table('reports', function (Blueprint $collection) {
            $collection->index('recipe_id', 'reports_recipe_id_idx');
            $collection->index('reporter_id', 'reports_reporter_id_idx');
            $collection->index('status', 'reports_status_idx');
            $collection->index(
                ['reporter_id' => 1, 'recipe_id' => 1],
                'reports_reporter_recipe_idx'
            );
        });
    }

    public function down(): void
    {
        Schema::connection('mongodb')->table('reports', function (Blueprint $collection) {
            $collection->dropIndex('reports_recipe_id_idx');
            $collection->dropIndex('reports_reporter_id_idx');
            $collection->dropIndex('reports_status_idx');
            $collection->dropIndex('reports_reporter_recipe_idx');
        });
    }
};
