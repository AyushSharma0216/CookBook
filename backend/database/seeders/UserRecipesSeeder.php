<?php

namespace Database\Seeders;

use App\Models\Recipe;
use App\Models\User;
use Illuminate\Database\Seeder;

/**
 * Seeds 5 recipes for every real user (anyone not in the demo cohort).
 * Idempotent: any of the recipe titles already on the user is skipped.
 */
class UserRecipesSeeder extends Seeder
{
    public function run(): void
    {
        $demoEmails = [
            'meera@cookbook.demo',
            'aarav@cookbook.demo',
            'priya@cookbook.demo',
            'ravi@cookbook.demo',
            'anika@cookbook.demo',
        ];

        $users = User::whereNotIn('email', $demoEmails)->get();

        if ($users->isEmpty()) {
            $this->command->warn('No real users found to seed recipes for.');
            return;
        }

        $recipes = [
            [
                'title' => 'Butter Chicken',
                'cuisine' => 'Indian', 'category' => 'Dinner', 'difficulty' => 'Medium',
                'description' => 'Silky tomato-cream gravy, smoky tandoori chicken, and a pile of warm naan. The takeout you wish you ordered.',
                'servings' => 4, 'cook_time' => '50 mins',
                'ingredients' => [
                    ['qty' => '600', 'unit' => 'gm',    'name' => 'Boneless chicken thighs'],
                    ['qty' => '1',   'unit' => 'cup',   'name' => 'Yogurt'],
                    ['qty' => '4',   'unit' => 'clove', 'name' => 'Garlic'],
                    ['qty' => '1',   'unit' => 'tbsp',  'name' => 'Ginger paste'],
                    ['qty' => '400', 'unit' => 'gm',    'name' => 'Tomato puree'],
                    ['qty' => '150', 'unit' => 'ml',    'name' => 'Heavy cream'],
                    ['qty' => '2',   'unit' => 'tbsp',  'name' => 'Butter'],
                    ['qty' => '1',   'unit' => 'tsp',   'name' => 'Garam masala'],
                    ['qty' => '1',   'unit' => 'tsp',   'name' => 'Kasuri methi'],
                ],
                'steps' => [
                    'Marinate the chicken in yogurt, ginger-garlic, salt and a touch of garam masala for 1 hour.',
                    'Char the chicken in a hot pan or under the grill until edges blacken slightly.',
                    'In another pan, melt butter, add tomato puree and simmer 8 minutes until thick.',
                    'Pour in cream, stir, then add the chicken and any pan juices.',
                    'Finish with kasuri methi crushed between your palms, and serve with naan.',
                ],
                'tags' => ['weekend', 'crowd-pleaser', 'indian'],
                'dietary' => [],
                'allergens' => ['Dairy'],
            ],
            [
                'title' => 'Vegetable Biryani',
                'cuisine' => 'Indian', 'category' => 'Dinner', 'difficulty' => 'Medium',
                'description' => 'Fluffy basmati layered with golden veggies, saffron, fried onions and ghee. The dish that ends arguments.',
                'servings' => 4, 'cook_time' => '55 mins',
                'ingredients' => [
                    ['qty' => '2',   'unit' => 'cup',   'name' => 'Basmati rice'],
                    ['qty' => '3',   'unit' => 'cup',   'name' => 'Mixed vegetables, chopped'],
                    ['qty' => '2',   'unit' => 'piece', 'name' => 'Onions, sliced thin'],
                    ['qty' => '0.5', 'unit' => 'cup',   'name' => 'Yogurt'],
                    ['qty' => '0.25','unit' => 'tsp',   'name' => 'Saffron, bloomed in milk'],
                    ['qty' => '4',   'unit' => 'tbsp',  'name' => 'Ghee'],
                    ['qty' => '1',   'unit' => 'tbsp',  'name' => 'Biryani masala'],
                    ['qty' => '0.5', 'unit' => 'cup',   'name' => 'Mint + coriander leaves'],
                ],
                'steps' => [
                    'Soak rice for 30 minutes; parboil until 70% cooked, drain.',
                    'Fry sliced onions in ghee until deep golden. Reserve half.',
                    'In the remaining onions add the veggies, biryani masala and yogurt. Cook 8 minutes.',
                    'Layer: half the rice, all the veg, the other half rice, fried onions, mint, coriander, saffron milk, a swirl of ghee.',
                    'Cover tightly and dum-cook on the lowest flame for 18 minutes. Rest 10 minutes before opening.',
                ],
                'tags' => ['weekend', 'party', 'indian'],
                'dietary' => ['Vegetarian'],
                'allergens' => ['Dairy'],
            ],
            [
                'title' => 'Crispy Aloo Tikki',
                'cuisine' => 'Indian', 'category' => 'Snack', 'difficulty' => 'Easy',
                'description' => 'Spiced potato patties with crackly edges and a soft, herby middle. Eat with green chutney and chai.',
                'servings' => 4, 'cook_time' => '25 mins',
                'ingredients' => [
                    ['qty' => '500', 'unit' => 'gm',    'name' => 'Boiled potatoes, peeled'],
                    ['qty' => '0.5', 'unit' => 'cup',   'name' => 'Boiled peas'],
                    ['qty' => '2',   'unit' => 'tbsp',  'name' => 'Cornflour'],
                    ['qty' => '1',   'unit' => 'tsp',   'name' => 'Cumin'],
                    ['qty' => '1',   'unit' => 'tsp',   'name' => 'Chaat masala'],
                    ['qty' => '2',   'unit' => 'piece', 'name' => 'Green chilies, minced'],
                    ['qty' => '0.5', 'unit' => 'cup',   'name' => 'Coriander, chopped'],
                ],
                'steps' => [
                    'Mash potatoes and peas together with all the spices and herbs.',
                    'Bind with cornflour; chill for 15 minutes for easier shaping.',
                    'Shape into thick patties about 7cm wide.',
                    'Pan-fry in shallow oil over medium heat, 4 minutes per side, until deep golden.',
                    'Serve hot with green chutney and tamarind chutney.',
                ],
                'tags' => ['snack', 'street-food', 'kid-friendly'],
                'dietary' => ['Vegetarian'],
                'allergens' => [],
            ],
            [
                'title' => 'Quick Garlic Veg Stir-Fry',
                'cuisine' => 'Chinese', 'category' => 'Lunch', 'difficulty' => 'Easy',
                'description' => '15 minutes, one wok, all the crunch. Bell peppers, mushrooms and bok choy in a glossy soy-garlic sauce.',
                'servings' => 2, 'cook_time' => '15 mins',
                'ingredients' => [
                    ['qty' => '1',   'unit' => 'piece', 'name' => 'Red bell pepper, sliced'],
                    ['qty' => '150', 'unit' => 'gm',    'name' => 'Mushrooms, sliced'],
                    ['qty' => '2',   'unit' => 'piece', 'name' => 'Baby bok choy, halved'],
                    ['qty' => '5',   'unit' => 'clove', 'name' => 'Garlic, smashed'],
                    ['qty' => '3',   'unit' => 'tbsp',  'name' => 'Light soy sauce'],
                    ['qty' => '1',   'unit' => 'tbsp',  'name' => 'Sesame oil'],
                    ['qty' => '1',   'unit' => 'tsp',   'name' => 'Cornflour slurry'],
                ],
                'steps' => [
                    'Heat your wok screaming hot, add a neutral oil.',
                    'Add garlic, stir 10 seconds, then bell pepper and mushrooms.',
                    'Toss for 2 minutes; add bok choy and soy sauce.',
                    'Stir in the cornflour slurry to thicken.',
                    'Off heat, drizzle sesame oil. Serve over jasmine rice.',
                ],
                'tags' => ['quick', 'weeknight', 'asian'],
                'dietary' => ['Vegetarian', 'Vegan'],
                'allergens' => ['Soy'],
            ],
            [
                'title' => 'Mango Lassi',
                'cuisine' => 'Indian', 'category' => 'Drink', 'difficulty' => 'Easy',
                'description' => 'Cold, creamy, ripe mango blended with yogurt and a whisper of cardamom. Summer in a glass.',
                'servings' => 2, 'cook_time' => '5 mins',
                'ingredients' => [
                    ['qty' => '2',   'unit' => 'cup',   'name' => 'Ripe mango chunks (or pulp)'],
                    ['qty' => '1',   'unit' => 'cup',   'name' => 'Plain yogurt, chilled'],
                    ['qty' => '0.5', 'unit' => 'cup',   'name' => 'Cold milk'],
                    ['qty' => '2',   'unit' => 'tbsp',  'name' => 'Honey or sugar (to taste)'],
                    ['qty' => '1',   'unit' => 'pinch', 'name' => 'Green cardamom powder'],
                    ['qty' => '1',   'unit' => 'pinch', 'name' => 'Saffron strands (optional)'],
                ],
                'steps' => [
                    'Add everything to a blender; blitz until smooth and frothy.',
                    'Taste and adjust the sweetness.',
                    'Pour over a couple of ice cubes, top with a few saffron strands.',
                ],
                'tags' => ['summer', 'drink', '5-min'],
                'dietary' => ['Vegetarian', 'Gluten-free'],
                'allergens' => ['Dairy'],
            ],
        ];

        $totalCreated = 0;
        foreach ($users as $user) {
            $existingTitles = Recipe::where('user_id', (string) $user->getKey())
                ->pluck('title')
                ->all();

            foreach ($recipes as $r) {
                if (in_array($r['title'], $existingTitles, true)) {
                    continue;
                }
                $r['user_id']         = (string) $user->getKey();
                $r['author_username'] = $user->username;
                $r['cover_index']     = 0;
                $r['photo_count']     = 0;
                $r['video_count']     = 0;
                $r['video_urls']      = [];
                $r['allow_comments']  = true;
                $r['allow_save']      = true;
                Recipe::create($r);
                $totalCreated++;
            }
        }

        $this->command->info(
            "Created {$totalCreated} recipes across " . $users->count() . " real user(s)."
        );
    }
}
