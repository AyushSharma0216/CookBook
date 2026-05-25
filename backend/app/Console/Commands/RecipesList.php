<?php

namespace App\Console\Commands;

use App\Models\Recipe;
use Illuminate\Console\Command;

/**
 * Debug helper: lists every recipe with its key fields, especially
 * photos[] count + cover_index. Use to verify uploads actually
 * persisted to MongoDB after creating/editing a recipe.
 *
 *   php artisan recipes:list
 *
 * For a single recipe by id:
 *   php artisan recipes:list 6655...
 */
class RecipesList extends Command
{
    protected $signature = 'recipes:list {id?}';
    protected $description = 'List recipes (with photo count) for diagnosis';

    public function handle(): int
    {
        $id = $this->argument('id');
        $query = Recipe::query()->orderBy('created_at', 'desc');
        if ($id) $query->where('_id', $id);
        $recipes = $query->limit(30)->get();

        if ($recipes->isEmpty()) {
            $this->warn('No recipes found.');
            return self::SUCCESS;
        }

        foreach ($recipes as $r) {
            $photos = $r->photos;
            $count  = is_array($photos) ? count($photos) : 0;

            $sizesKB = [];
            if (is_array($photos)) {
                foreach ($photos as $p) {
                    $sizesKB[] = round(strlen((string) $p) / 1024) . 'KB';
                }
            }

            $this->line('───────────────────────────────────────────────────');
            $this->line("id            : {$r->getKey()}");
            $this->line("title         : {$r->title}");
            $this->line("author        : @{$r->author_username}");
            $this->line("cuisine       : " . ($r->cuisine ?? '—'));
            $this->line("photos        : {$count} photo(s)" . ($count ? '  [' . implode(', ', $sizesKB) . ']' : ''));
            $this->line("cover_index   : " . ($r->cover_index ?? 0));
            $this->line("photo_count   : " . ($r->photo_count ?? 0));
            $this->line("created_at    : " . ($r->created_at ?? '—'));
        }

        $this->line('───────────────────────────────────────────────────');
        $this->line('');
        $this->info('If "photos" is 0 for a recipe you uploaded photos to,');
        $this->info('the upload payload never made it to MongoDB. If it shows');
        $this->info('N photo(s) with reasonable sizes, the data is there and');
        $this->info('the bug is purely on the frontend.');
        return self::SUCCESS;
    }
}
