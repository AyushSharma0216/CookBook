<?php

namespace App\Models;

use MongoDB\Laravel\Eloquent\Model;

/**
 * A user-curated cookbook shelf — a named group of saved recipes that
 * can be public (browseable on /collections) or private (visible only
 * to its creator).
 *
 * Why we don't cast the array fields:
 * The Eloquent 'array' cast JSON-encodes its value on save, which
 * stores a native MongoDB array as an opaque string instead and breaks
 * the $in / $size / $push operators we use everywhere else. Leaving
 * recipe_ids / followers uncast keeps them as real BSON arrays.
 */
class Collection extends Model
{
    protected $connection = 'mongodb';

    protected $collection = 'collections';

    protected $fillable = [
        'user_id',
        'creator_username',
        'creator_avatar_url',

        // identity
        'title',
        'description',
        'visibility',      // 'public' | 'private'

        // visuals
        'cover_image',     // optional base64 data URL OR https URL OR null

        // contents
        'recipe_ids',      // [string]  — Mongo ObjectId strings
        'followers',       // [string]  — user_ids who follow this collection
    ];

    protected function casts(): array
    {
        return [
            'visibility' => 'string',
        ];
    }

    public function owner()
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
