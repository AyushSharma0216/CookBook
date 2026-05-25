<?php

namespace App\Models;

use MongoDB\Laravel\Eloquent\Model;

/**
 * Admin-authored "Kitchen tip of the day" — a one-liner that surfaces
 * on the user-facing home feed.
 *
 *   body         — the tip itself (max ~280 chars enforced at controller)
 *   attribution  — optional creator name ("— chef Anjali")
 *   active       — only one row should be active at a time; the public
 *                  /api/tips/today endpoint returns the active row.
 *   created_by   — admin user id who wrote it
 *
 * Stored in the `kitchen_tips` MongoDB collection. We don't introduce
 * scheduling yet — admin flips `active` manually when they want to
 * rotate the featured tip.
 */
class KitchenTip extends Model
{
    protected $connection = 'mongodb';

    protected $collection = 'kitchen_tips';

    protected $fillable = [
        'body',
        'attribution',
        'active',
        'created_by',
        'created_by_username',
    ];

    protected function casts(): array
    {
        return [
            'active' => 'boolean',
        ];
    }
}
