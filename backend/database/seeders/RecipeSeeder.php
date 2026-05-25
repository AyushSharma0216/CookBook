<?php

namespace Database\Seeders;

use App\Models\Recipe;
use App\Models\User;
use Illuminate\Database\Seeder;

class RecipeSeeder extends Seeder
{
    public function run(): void
    {
        // -------- 7 demo accounts -------------------------------------------------
        $accounts = [
            ['username' => 'meera_p', 'email' => 'meera@cookbook.demo',  'password' => 'secret123'],
            ['username' => 'aarav_k', 'email' => 'aarav@cookbook.demo',  'password' => 'secret123'],
            ['username' => 'priya_s', 'email' => 'priya@cookbook.demo',  'password' => 'secret123'],
            ['username' => 'ravi_v',  'email' => 'ravi@cookbook.demo',   'password' => 'secret123'],
            ['username' => 'anika_t', 'email' => 'anika@cookbook.demo',  'password' => 'secret123'],
            ['username' => 'diego_r', 'email' => 'diego@cookbook.demo',  'password' => 'secret123'],
            ['username' => 'jin_w',   'email' => 'jin@cookbook.demo',    'password' => 'secret123'],
        ];

        $users = [];
        foreach ($accounts as $acc) {
            $u = User::where('email', $acc['email'])->first();
            if (! $u) {
                $u = User::create($acc);
            }
            $users[$acc['username']] = $u;
        }

        // -------- clean prior demo recipes so re-running is idempotent ------------
        $demoUserIds = array_map(fn ($u) => (string) $u->getKey(), $users);
        Recipe::whereIn('user_id', $demoUserIds)->delete();

        // -------- 10 recipes (2 per user) -----------------------------------------
        $recipes = [
            // -------- Meera --------
            [
                'author' => 'meera_p',
                'title' => 'Smoky Baingan Bharta',
                'cuisine' => 'Indian', 'category' => 'Dinner', 'difficulty' => 'Easy',
                'description' => 'Charred eggplant slow-simmered with tomato, ginger and a kick of green chili. Best with hot phulka.',
                'servings' => 4, 'cook_time' => '35 mins',
                'ingredients' => [
                    ['qty' => '2',   'unit' => 'piece', 'name' => 'Large eggplants'],
                    ['qty' => '3',   'unit' => 'piece', 'name' => 'Tomatoes, finely chopped'],
                    ['qty' => '1',   'unit' => 'piece', 'name' => 'Onion, finely chopped'],
                    ['qty' => '4',   'unit' => 'clove', 'name' => 'Garlic, minced'],
                    ['qty' => '1',   'unit' => 'tsp',   'name' => 'Cumin seeds'],
                    ['qty' => '2',   'unit' => 'tbsp',  'name' => 'Mustard oil'],
                    ['qty' => '1',   'unit' => 'tsp',   'name' => 'Salt'],
                ],
                'steps' => [
                    'Char the eggplants directly over a gas flame until the skin is black and the flesh feels soft.',
                    'Let them cool, peel off the skin, and mash the pulp roughly with a fork.',
                    'Heat the mustard oil, splutter the cumin, then sauté onion and garlic until golden.',
                    'Add tomatoes and salt; cook until the oil separates.',
                    'Fold in the mashed eggplant. Simmer for 8–10 minutes, finish with coriander.',
                ],
                'tags' => ['weeknight', 'north-indian', 'comfort'],
                'dietary' => ['Vegetarian', 'Gluten-free'],
                'allergens' => [],
                'video_urls' => [],
                'allow_comments' => true, 'allow_save' => true,
            ],
            [
                'author' => 'meera_p',
                'title' => 'Creamy Mushroom Risotto',
                'cuisine' => 'Italian', 'category' => 'Dinner', 'difficulty' => 'Medium',
                'description' => 'Arborio rice slow-cooked into silky comfort, finished with parmesan and a glug of cream.',
                'servings' => 3, 'cook_time' => '40 mins',
                'ingredients' => [
                    ['qty' => '1.5', 'unit' => 'cup',   'name' => 'Arborio rice'],
                    ['qty' => '300', 'unit' => 'gm',    'name' => 'Mixed mushrooms, sliced'],
                    ['qty' => '1',   'unit' => 'L',     'name' => 'Warm vegetable stock'],
                    ['qty' => '1',   'unit' => 'piece', 'name' => 'Shallot, finely diced'],
                    ['qty' => '50',  'unit' => 'gm',    'name' => 'Parmesan, grated'],
                    ['qty' => '2',   'unit' => 'tbsp',  'name' => 'Butter'],
                ],
                'steps' => [
                    'Sauté shallot in butter until soft, add mushrooms and brown them.',
                    'Stir in rice and toast for 1 minute.',
                    'Add stock one ladle at a time, stirring until each ladle is absorbed.',
                    'When rice is al dente, remove from heat and stir in parmesan.',
                    'Rest 2 minutes, plate, and crack black pepper on top.',
                ],
                'tags' => ['date-night', 'italian', 'comfort'],
                'dietary' => ['Vegetarian'],
                'allergens' => ['Dairy'],
                'video_urls' => [],
                'allow_comments' => true, 'allow_save' => true,
            ],

            // -------- Aarav --------
            [
                'author' => 'aarav_k',
                'title' => 'One-Pot Saffron Khichdi',
                'cuisine' => 'Indian', 'category' => 'Dinner', 'difficulty' => 'Easy',
                'description' => 'Comfort in a single pot — moong dal, saffron, and the kind of rice your nani would approve of.',
                'servings' => 4, 'cook_time' => '25 mins',
                'ingredients' => [
                    ['qty' => '1',   'unit' => 'cup',   'name' => 'Basmati rice'],
                    ['qty' => '0.5', 'unit' => 'cup',   'name' => 'Yellow moong dal'],
                    ['qty' => '0.25','unit' => 'tsp',   'name' => 'Saffron strands'],
                    ['qty' => '2',   'unit' => 'tbsp',  'name' => 'Ghee'],
                    ['qty' => '1',   'unit' => 'tsp',   'name' => 'Cumin seeds'],
                    ['qty' => '1',   'unit' => 'piece', 'name' => 'Bay leaf'],
                ],
                'steps' => [
                    'Rinse rice and dal until water runs clear; soak 10 minutes.',
                    'Bloom saffron in 2 tbsp warm milk.',
                    'In a pressure cooker, heat ghee. Splutter cumin and bay leaf.',
                    'Add drained rice + dal, 4 cups water, salt and saffron. Pressure cook for 3 whistles.',
                    'Release pressure, fluff gently, top with extra ghee and serve with yogurt.',
                ],
                'tags' => ['quick', 'one-pot', 'comfort'],
                'dietary' => ['Vegetarian', 'Gluten-free'],
                'allergens' => ['Dairy'],
                'video_urls' => [],
                'allow_comments' => true, 'allow_save' => true,
            ],
            [
                'author' => 'aarav_k',
                'title' => 'Spicy Arrabbiata Pasta',
                'cuisine' => 'Italian', 'category' => 'Dinner', 'difficulty' => 'Easy',
                'description' => 'A fiery weeknight pasta with garlic, chili and a punchy tomato sauce. Done in 25 minutes.',
                'servings' => 2, 'cook_time' => '20 mins',
                'ingredients' => [
                    ['qty' => '250', 'unit' => 'gm',    'name' => 'Penne pasta'],
                    ['qty' => '4',   'unit' => 'clove', 'name' => 'Garlic, sliced'],
                    ['qty' => '1',   'unit' => 'tsp',   'name' => 'Red chili flakes'],
                    ['qty' => '400', 'unit' => 'gm',    'name' => 'Crushed tomatoes'],
                    ['qty' => '3',   'unit' => 'tbsp',  'name' => 'Olive oil'],
                    ['qty' => '1',   'unit' => 'pinch', 'name' => 'Salt'],
                ],
                'steps' => [
                    'Boil pasta in salted water until al dente; reserve 1/2 cup pasta water.',
                    'Heat olive oil, fry garlic with chili flakes for 30 seconds — do not brown.',
                    'Add crushed tomatoes and salt; simmer 8 minutes.',
                    'Toss the pasta in the sauce with a splash of pasta water.',
                    'Finish with fresh basil and a drizzle of olive oil.',
                ],
                'tags' => ['weeknight', 'spicy', 'italian'],
                'dietary' => ['Vegetarian'],
                'allergens' => ['Gluten'],
                'video_urls' => [],
                'allow_comments' => true, 'allow_save' => true,
            ],

            // -------- Priya --------
            [
                'author' => 'priya_s',
                'title' => 'Coconut Curry Lentil Soup',
                'cuisine' => 'Indian', 'category' => 'Lunch', 'difficulty' => 'Easy',
                'description' => 'Creamy, golden, and ready in 40 minutes. My favorite thing to cook on a rainy evening.',
                'servings' => 4, 'cook_time' => '30 mins',
                'ingredients' => [
                    ['qty' => '1',   'unit' => 'cup',   'name' => 'Red lentils, rinsed'],
                    ['qty' => '400', 'unit' => 'ml',    'name' => 'Coconut milk'],
                    ['qty' => '1',   'unit' => 'piece', 'name' => 'Onion, chopped'],
                    ['qty' => '1',   'unit' => 'tbsp',  'name' => 'Curry powder'],
                    ['qty' => '2',   'unit' => 'clove', 'name' => 'Garlic, minced'],
                    ['qty' => '1',   'unit' => 'piece', 'name' => 'Thumb of ginger'],
                ],
                'steps' => [
                    'Sauté onion, garlic and ginger until fragrant.',
                    'Stir in curry powder; toast 30 seconds.',
                    'Add lentils, coconut milk and 2 cups water. Bring to a boil.',
                    'Simmer 25 minutes until lentils are creamy.',
                    'Finish with lime juice and torn coriander.',
                ],
                'tags' => ['cozy', 'soup', 'vegan-option'],
                'dietary' => ['Vegan', 'Gluten-free'],
                'allergens' => [],
                'video_urls' => [],
                'allow_comments' => true, 'allow_save' => true,
            ],
            [
                'author' => 'priya_s',
                'title' => 'Molten Chocolate Lava Cake',
                'cuisine' => 'French', 'category' => 'Dessert', 'difficulty' => 'Medium',
                'description' => 'Crackly top, gooey middle, vanilla ice cream on the side. The whole moment.',
                'servings' => 2, 'cook_time' => '12 mins',
                'ingredients' => [
                    ['qty' => '120', 'unit' => 'gm', 'name' => 'Dark chocolate, 70%'],
                    ['qty' => '100', 'unit' => 'gm', 'name' => 'Butter'],
                    ['qty' => '2',   'unit' => 'piece', 'name' => 'Eggs'],
                    ['qty' => '2',   'unit' => 'piece', 'name' => 'Yolks'],
                    ['qty' => '60',  'unit' => 'gm', 'name' => 'Sugar'],
                    ['qty' => '30',  'unit' => 'gm', 'name' => 'Flour'],
                ],
                'steps' => [
                    'Preheat oven to 220°C. Butter and cocoa-dust two ramekins.',
                    'Melt chocolate and butter together.',
                    'Whisk eggs, yolks and sugar until pale and thick.',
                    'Fold chocolate mixture into the eggs, then sift in the flour.',
                    'Divide between ramekins. Bake 9–10 minutes; the centre should still wobble.',
                    'Turn out onto plates and serve immediately.',
                ],
                'tags' => ['dessert', 'chocolate', 'date-night'],
                'dietary' => ['Vegetarian'],
                'allergens' => ['Dairy', 'Eggs', 'Gluten'],
                'video_urls' => [],
                'allow_comments' => true, 'allow_save' => true,
            ],

            // -------- Ravi --------
            [
                'author' => 'ravi_v',
                'title' => 'Pad Thai with Crispy Tofu',
                'cuisine' => 'Thai', 'category' => 'Dinner', 'difficulty' => 'Medium',
                'description' => 'Tangy, salty, sweet and a little spicy — Bangkok in a bowl.',
                'servings' => 2, 'cook_time' => '15 mins',
                'ingredients' => [
                    ['qty' => '200', 'unit' => 'gm',    'name' => 'Rice noodles, soaked'],
                    ['qty' => '200', 'unit' => 'gm',    'name' => 'Firm tofu, cubed'],
                    ['qty' => '3',   'unit' => 'tbsp',  'name' => 'Tamarind paste'],
                    ['qty' => '2',   'unit' => 'tbsp',  'name' => 'Palm sugar'],
                    ['qty' => '3',   'unit' => 'tbsp',  'name' => 'Soy sauce'],
                    ['qty' => '50',  'unit' => 'gm',    'name' => 'Roasted peanuts'],
                ],
                'steps' => [
                    'Crisp the tofu in a hot pan with a little oil until golden on all sides.',
                    'Whisk tamarind, palm sugar and soy together for the sauce.',
                    'Stir-fry noodles in a wok with the sauce until coated.',
                    'Toss in tofu, bean sprouts and spring onion. Cook 1 minute.',
                    'Plate, top with crushed peanuts, lime and chili flakes.',
                ],
                'tags' => ['street-food', 'thai', 'noodles'],
                'dietary' => ['Vegetarian'],
                'allergens' => ['Soy', 'Peanuts'],
                'video_urls' => [],
                'allow_comments' => true, 'allow_save' => true,
            ],
            [
                'author' => 'ravi_v',
                'title' => 'Wood-Fired Margherita Pizza',
                'cuisine' => 'Italian', 'category' => 'Dinner', 'difficulty' => 'Hard',
                'description' => 'Charred crust, San Marzano sauce, milky mozzarella, hand-torn basil. Nothing else needed.',
                'servings' => 2, 'cook_time' => '8 mins',
                'ingredients' => [
                    ['qty' => '300', 'unit' => 'gm',    'name' => '00 flour'],
                    ['qty' => '200', 'unit' => 'ml',    'name' => 'Water'],
                    ['qty' => '7',   'unit' => 'gm',    'name' => 'Sea salt'],
                    ['qty' => '2',   'unit' => 'gm',    'name' => 'Fresh yeast'],
                    ['qty' => '200', 'unit' => 'gm',    'name' => 'San Marzano tomatoes'],
                    ['qty' => '150', 'unit' => 'gm',    'name' => 'Fior di latte mozzarella'],
                ],
                'steps' => [
                    'Mix flour, water, salt and yeast into a dough; knead for 8 minutes.',
                    'Rest 1 hour at room temp, then split into balls and proof another 4 hours.',
                    'Stretch each ball by hand, top with crushed tomatoes and torn mozzarella.',
                    'Bake on a preheated stone at maximum oven temperature for 6–8 minutes.',
                    'Finish with basil and a tiny pinch of salt.',
                ],
                'tags' => ['weekend-project', 'italian', 'classic'],
                'dietary' => ['Vegetarian'],
                'allergens' => ['Gluten', 'Dairy'],
                'video_urls' => [],
                'allow_comments' => true, 'allow_save' => true,
            ],

            // -------- Anika --------
            [
                'author' => 'anika_t',
                'title' => 'Quick Miso Soup',
                'cuisine' => 'Japanese', 'category' => 'Lunch', 'difficulty' => 'Easy',
                'description' => 'Five minutes, three ingredients, and a thousand grandmothers approving.',
                'servings' => 2, 'cook_time' => '5 mins',
                'ingredients' => [
                    ['qty' => '3',   'unit' => 'cup',  'name' => 'Dashi stock'],
                    ['qty' => '2',   'unit' => 'tbsp', 'name' => 'White miso paste'],
                    ['qty' => '100', 'unit' => 'gm',   'name' => 'Silken tofu, cubed'],
                    ['qty' => '2',   'unit' => 'tbsp', 'name' => 'Wakame seaweed, rehydrated'],
                    ['qty' => '2',   'unit' => 'piece','name' => 'Spring onions, sliced'],
                ],
                'steps' => [
                    'Warm the dashi but do not boil.',
                    'Whisk miso in a ladle of dashi until smooth, then stir back in.',
                    'Add tofu and wakame; warm through for 1 minute.',
                    'Ladle into bowls, scatter spring onion on top.',
                ],
                'tags' => ['quick', 'cozy', 'japanese'],
                'dietary' => ['Vegetarian'],
                'allergens' => ['Soy'],
                'video_urls' => [],
                'allow_comments' => true, 'allow_save' => true,
            ],
            [
                'author' => 'anika_t',
                'title' => 'Garlic Butter Cherry Tomato Pasta',
                'cuisine' => 'Italian', 'category' => 'Dinner', 'difficulty' => 'Easy',
                'description' => 'Burst cherry tomatoes, lots of garlic, browned butter. 15 minutes flat.',
                'servings' => 2, 'cook_time' => '12 mins',
                'ingredients' => [
                    ['qty' => '200', 'unit' => 'gm',    'name' => 'Spaghetti'],
                    ['qty' => '300', 'unit' => 'gm',    'name' => 'Cherry tomatoes'],
                    ['qty' => '5',   'unit' => 'clove', 'name' => 'Garlic, smashed'],
                    ['qty' => '60',  'unit' => 'gm',    'name' => 'Butter'],
                    ['qty' => '0.5', 'unit' => 'cup',   'name' => 'Fresh basil'],
                    ['qty' => '0.5', 'unit' => 'cup',   'name' => 'Parmesan, grated'],
                ],
                'steps' => [
                    'Cook spaghetti in salted water until al dente.',
                    'Brown butter with garlic in a wide pan.',
                    'Add cherry tomatoes; press to burst them. Simmer 4 minutes.',
                    'Toss in the pasta with a splash of cooking water.',
                    'Finish with basil and parmesan.',
                ],
                'tags' => ['weeknight', 'pasta', 'fresh'],
                'dietary' => ['Vegetarian'],
                'allergens' => ['Gluten', 'Dairy'],
                'video_urls' => [],
                'allow_comments' => true, 'allow_save' => true,
            ],

            // -------- Diego — Mexican / Mediterranean --------
            [
                'author' => 'diego_r',
                'title' => 'Sizzling Chicken Fajitas',
                'cuisine' => 'Mexican', 'category' => 'Dinner', 'difficulty' => 'Easy',
                'description' => 'Smoky charred peppers, juicy chicken strips, warm tortillas. The sizzle is non-negotiable.',
                'servings' => 4, 'cook_time' => '20 mins',
                'ingredients' => [
                    ['qty' => '500', 'unit' => 'gm',    'name' => 'Chicken breast, sliced thin'],
                    ['qty' => '2',   'unit' => 'piece', 'name' => 'Bell peppers, sliced'],
                    ['qty' => '1',   'unit' => 'piece', 'name' => 'Red onion, sliced'],
                    ['qty' => '2',   'unit' => 'tbsp',  'name' => 'Lime juice'],
                    ['qty' => '1',   'unit' => 'tbsp',  'name' => 'Smoked paprika'],
                    ['qty' => '1',   'unit' => 'tsp',   'name' => 'Cumin'],
                    ['qty' => '8',   'unit' => 'piece', 'name' => 'Flour tortillas, warmed'],
                ],
                'steps' => [
                    'Marinate chicken in lime, paprika, cumin and salt for 10 minutes.',
                    'Heat a cast-iron skillet until smoking; sear chicken in batches and set aside.',
                    'In the same pan, char peppers and onion over high heat — keep them blistered.',
                    'Toss chicken back in, splash with more lime, and pile onto warm tortillas.',
                    'Top with sour cream, salsa and a generous squeeze of lime.',
                ],
                'tags' => ['weeknight', 'spicy', 'crowd-pleaser'],
                'dietary' => [],
                'allergens' => ['Gluten'],
                'video_urls' => [],
                'allow_comments' => true, 'allow_save' => true,
            ],
            [
                'author' => 'diego_r',
                'title' => 'Smoky Black Bean Tacos',
                'cuisine' => 'Mexican', 'category' => 'Lunch', 'difficulty' => 'Easy',
                'description' => 'Pantry tacos that punch way above their weight. Smoky beans, charred corn, lime crema.',
                'servings' => 3, 'cook_time' => '15 mins',
                'ingredients' => [
                    ['qty' => '400', 'unit' => 'gm',    'name' => 'Cooked black beans, drained'],
                    ['qty' => '1',   'unit' => 'cup',   'name' => 'Sweet corn kernels'],
                    ['qty' => '1',   'unit' => 'tsp',   'name' => 'Chipotle powder'],
                    ['qty' => '8',   'unit' => 'piece', 'name' => 'Corn tortillas'],
                    ['qty' => '1',   'unit' => 'piece', 'name' => 'Avocado, sliced'],
                    ['qty' => '0.5', 'unit' => 'cup',   'name' => 'Coriander, chopped'],
                ],
                'steps' => [
                    'Char corn in a dry skillet until spotted black.',
                    'Add beans, chipotle and a pinch of salt; mash half the beans for body.',
                    'Warm tortillas over an open flame for 5 seconds each side.',
                    'Spoon the bean mix into tortillas, top with avocado, coriander and lime.',
                ],
                'tags' => ['quick', 'pantry', 'vegan'],
                'dietary' => ['Vegan', 'Gluten-free'],
                'allergens' => [],
                'video_urls' => [],
                'allow_comments' => true, 'allow_save' => true,
            ],
            [
                'author' => 'diego_r',
                'title' => 'Lemon-Herb Mediterranean Quinoa Bowl',
                'cuisine' => 'Mediterranean', 'category' => 'Lunch', 'difficulty' => 'Easy',
                'description' => 'Bright, lemony, and lunch-bag friendly. Better the next day cold from the fridge.',
                'servings' => 2, 'cook_time' => '20 mins',
                'ingredients' => [
                    ['qty' => '1',   'unit' => 'cup',   'name' => 'Quinoa, rinsed'],
                    ['qty' => '2',   'unit' => 'cup',   'name' => 'Vegetable stock'],
                    ['qty' => '1',   'unit' => 'cup',   'name' => 'Cherry tomatoes, halved'],
                    ['qty' => '0.5', 'unit' => 'piece', 'name' => 'Cucumber, diced'],
                    ['qty' => '100', 'unit' => 'gm',    'name' => 'Feta cheese, crumbled'],
                    ['qty' => '0.25','unit' => 'cup',   'name' => 'Olives, sliced'],
                    ['qty' => '3',   'unit' => 'tbsp',  'name' => 'Lemon juice'],
                    ['qty' => '3',   'unit' => 'tbsp',  'name' => 'Olive oil'],
                ],
                'steps' => [
                    'Simmer quinoa in stock for 15 minutes until fluffy. Spread on a tray to cool.',
                    'Whisk lemon juice, olive oil and a pinch of salt into a dressing.',
                    'Toss quinoa with tomatoes, cucumber, olives and most of the feta.',
                    'Drizzle with dressing, top with remaining feta and torn mint.',
                ],
                'tags' => ['meal-prep', 'fresh', 'mediterranean'],
                'dietary' => ['Vegetarian', 'Gluten-free'],
                'allergens' => ['Dairy'],
                'video_urls' => [],
                'allow_comments' => true, 'allow_save' => true,
            ],

            // -------- Jin — Chinese / Asian --------
            [
                'author' => 'jin_w',
                'title' => 'Garlic Soy Bok Choy',
                'cuisine' => 'Chinese', 'category' => 'Side', 'difficulty' => 'Easy',
                'description' => 'Crisp-tender baby bok choy in a glossy garlic-soy glaze. Eight minutes start to finish.',
                'servings' => 2, 'cook_time' => '8 mins',
                'ingredients' => [
                    ['qty' => '400', 'unit' => 'gm',    'name' => 'Baby bok choy, halved'],
                    ['qty' => '4',   'unit' => 'clove', 'name' => 'Garlic, minced'],
                    ['qty' => '2',   'unit' => 'tbsp',  'name' => 'Light soy sauce'],
                    ['qty' => '1',   'unit' => 'tbsp',  'name' => 'Oyster sauce'],
                    ['qty' => '1',   'unit' => 'tsp',   'name' => 'Sesame oil'],
                    ['qty' => '2',   'unit' => 'tbsp',  'name' => 'Neutral oil'],
                ],
                'steps' => [
                    'Blanch bok choy in salted boiling water for 60 seconds; drain.',
                    'Heat neutral oil in a wok, sizzle garlic until just golden.',
                    'Add soy and oyster sauce, swirl 10 seconds.',
                    'Toss bok choy in the sauce until glossy, finish with sesame oil.',
                ],
                'tags' => ['quick', 'side', 'asian'],
                'dietary' => ['Vegetarian'],
                'allergens' => ['Soy'],
                'video_urls' => [],
                'allow_comments' => true, 'allow_save' => true,
            ],
            [
                'author' => 'jin_w',
                'title' => 'Kung Pao Cauliflower',
                'cuisine' => 'Chinese', 'category' => 'Dinner', 'difficulty' => 'Medium',
                'description' => 'Crispy cauliflower florets in a sticky-spicy sauce with peanuts and dried chilies. The veg version that wins every dinner.',
                'servings' => 3, 'cook_time' => '25 mins',
                'ingredients' => [
                    ['qty' => '1',   'unit' => 'piece', 'name' => 'Large cauliflower, florets'],
                    ['qty' => '3',   'unit' => 'tbsp',  'name' => 'Cornstarch'],
                    ['qty' => '3',   'unit' => 'tbsp',  'name' => 'Soy sauce'],
                    ['qty' => '2',   'unit' => 'tbsp',  'name' => 'Black vinegar'],
                    ['qty' => '1',   'unit' => 'tbsp',  'name' => 'Sugar'],
                    ['qty' => '6',   'unit' => 'piece', 'name' => 'Dried red chilies'],
                    ['qty' => '50',  'unit' => 'gm',    'name' => 'Roasted peanuts'],
                ],
                'steps' => [
                    'Toss cauliflower in cornstarch and a pinch of salt until lightly coated.',
                    'Shallow fry florets in batches until golden and crisp; drain on paper.',
                    'In the same wok, sizzle dried chilies for 10 seconds.',
                    'Add soy, vinegar, sugar and a splash of water; bubble until syrupy.',
                    'Toss cauliflower and peanuts in the sauce until each piece is glazed.',
                ],
                'tags' => ['spicy', 'crispy', 'crowd-pleaser'],
                'dietary' => ['Vegetarian'],
                'allergens' => ['Soy', 'Peanuts'],
                'video_urls' => [],
                'allow_comments' => true, 'allow_save' => true,
            ],
            [
                'author' => 'jin_w',
                'title' => 'Diner-Style Smashburger',
                'cuisine' => 'American', 'category' => 'Dinner', 'difficulty' => 'Easy',
                'description' => 'Lacy-edged smashed patties, melty American cheese, caramelized onions. The whole greasy spoon, at home.',
                'servings' => 2, 'cook_time' => '12 mins',
                'ingredients' => [
                    ['qty' => '300', 'unit' => 'gm',    'name' => 'Ground beef chuck (20% fat)'],
                    ['qty' => '2',   'unit' => 'slice', 'name' => 'American cheese'],
                    ['qty' => '2',   'unit' => 'piece', 'name' => 'Soft potato buns'],
                    ['qty' => '1',   'unit' => 'piece', 'name' => 'Onion, thinly sliced'],
                    ['qty' => '2',   'unit' => 'tbsp',  'name' => 'Mayo'],
                    ['qty' => '1',   'unit' => 'tbsp',  'name' => 'Yellow mustard'],
                ],
                'steps' => [
                    'Slow-cook onions in a touch of butter until deeply caramelized.',
                    'Form beef into loose balls — do NOT pre-season.',
                    'Heat a cast-iron skillet until smoking. Place balls on it and smash flat with a spatula.',
                    'Season the top, flip after 2 minutes, lay cheese on top.',
                    'Toast buns in the rendered fat. Build: bun, mayo+mustard, patty, onions, top bun.',
                ],
                'tags' => ['weekend', 'classic', 'comfort'],
                'dietary' => [],
                'allergens' => ['Gluten', 'Dairy', 'Eggs'],
                'video_urls' => [],
                'allow_comments' => true, 'allow_save' => true,
            ],
        ];

        foreach ($recipes as $r) {
            $user = $users[$r['author']];
            unset($r['author']);
            $r['user_id']         = (string) $user->getKey();
            $r['author_username'] = $user->username;
            $r['cover_index']     = 0;
            $r['photo_count']     = 0;
            $r['video_count']     = 0;
            Recipe::create($r);
        }

        $this->command->info('Seeded ' . count($users) . ' users and ' . count($recipes) . ' recipes.');
    }
}
