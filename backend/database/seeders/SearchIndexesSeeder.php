<?php

namespace Database\Seeders;

use App\Models\Recipe;
use App\Models\User;
use Illuminate\Database\Seeder;

/**
 * Creates the indexes that make the live-search suggestion endpoint
 * fast. Run with:
 *
 *   php artisan db:seed --class=SearchIndexesSeeder
 *
 * Why these indexes:
 *
 * - **Text indexes** on title/cuisine/category/description/tags/ingredients
 *   power native `$text` searches if we ever want to swap out our regex
 *   path. We also use the text-index list to rank tokenized field
 *   coverage (Mongo's $meta textScore).
 *
 * - **Single-field indexes** on `likes_count`, `followers_count`, and
 *   `created_at` make the popularity-based $sort stages cheap — these
 *   are the tiebreakers after the weighted _score.
 *
 * - **Prefix-friendly** single-field indexes on `title`, `cuisine`,
 *   `category`, and `username` help case-sensitive prefix regexes that
 *   are anchored with `^`. Unanchored regexes (`/pa/i`) won't use an
 *   index — that's a MongoDB regex limitation — but anchored ones do.
 *
 * Creating an index that already exists is a no-op, so this seeder is
 * idempotent — running it twice is safe.
 */
class SearchIndexesSeeder extends Seeder
{
    public function run(): void
    {
        $this->command->info('Creating search indexes on `recipes`…');

        Recipe::raw(function ($collection) {
            // Full-text — weighted toward title.
            $collection->createIndex(
                [
                    'title'            => 'text',
                    'cuisine'          => 'text',
                    'category'         => 'text',
                    'description'      => 'text',
                    'tags'             => 'text',
                    'ingredients.name' => 'text',
                    'author_username'  => 'text',
                ],
                [
                    'name'    => 'recipes_text_idx',
                    'weights' => [
                        'title'            => 10,
                        'tags'             => 6,
                        'ingredients.name' => 5,
                        'cuisine'          => 4,
                        'category'         => 3,
                        'author_username'  => 4,
                        'description'      => 1,
                    ],
                    'default_language' => 'english',
                ]
            );

            $collection->createIndex(['title'       => 1], ['name' => 'recipes_title_idx']);
            $collection->createIndex(['cuisine'     => 1], ['name' => 'recipes_cuisine_idx']);
            $collection->createIndex(['category'    => 1], ['name' => 'recipes_category_idx']);
            $collection->createIndex(['tags'        => 1], ['name' => 'recipes_tags_idx']);
            $collection->createIndex(['likes_count' => -1], ['name' => 'recipes_likes_idx']);
            $collection->createIndex(['created_at'  => -1], ['name' => 'recipes_created_idx']);
            $collection->createIndex(['user_id'     => 1], ['name' => 'recipes_userid_idx']);

            return null;
        });

        $this->command->info('Creating search indexes on `users`…');

        User::raw(function ($collection) {
            $collection->createIndex(
                [
                    'username' => 'text',
                    'bio'      => 'text',
                    'location' => 'text',
                ],
                [
                    'name'    => 'users_text_idx',
                    'weights' => [
                        'username' => 10,
                        'location' => 3,
                        'bio'      => 1,
                    ],
                    'default_language' => 'english',
                ]
            );

            $collection->createIndex(['username'        => 1], ['name' => 'users_username_idx', 'unique' => true]);
            $collection->createIndex(['followers_count' => -1], ['name' => 'users_followers_idx']);

            return null;
        });

        $this->command->info('Done. Search indexes are in place.');
    }
}
