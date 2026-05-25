<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    public function run(): void
    {
        // No demo data seeded by default — the platform brief is to run
        // on real content only. Uncomment the line below if you ever
        // need to bring the 16 demo recipes back for local dev.
        // $this->call([RecipeSeeder::class]);
    }
}
