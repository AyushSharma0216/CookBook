<?php

namespace Database\Seeders;

use App\Models\Recipe;
use App\Models\User;
use Illuminate\Database\Seeder;

/**
 * One-off backfill: snapshot every existing recipe's author avatar +
 * initialise likes_count = 0 and ratings = [] when they are missing.
 * Safe to run multiple times — won't change recipes that already have
 * the data.
 */
class BackfillRecipeAuthorsSeeder extends Seeder
{
    public function run(): void
    {
        $touched = 0;
        $recipes = Recipe::all();

        foreach ($recipes as $r) {
            $changed = false;

            if (! isset($r->author_avatar_url) && $r->user_id) {
                $user = User::find($r->user_id);
                if ($user) {
                    $r->author_avatar_url = $user->avatar_url;
                    $changed = true;
                }
            }
            if (! isset($r->likes_count) || $r->likes_count === null) {
                $r->likes_count = 0;
                $changed = true;
            }
            if (! is_array($r->ratings)) {
                $r->ratings = [];
                $changed = true;
            }

            if ($changed) {
                $r->save();
                $touched++;
            }
        }

        $this->command->info("Backfilled {$touched} of {$recipes->count()} recipes.");
    }
}
