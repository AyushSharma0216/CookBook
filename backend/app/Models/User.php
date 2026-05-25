<?php

namespace App\Models;

use MongoDB\Laravel\Auth\User as Authenticatable;

class User extends Authenticatable
{
    protected $connection = 'mongodb';

    protected $collection = 'users';

    protected $fillable = [
        'username',
        'email',
        'password',
        'google_id',
        'saved_recipe_ids',
        'liked_recipe_ids',

        // social
        'following_user_ids',
        'followers_count',
        'following_count',

        // editable profile fields
        'bio',
        'location',
        'quote',
        'about',
        'favorite_tools',
        'obsessed_with',
        'avatar_url',
        'is_admin',

        // Pantry — array of normalized (lowercased) ingredient names
        // the user currently has at home. Powers the "Cook from your
        // pantry" rail and the missing-ingredients badge on recipes.
        'pantry_ingredients',

        // Moderation surface (admin-only writes — see AdminController)
        'is_banned',
        'banned_at',
        'ban_reason',
        'shadow_banned',     // visible to self but hidden from others
        'mod_notes',         // [string] free-form notes from admin
        'flagged',           // suspicious-account flag
        'verified_badge',    // green-tick style
        'warning_count',
        'last_seen_at',
    ];

    protected $hidden = [
        'password',
    ];

    protected function casts(): array
    {
        return [
            'password'         => 'hashed',
            'followers_count'  => 'integer',
            'following_count'  => 'integer',
            'is_admin'         => 'boolean',
            'is_banned'        => 'boolean',
            'shadow_banned'    => 'boolean',
            'flagged'          => 'boolean',
            'verified_badge'   => 'boolean',
            'warning_count'    => 'integer',
        ];
    }
}
