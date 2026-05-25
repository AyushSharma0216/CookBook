<?php

namespace App\Models;

use MongoDB\Laravel\Eloquent\Model;

/**
 * A short-lived "cooking moment" — photo, text card, recipe share, or
 * live cooking session. Documents auto-expire 24h after creation via
 * the TTL index seeded in StoryIndexesSeeder.
 *
 * Why we don't cast `viewers` or `recipe_snapshot` as 'array':
 * The Eloquent 'array' cast JSON-encodes the value on save, which would
 * store native MongoDB arrays/objects as opaque strings and break
 * $in / $size / $push queries. We let MongoDB store them as native BSON.
 */
class Story extends Model
{
    protected $connection = 'mongodb';

    protected $collection = 'stories';

    protected $fillable = [
        'user_id',
        'author_username',
        'author_avatar_url',

        // 'photo' | 'text' | 'recipe'
        'media_type',

        // Photo: base64 data URL
        'media_url',

        // Optional caption overlaid on photo / appended to text
        'caption',

        // Editor styling for the caption:
        //   { font, x, y, rotation }
        //   - font:      'serif' | 'hand' | 'bold' | 'mono' | 'italic' | 'tag'
        //   - x, y:      0..1 fractions of the story frame (drag position)
        //   - rotation:  -360..360 degrees
        'caption_style',

        // Text-mode body + colour theme
        'text_body',
        'bg_gradient',   // 'sunset' | 'forest' | 'butter' | 'rose' | 'noir'

        // Recipe-mode reference + cached snapshot so the viewer doesn't
        // have to round-trip to /api/recipes/{id} on every open
        'recipe_id',
        'recipe_snapshot',  // { title, cuisine, cook_time, difficulty, cover_url, author }

        // Engagement
        'viewers',          // [user_id]
        'reactions',        // [{ user_id, emoji, when }]

        // Live cooking mode
        'is_live',

        // Auto-expiry (24h after creation). MongoDB TTL deletes the doc
        // once the wall clock passes this timestamp.
        'expires_at',
    ];

    protected function casts(): array
    {
        return [
            'is_live' => 'boolean',
            // Do NOT cast expires_at — must stay as BSON UTCDateTime for the
            // TTL index. Casting to datetime caused stories to vanish instantly.
        ];
    }

    public function author()
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
