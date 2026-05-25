<?php

namespace Database\Seeders;

use App\Models\Story;
use Illuminate\Database\Seeder;

/**
 * Creates the MongoDB indexes that make the stories feature snappy AND
 * the TTL index that auto-deletes expired stories.
 *
 * Run with:
 *     php artisan db:seed --class=StoryIndexesSeeder
 *
 * Idempotent — re-running is a no-op (createIndex skips when the spec
 * already exists with the same name).
 *
 * Indexes:
 *
 *   stories_ttl_idx       — TTL on `expires_at`. MongoDB scans this
 *                           collection every ~60s and deletes any
 *                           document whose `expires_at` is in the past.
 *                           So stories live exactly 24h after creation
 *                           with zero application-level cron needed.
 *
 *   stories_user_idx      — fast lookup of "all stories for one user"
 *   stories_created_idx   — ordering inside each user-bucket
 *   stories_live_idx      — surface live stories to the top of the feed
 */
class StoryIndexesSeeder extends Seeder
{
    public function run(): void
    {
        $this->command->info('Creating story indexes…');

        Story::raw(function ($collection) {
            // TTL — expireAfterSeconds:0 means "delete when expires_at < now".
            $collection->createIndex(
                ['expires_at' => 1],
                ['name' => 'stories_ttl_idx', 'expireAfterSeconds' => 0]
            );

            $collection->createIndex(['user_id'    => 1],  ['name' => 'stories_user_idx']);
            $collection->createIndex(['created_at' => -1], ['name' => 'stories_created_idx']);
            $collection->createIndex(['is_live'    => -1], ['name' => 'stories_live_idx']);

            return null;
        });

        $this->command->info('Done. Stories now auto-expire 24h after creation.');
    }
}
