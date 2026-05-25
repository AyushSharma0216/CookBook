<?php

namespace Database\Seeders;

use App\Models\Story;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Database\Seeder;

/**
 * One-shot seeder that creates a demo photo story attributed to a real
 * user. Use to verify the stories pipeline without going through the UI.
 *
 *   # default — posts as user matching "tanish gupta"
 *   php artisan db:seed --class=DemoStorySeeder
 *
 *   # different user (set USERNAME env var)
 *   USERNAME="ananya" php artisan db:seed --class=DemoStorySeeder
 *
 * The lookup is forgiving — it tries:
 *   1. exact match on `username`
 *   2. case-insensitive match
 *   3. partial match (regex contains)
 *
 * If no user matches, it prints the list of available usernames so you
 * can re-run with the right one.
 */
class DemoStorySeeder extends Seeder
{
    public function run(): void
    {
        $target = getenv('USERNAME') ?: 'tanish gupta';
        $this->command->info("Looking up a user matching '{$target}'…");

        $user = $this->findUser($target);

        if (! $user) {
            $this->command->warn("No user matched '{$target}'.");
            $names = User::pluck('username')->take(20)->all();
            if (count($names) > 0) {
                $this->command->line('Available usernames:');
                foreach ($names as $n) {
                    $this->command->line("  · {$n}");
                }
                $this->command->line('');
                $this->command->line('Re-run with the right name, e.g.:');
                $this->command->line("   USERNAME=\"{$names[0]}\" php artisan db:seed --class=DemoStorySeeder");
            } else {
                $this->command->warn('There are no users in the database yet. Sign up first.');
            }
            return;
        }

        $this->command->info("Found user: @{$user->username} ({$user->getKey()})");

        $story = Story::create([
            'user_id'           => (string) $user->getKey(),
            'author_username'   => $user->username,
            'author_avatar_url' => $user->avatar_url,

            'media_type' => 'photo',
            'media_url'  =>
                'https://images.unsplash.com/photo-1591814468924-caf88d1232e1?auto=format&fit=crop&w=900&q=80',
            'caption'    => 'late night ramen 🍜',

            // A nice italic-serif caption, tilted slightly, sitting toward
            // the upper-middle so the noodles peek out below.
            'caption_style' => [
                'font'     => 'italic',
                'x'        => 0.5,
                'y'        => 0.32,
                'rotation' => -6,
            ],

            'text_body'       => null,
            'bg_gradient'     => 'sunset',
            'recipe_id'       => null,
            'recipe_snapshot' => null,
            'viewers'         => [],
            'reactions'       => [],
            'is_live'         => false,

            // Explicit BSON UTCDateTime so the aggregation pipeline's
            // `expires_at > now` and the TTL index both see the right type.
            'expires_at' => new \MongoDB\BSON\UTCDateTime(
                (int) (Carbon::now()->addHours(24)->timestamp * 1000)
            ),
        ]);

        $this->command->info("✓ Story created (id={$story->getKey()}).");
        $this->command->line('');
        $this->command->line('To see it: sign in as @' . $user->username . ' (or anyone who follows them),');
        $this->command->line('then refresh /home — the first tile in the story bar should be theirs.');
    }

    /** Forgiving username lookup. */
    protected function findUser(string $target): ?User
    {
        // 1. exact
        $user = User::where('username', $target)->first();
        if ($user) return $user;

        // 2. case-insensitive (MongoDB regex)
        $user = User::where(
            'username',
            new \MongoDB\BSON\Regex('^' . preg_quote($target, '/') . '$', 'i')
        )->first();
        if ($user) return $user;

        // 3. partial / contains (last resort)
        return User::where(
            'username',
            new \MongoDB\BSON\Regex(preg_quote($target, '/'), 'i')
        )->first();
    }
}
