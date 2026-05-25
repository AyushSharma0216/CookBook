<?php

namespace Database\Seeders;

use App\Models\CommunityPost;
use App\Models\User;
use Illuminate\Database\Seeder;

/**
 * Seeds 2 community posts per cook (20 total) covering every post type
 * the frontend renders: photo, quote, poll, recipe-share, plain text, and
 * repost. Each post carries the cook's identity stamped at the document
 * level and inside the post payload so the feed renders correctly even
 * without a join.
 *
 * Idempotent — looks up by (user_id, post.title-or-marker) when possible.
 * Cleanest if you wipe the community_posts collection first, but safe
 * to re-run as new posts.
 *
 *   php artisan db:seed --class=CookCommunityPostsSeeder
 */
class CookCommunityPostsSeeder extends Seeder
{
    public function run(): void
    {
        $cookEmails = [
            'geeta@cookbook.kitchen',
            'rana@cookbook.kitchen',
            'meera.tac@cookbook.kitchen',
            'asha.np@cookbook.kitchen',
            'arjun.cd@cookbook.kitchen',
            'aanya.b@cookbook.kitchen',
            'rohit.ls@cookbook.kitchen',
            'harman.ss@cookbook.kitchen',
            'kavita.vp@cookbook.kitchen',
            'leo.mp@cookbook.kitchen',
        ];

        $cooks = [];
        foreach ($cookEmails as $email) {
            $u = User::where('email', $email)->first();
            if ($u) $cooks[$email] = $u;
        }

        if (count($cooks) === 0) {
            $this->command->warn('No cook accounts found. Run RealCookAccountsSeeder first.');
            return;
        }

        $img = fn (string $id) =>
            "https://images.unsplash.com/photo-{$id}?auto=format&fit=crop&w=1200&q=80";

        // Each cook's two posts, designed for type variety across the set:
        // photo / quote / poll / recipe-share / text / repost. The
        // `_author` and `_marker` keys are stripped before insert.
        $posts = [
            // 1. Geeta — photo + quote
            [
                '_author' => 'geeta@cookbook.kitchen',
                '_marker' => 'photo-dal-makhani',
                'kind'    => 'photo',
                'post'    => [
                    'caption' => "9 PM. Eight hours of slow simmer paid off. Two spoons of butter went in at the end. The smoke trick from naani's notebook is real — try it.",
                    'image'   => $img('1546833999-b9f581a1996d'),
                    'likes'   => 142,
                ],
            ],
            [
                '_author' => 'geeta@cookbook.kitchen',
                '_marker' => 'quote-ghee',
                'kind'    => 'quote',
                'post'    => [
                    'quote' => "Ghee is not optional. It never was.",
                    'likes' => 87,
                ],
            ],

            // 2. Saffron Spoon — recipe-share + poll
            [
                '_author' => 'rana@cookbook.kitchen',
                '_marker' => 'recipe-share-biryani',
                'kind'    => 'recipe',
                'post'    => [
                    'caption' => "Published the full kacchi method. 30-min prep, 4-hr marinade, 35 min on dum. No shortcuts in this one — read it twice before you start.",
                    'recipe'  => [
                        'title'       => 'Hyderabadi Chicken Dum Biryani',
                        'cuisine'     => 'Indian',
                        'difficulty'  => 'Hard',
                        'cook_time'   => '1 hr',
                        'description' => "The proper kacchi-style biryani — raw marinated chicken layered with par-cooked rice, dum-sealed.",
                        'image'       => $img('1633945274405-b6c8069047b0'),
                    ],
                    'likes'   => 198,
                ],
            ],
            [
                '_author' => 'rana@cookbook.kitchen',
                '_marker' => 'poll-biryani-style',
                'kind'    => 'poll',
                'post'    => [
                    'question'   => "Settle this once and for all — which biryani is the real biryani?",
                    'options'    => [
                        ['label' => 'Hyderabadi (kacchi, dum-sealed)', 'pct' => 41],
                        ['label' => 'Lucknowi (pakki, delicate, no chilli)', 'pct' => 24],
                        ['label' => 'Kolkata (with potato + egg)', 'pct' => 19],
                        ['label' => 'Ambur / Dindigul (Tamil short-grain)', 'pct' => 16],
                    ],
                    'totalVotes' => 312,
                    'likes'      => 64,
                ],
            ],

            // 3. Tiny Apt Chef — photo + text
            [
                '_author' => 'meera.tac@cookbook.kitchen',
                '_marker' => 'photo-one-pan',
                'kind'    => 'photo',
                'post'    => [
                    'caption' => "Tuesday dinner: 20 minutes, one pan, one bowl, one spoon to wash. Chicken thighs, garlic, lemon, butter — that's the whole list.",
                    'image'   => $img('1604908176997-125f25cc6f3d'),
                    'likes'   => 96,
                ],
            ],
            [
                '_author' => 'meera.tac@cookbook.kitchen',
                '_marker' => 'text-cold-rice',
                'kind'    => 'post',
                'post'    => [
                    'caption' => "PSA for everyone in a tiny kitchen: never throw away leftover rice. Spread it on a tray in the fridge overnight. That cold, separated, slightly-dry rice is the only rice that makes proper fried rice. Fresh hot rice will betray you every time.",
                    'likes'   => 73,
                ],
            ],

            // 4. Naani's Pantry — quote + photo
            [
                '_author' => 'asha.np@cookbook.kitchen',
                '_marker' => 'quote-letters',
                'kind'    => 'quote',
                'post'    => [
                    'quote' => "Recipes are letters from the people we miss.",
                    'likes' => 124,
                ],
            ],
            [
                '_author' => 'asha.np@cookbook.kitchen',
                '_marker' => 'photo-sheermal',
                'kind'    => 'photo',
                'post'    => [
                    'caption' => "Naani's sheermal — saffron-brushed, oven-baked, slightly sweet. The first time it came out exactly right I called my mother and cried a little.",
                    'image'   => $img('1565299585323-38d6b0865b47'),
                    'likes'   => 68,
                ],
            ],

            // 5. Curry Diary — photo + recipe-share
            [
                '_author' => 'arjun.cd@cookbook.kitchen',
                '_marker' => 'photo-meals-plate',
                'kind'    => 'photo',
                'post'    => [
                    'caption' => "Saturday lunch in Mylapore. Sambar, rasam, beans poriyal, curd, papad, and the kind of filter coffee that can fix any week.",
                    'image'   => $img('1567188040759-fb8a883dc6d8'),
                    'likes'   => 138,
                ],
            ],
            [
                '_author' => 'arjun.cd@cookbook.kitchen',
                '_marker' => 'recipe-share-rasam',
                'kind'    => 'recipe',
                'post'    => [
                    'caption' => "The five-ingredient rasam I make every Sunday. Don't boil it once the tadka goes in — that's the entire trick.",
                    'recipe'  => [
                        'title'       => 'Tomato Rasam',
                        'cuisine'     => 'Indian',
                        'difficulty'  => 'Easy',
                        'cook_time'   => '20 min',
                        'description' => "Thin tangy-peppery broth that ends a rice meal or fixes a cold.",
                        'image'       => $img('1631515243349-e0cb75fb8d3a'),
                    ],
                    'likes'   => 91,
                ],
            ],

            // 6. Bowls by Aanya — poll + photo
            [
                '_author' => 'aanya.b@cookbook.kitchen',
                '_marker' => 'poll-bowl-base',
                'kind'    => 'poll',
                'post'    => [
                    'question'   => "What's your default base for a lunch bowl?",
                    'options'    => [
                        ['label' => 'Brown rice',        'pct' => 22],
                        ['label' => 'Quinoa',            'pct' => 31],
                        ['label' => 'Soba noodles',      'pct' => 18],
                        ['label' => 'Mixed greens only', 'pct' => 29],
                    ],
                    'totalVotes' => 187,
                    'likes'      => 41,
                ],
            ],
            [
                '_author' => 'aanya.b@cookbook.kitchen',
                '_marker' => 'photo-buddha-bowl',
                'kind'    => 'photo',
                'post'    => [
                    'caption' => "Today's lunch box — sesame soba, roasted sweet potato, crispy tofu, edamame, pomegranate. Better at room temp than warm, weirdly.",
                    'image'   => $img('1505253758473-96b7015fcd40'),
                    'likes'   => 108,
                ],
            ],

            // 7. Lazy Sunday — photo + quote
            [
                '_author' => 'rohit.ls@cookbook.kitchen',
                '_marker' => 'photo-pancakes',
                'kind'    => 'photo',
                'post'    => [
                    'caption' => "Two-stack, butter melting, syrup pooling, no plans till evening. This is the whole point of Sundays.",
                    'image'   => $img('1567620905732-2d1ec7ab7445'),
                    'likes'   => 156,
                ],
            ],
            [
                '_author' => 'rohit.ls@cookbook.kitchen',
                '_marker' => 'quote-sunday',
                'kind'    => 'quote',
                'post'    => [
                    'quote' => "Cooking is a Sunday, not a Tuesday.",
                    'likes' => 132,
                ],
            ],

            // 8. Spice & Smoke — recipe-share + repost (of Geeta's dal makhani photo)
            [
                '_author' => 'harman.ss@cookbook.kitchen',
                '_marker' => 'recipe-share-tandoori',
                'kind'    => 'recipe',
                'post'    => [
                    'caption' => "Posted the 24-hour tandoori method. Skin off, deep slashes, two marinades — the second one with mustard oil for that punch. Yogurt time is non-negotiable.",
                    'recipe'  => [
                        'title'       => 'Tandoori Chicken (24-Hour Marinade)',
                        'cuisine'     => 'Indian',
                        'difficulty'  => 'Medium',
                        'cook_time'   => '30 min',
                        'description' => "Classic Punjabi tandoori chicken with the double-marinade method.",
                        'image'       => $img('1599487488170-d11ec9c172f0'),
                    ],
                    'likes'   => 144,
                ],
            ],
            [
                '_author' => 'harman.ss@cookbook.kitchen',
                '_marker' => 'repost-geeta-dal',
                'kind'    => 'repost',
                'post'    => [
                    'thoughts' => "This is the proper way. The smoke step is what separates restaurant dal makhani from home dal makhani. Try it once.",
                    'original' => [
                        'id'      => 'orig-geeta-dal',
                        'kind'    => 'photo',
                        'author'  => 'geetas_kitchen',
                        'handle'  => 'geetas_kitchen',
                        'avatar'  => 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=400&q=80',
                        'when'    => '1d ago',
                        'caption' => "9 PM. Eight hours of slow simmer paid off. The smoke trick from naani's notebook is real.",
                        'image'   => $img('1546833999-b9f581a1996d'),
                    ],
                    'likes'    => 47,
                ],
            ],

            // 9. Veggie Plate — poll + photo
            [
                '_author' => 'kavita.vp@cookbook.kitchen',
                '_marker' => 'poll-gujarati-breakfast',
                'kind'    => 'poll',
                'post'    => [
                    'question'   => "Best Gujarati breakfast — pick one and fight me about it.",
                    'options'    => [
                        ['label' => 'Khaman dhokla + tea',     'pct' => 36],
                        ['label' => 'Methi thepla + dahi',     'pct' => 28],
                        ['label' => 'Fafda + jalebi + chutney','pct' => 23],
                        ['label' => 'Khakra + masala',         'pct' => 13],
                    ],
                    'totalVotes' => 261,
                    'likes'      => 58,
                ],
            ],
            [
                '_author' => 'kavita.vp@cookbook.kitchen',
                '_marker' => 'photo-dhokla',
                'kind'    => 'photo',
                'post'    => [
                    'caption' => "Sunday morning dhokla — the trick is to NOT skip the sugar water tadka. Without it, you've made besan cake. With it, you've made dhokla.",
                    'image'   => $img('1631452180519-c014fe946bc7'),
                    'likes'   => 79,
                ],
            ],

            // 10. Midnight Pasta — quote + repost (of Aanya's bibimbap)
            [
                '_author' => 'leo.mp@cookbook.kitchen',
                '_marker' => 'quote-pasta-water',
                'kind'    => 'quote',
                'post'    => [
                    'quote' => "The pasta water is the sauce. The pasta water is the sauce. The pasta water is the sauce.",
                    'likes' => 167,
                ],
            ],
            [
                '_author' => 'leo.mp@cookbook.kitchen',
                '_marker' => 'repost-aanya-bowl',
                'kind'    => 'repost',
                'post'    => [
                    'thoughts' => "Reading this at 1 AM and now I want a fried egg on rice. Aanya's gochujang ratio is the only one that works — three spoons, not two.",
                    'original' => [
                        'id'      => 'orig-aanya-bibimbap',
                        'kind'    => 'photo',
                        'author'  => 'bowls_aanya',
                        'handle'  => 'bowls_aanya',
                        'avatar'  => 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
                        'when'    => '2d ago',
                        'caption' => "Vegetarian bibimbap night. Crispy rice at the bottom is the whole reason this dish exists.",
                        'image'   => $img('1546069901-ba9599a7e63c'),
                    ],
                    'likes'    => 53,
                ],
            ],
        ];

        $created = 0;
        $updated = 0;

        foreach ($posts as $entry) {
            $authorEmail = $entry['_author'];
            $marker      = $entry['_marker'];
            $cook        = $cooks[$authorEmail] ?? null;
            if (! $cook) continue;

            $kind = $entry['kind'];
            $postPayload = $entry['post'];

            // Stamp identity inside the payload too — the frontend reads
            // author/handle/avatar from `post` for the rendered card.
            $postPayload['author']     = $cook->username;
            $postPayload['handle']     = $cook->username;
            $postPayload['avatar']     = $cook->avatar_url;
            $postPayload['kind']       = $kind;
            $postPayload['_seed_marker'] = $marker; // for idempotent lookup

            // Zero out every engagement signal regardless of what's in
            // the seed data. Real likes / votes / comments / reactor
            // avatars only come from real user interactions.
            $postPayload['likes']         = 0;
            $postPayload['liked_by']      = [];
            $postPayload['comments']      = [];
            $postPayload['reactors']      = [];
            $postPayload['extraReactors'] = 0;
            if ($kind === 'poll' && isset($postPayload['options'])) {
                $postPayload['options'] = array_map(function ($o) {
                    if (is_array($o)) $o['pct'] = 0;
                    return $o;
                }, $postPayload['options']);
                $postPayload['totalVotes'] = 0;
            }

            $existing = CommunityPost::where('user_id', (string) $cook->getKey())
                ->where('post._seed_marker', $marker)
                ->first();

            $doc = [
                'user_id'            => (string) $cook->getKey(),
                'author_username'    => $cook->username,
                'author_avatar_url'  => $cook->avatar_url,
                'kind'               => $kind,
                'post'               => $postPayload,
            ];

            if ($existing) {
                $existing->fill($doc)->save();
                $updated++;
            } else {
                CommunityPost::create($doc);
                $created++;
            }
        }

        $this->command->info("Community posts seeded — created: {$created}, updated: {$updated}.");
    }
}
