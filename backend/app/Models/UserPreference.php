<?php

namespace App\Models;

use MongoDB\Laravel\Eloquent\Model;

/**
 * Evolving per-user preference profile that powers the For-You feed.
 *
 *   {
 *     user_id: "...",
 *     tags:        { "paneer": 42, "indian": 18, "coffee": 12, ... },
 *     cuisines:    { "Italian": 15, "Indian": 30, ... },
 *     creators:    { "ananya": 12, "ravi": 7, ... },
 *     ingredients: { "tomato": 8, "garlic": 12, ... },
 *     dietary:     { "Vegetarian": 22, "Vegan": 4, ... },
 *     updated_at: ISODate(...)
 *   }
 *
 * Why we keep maps instead of e.g. an array of {tag, weight} rows:
 * MongoDB's `$inc` can target nested dotted paths like `tags.paneer`
 * directly with an upsert, which makes per-signal updates O(1) and
 * atomic. Reading the doc into PHP and computing top-N is also trivial
 * for the For-You aggregation.
 *
 * None of the maps are Eloquent-cast — keeping them uncast lets
 * MongoDB store them as native BSON objects (so we can $inc into them).
 */
class UserPreference extends Model
{
    protected $connection = 'mongodb';

    protected $collection = 'user_preferences';

    protected $fillable = [
        'user_id',
        'tags',
        'cuisines',
        'creators',
        'ingredients',
        'dietary',
    ];

    public $timestamps = true;
}
