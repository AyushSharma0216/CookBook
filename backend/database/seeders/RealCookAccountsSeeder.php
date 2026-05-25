<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

/**
 * Seeds 10 cook accounts that look + read like real home cooks rather
 * than placeholder usernames. Each one carries a profile photo, bio,
 * location, hand-written quote, longer "about" blurb, favorite tools,
 * and an "obsessed with" line — so the profile pages render with
 * something coherent the moment somebody clicks through.
 *
 * Run once with:
 *   php artisan db:seed --class=RealCookAccountsSeeder
 *
 * Re-running is idempotent: existing accounts are looked up by email
 * and updated in place rather than duplicated.
 */
class RealCookAccountsSeeder extends Seeder
{
    public function run(): void
    {
        $cooks = [
            [
                'username'   => 'geetas_kitchen',
                'email'      => 'geeta@cookbook.kitchen',
                'avatar_url' => 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=400&q=80',
                'bio'        => "North Indian comfort food, the way my mother taught me. Dal-roti before everything else.",
                'location'   => 'Old Delhi, India',
                'quote'      => "Ghee is not optional.",
                'about'      => "Hi, I'm Geeta. I've been cooking for my family for 28 years and finally started writing down the recipes my mother shouted at me while I stirred. Specialty: anything that involves a kadhai and 20 minutes of patience. No fusion, no shortcuts — just the food I'd actually feed you on a Sunday.",
                'favorite_tools' => ['Cast-iron kadhai', 'Wooden spoon', 'Mortar & pestle', 'Pressure cooker'],
                'obsessed_with'  => 'Slow-cooked dal makhani — overnight method only.',
            ],
            [
                'username'   => 'saffron_spoon',
                'email'      => 'rana@cookbook.kitchen',
                'avatar_url' => 'https://images.unsplash.com/photo-1502685104226-ee32379fefbe?auto=format&fit=crop&w=400&q=80',
                'bio'        => "Hyderabadi biryani, dum technique, and the long way of doing things. Saffron blooms in milk, never water.",
                'location'   => 'Hyderabad, India',
                'quote'      => "Patience is the secret spice.",
                'about'      => "Born into a family that's been making dum biryani for four generations. I run a tiny weekend supper club out of my flat. Everything here is the long way: layered, dum-sealed, rested. If your biryani took 30 minutes, we have nothing to discuss.",
                'favorite_tools' => ['Heavy-bottomed handi', 'Atta-sealed lid', 'Charcoal piece', 'Long perforated spoon'],
                'obsessed_with'  => 'Getting the bottom layer of biryani perfectly crisp without burning it.',
            ],
            [
                'username'   => 'tiny_apt_chef',
                'email'      => 'meera.tac@cookbook.kitchen',
                'avatar_url' => 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=400&q=80',
                'bio'        => "One pan. One bowl. One small kitchen. Every recipe here is for the rest of us with two burners and a tiny fridge.",
                'location'   => 'Bandra West, Mumbai',
                'quote'      => "If it needs three pots, it doesn't go in my book.",
                'about'      => "I moved to Mumbai in 2019 with a single induction stove and a borrowed pressure cooker. Everything I share is built for tight kitchens — minimal cleanup, single-pan techniques, recipes that scale down to 1 or 2 servings without sadness. Specialty: 20-minute weeknight dinners that don't taste rushed.",
                'favorite_tools' => ['Carbon-steel wok', 'Microplane', 'One sharp knife', 'Stove-top kettle'],
                'obsessed_with'  => 'Burnt-edge fried rice using last night\'s leftover rice.',
            ],
            [
                'username'   => 'naanis_pantry',
                'email'      => 'asha.np@cookbook.kitchen',
                'avatar_url' => 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=400&q=80',
                'bio'        => "My grandmother's recipe book, transcribed and triple-tested. Awadhi, Lucknowi, and the occasional Marwari raid.",
                'location'   => 'Lucknow, India',
                'quote'      => "Recipes are letters from people we miss.",
                'about'      => "When my naani passed in 2021 she left behind a handwritten Hindi notebook of 84 recipes. I'm slowly digitizing them, testing each one twice, and publishing the ones that work. Honest disclaimer: about 1 in 5 needs a heavy edit — Naani was a generous estimator.",
                'favorite_tools' => ['Stone sil-batta', 'Brass uruli', 'Cotton muslin', 'Wooden chakla-belan'],
                'obsessed_with'  => 'Lucknowi galouti kebab — passed the smoke test exactly twice.',
            ],
            [
                'username'   => 'curry_diary',
                'email'      => 'arjun.cd@cookbook.kitchen',
                'avatar_url' => 'https://images.unsplash.com/photo-1531427186611-ecfd6d936c79?auto=format&fit=crop&w=400&q=80',
                'bio'        => "South Indian everyday cooking. Sambar, rasam, kuzhambu, and an unreasonable opinion on filter coffee.",
                'location'   => 'Mylapore, Chennai',
                'quote'      => "Tempering first. Always tempering first.",
                'about'      => "Engineer by training, cook by inheritance. I write about the food I grew up with — Tamil Brahmin staples, occasional Andhra detours, and the kind of simple rice meals that fix a bad week. Mostly vegetarian, occasionally not. The filter coffee thing is non-negotiable.",
                'favorite_tools' => ['Stone grinder', 'Tadka pan', 'Filter coffee dabara', 'Iron dosa tawa'],
                'obsessed_with'  => 'The exact second mustard seeds finish spluttering — neither earlier nor later.',
            ],
            [
                'username'   => 'bowls_aanya',
                'email'      => 'aanya.b@cookbook.kitchen',
                'avatar_url' => 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
                'bio'        => "Whole bowls, lots of green, zero apology for using tofu. Lunch-prep recipes that taste better on day two.",
                'location'   => 'Koregaon Park, Pune',
                'quote'      => "Eat the rainbow, especially the green bits.",
                'about'      => "I cook the way I'd want a friend to cook for me — fresh, colorful, mostly plant-based, and built to survive a lunch box. Almost everything here doubles, freezes well, and uses ingredients you can find at a regular sabzi-mandi. No imported superfood lectures.",
                'favorite_tools' => ['Salad spinner', 'Mason jars (for dressings)', 'Bamboo steamer', 'Nakiri knife'],
                'obsessed_with'  => 'Toasted sesame dressing — there\'s a wrong way to make it and almost everyone does.',
            ],
            [
                'username'   => 'lazy_sunday',
                'email'      => 'rohit.ls@cookbook.kitchen',
                'avatar_url' => 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80',
                'bio'        => "Brunches, comfort breakfasts, and the kind of cooking where the music is louder than the stove.",
                'location'   => 'Indiranagar, Bangalore',
                'quote'      => "Cooking is a Sunday, not a Tuesday.",
                'about'      => "I cook to slow down. Pancake stacks, eggs three ways, slow-simmered baked beans, lazy aglio olio — anything where the prep IS the point. If you measure success in efficiency this is not the kitchen for you. Bring a playlist.",
                'favorite_tools' => ['Lodge cast-iron skillet', 'Wooden cutting board', 'French press', 'Whisk that\'s seen things'],
                'obsessed_with'  => 'The exact pancake thickness that holds maple syrup without going soggy.',
            ],
            [
                'username'   => 'spice_smoke',
                'email'      => 'harman.ss@cookbook.kitchen',
                'avatar_url' => 'https://images.unsplash.com/photo-1542178243-bc20204b769f?auto=format&fit=crop&w=400&q=80',
                'bio'        => "Tandoor obsession. Charcoal, marinade times measured in days, and the proper way to use a skewer.",
                'location'   => 'Amritsar, Punjab',
                'quote'      => "Smoke is a feeling, not a flavor.",
                'about'      => "I run a tiny BBQ counter outside Amritsar on weekends. Everything here is grill-or-tandoor-first. I'll talk you through marinades, brine times, charcoal types, and why the home-tandoor adapter someone sold you on Instagram won't work. Mostly non-vegetarian, with the occasional paneer tikka so good it converts skeptics.",
                'favorite_tools' => ['Tandoor (the real one)', 'Stainless skewers', 'Charcoal chimney', 'Steel marination bowls'],
                'obsessed_with'  => 'Yogurt-marinated chicken left exactly 17 hours — not 16, not 18.',
            ],
            [
                'username'   => 'veggie_plate',
                'email'      => 'kavita.vp@cookbook.kitchen',
                'avatar_url' => 'https://images.unsplash.com/photo-1545167622-3a6ac756afa4?auto=format&fit=crop&w=400&q=80',
                'bio'        => "Vegetarian only — not because of trends, but because it's how I grew up. Gujarati thalis, Rajasthani staples, the occasional South tribute.",
                'location'   => 'Paldi, Ahmedabad',
                'quote'      => "Vegetables don't need to apologize for being vegetables.",
                'about'      => "Fourth-generation vegetarian. I cook the kind of food that doesn't need a meat substitute because it was never trying to be meat. Khaman, undhiyu, dal bati, gatte ki sabzi — everyday Gujarati and Rajasthani plates. Quiet, hearty, and probably better with a glass of buttermilk.",
                'favorite_tools' => ['Iron tava', 'Kansa thali (for serving)', 'Hand chakki', 'Long-handled karchhi'],
                'obsessed_with'  => 'Steaming dhokla just past the pour-test point.',
            ],
            [
                'username'   => 'midnight_pasta',
                'email'      => 'leo.mp@cookbook.kitchen',
                'avatar_url' => 'https://images.unsplash.com/photo-1547425260-76bcadfb4f2c?auto=format&fit=crop&w=400&q=80',
                'bio'        => "Italian fundamentals + Goan instincts. Pasta after midnight, often barefoot, occasionally with a leftover sausage curry on the side.",
                'location'   => 'Panaji, Goa',
                'quote'      => "The pasta water is the sauce.",
                'about'      => "Half my training was in a Roman trattoria, half on a Goan beach. I write about classic Italian pastas with the kind of respect they deserve, plus a few hybrids — chorizo aglio olio, vindaloo ragu — that worked out way better than I'd planned. Nothing fancy. Just very, very good late-night cooking.",
                'favorite_tools' => ['Bronze-die pasta', 'Big pot of salted water', 'Microplane (for parm)', 'Wooden spider strainer'],
                'obsessed_with'  => 'Cacio e pepe — fail it three times before you start blaming the cheese.',
            ],
        ];

        $defaultPassword = 'CookBook123!';

        foreach ($cooks as $c) {
            $existing = User::where('email', $c['email'])->first();

            $payload = [
                'username'            => $c['username'],
                'email'               => $c['email'],
                // The model casts 'password' => 'hashed' so a plain string
                // is automatically bcrypt'd before save.
                'password'            => $defaultPassword,
                'avatar_url'          => $c['avatar_url'],
                'bio'                 => $c['bio'],
                'location'            => $c['location'],
                'quote'               => $c['quote'],
                'about'               => $c['about'],
                'favorite_tools'      => $c['favorite_tools'],
                'obsessed_with'       => $c['obsessed_with'],
                'followers_count'     => 0,
                'following_count'     => 0,
                'is_admin'            => false,
                'is_banned'           => false,
                'shadow_banned'       => false,
            ];

            if ($existing) {
                // Don't overwrite the password if the account is already
                // in use — just refresh the cosmetic profile fields.
                unset($payload['password']);
                $existing->fill($payload)->save();
            } else {
                User::create($payload);
            }
        }

        $this->command->info('Seeded/refreshed ' . count($cooks) . ' cook accounts (default password: ' . $defaultPassword . ').');
    }
}
