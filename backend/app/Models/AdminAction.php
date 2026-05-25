<?php

namespace App\Models;

use MongoDB\Laravel\Eloquent\Model;

/**
 * Audit log entry — every meaningful admin action gets a row.
 *
 * Stored under the `admin_actions` collection in MongoDB. We keep the
 * shape simple so we can render it as a timeline without joins: the
 * admin's username + email are denormalized in alongside `action`,
 * `target_type`, `target_id`, and a free-form `meta` blob for context
 * (e.g. ban reason, deleted recipe title).
 */
class AdminAction extends Model
{
    protected $connection = 'mongodb';

    protected $collection = 'admin_actions';

    protected $fillable = [
        'admin_id',        // string — User id
        'admin_email',     // denormalized for quick filter / display
        'admin_username',
        'action',          // 'recipe.delete' | 'recipe.feature' | 'user.ban' | ...
        'target_type',     // 'recipe' | 'user' | 'report' | 'announcement'
        'target_id',
        'meta',            // arbitrary array (reason, before/after snippets, etc.)
    ];
}
