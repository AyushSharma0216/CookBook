<?php

namespace App\Models;

use MongoDB\Laravel\Eloquent\Model;

class Recipe extends Model
{
    protected $connection = 'mongodb';

    protected $collection = 'recipes';

    protected $fillable = [
        'user_id',
        'author_username',
        'author_avatar_url',

        // basics
        'title',
        'cuisine',
        'category',
        'description',
        'servings',
        'cook_time',

        // ingredients & steps
        'ingredients',
        'steps',

        // media
        'photos',         // [base64 data-url string] — user-uploaded photos
        'videos',         // [base64 data-url string] — user-uploaded video clips
        'video_urls',     // [string] — external (YouTube etc.) URLs
        'cover_index',    // which index in photos[] is the thumbnail
        'photo_count',
        'video_count',

        // details
        'tags',
        'dietary',
        'difficulty',
        'allergens',

        // sharing
        'allow_comments',
        'allow_save',

        // engagement
        'likes_count',
        'ratings',
        'comments',

        // moderation
        'report_count',
        'moderation_status',

        // admin-controlled surfacing
        'featured',          // boolean — appears in editorial rail
        'featured_at',       // timestamp
        'pinned',            // boolean — pinned to top of trending
        'admin_note',
    ];

    /**
     * Note: array fields (ingredients, steps, tags, etc.) are deliberately
     * NOT cast as 'array'. The Eloquent 'array' cast JSON-encodes the value
     * on save, which would store native MongoDB arrays as opaque strings.
     * Leaving them uncast lets MongoDB store and query them natively.
     */
    protected function casts(): array
    {
        return [
            'allow_comments' => 'boolean',
            'allow_save'     => 'boolean',
            'servings'       => 'integer',
            'cover_index'    => 'integer',
            'photo_count'    => 'integer',
            'video_count'    => 'integer',
            'likes_count'    => 'integer',
            'report_count'   => 'integer',
            'featured'       => 'boolean',
            'pinned'         => 'boolean',
        ];
    }

    public function author()
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
