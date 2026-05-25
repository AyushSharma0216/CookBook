<?php

namespace App\Models;

use MongoDB\Laravel\Eloquent\Model;

class CommunityPost extends Model
{
    protected $connection = 'mongodb';

    protected $collection = 'community_posts';

    protected $fillable = [
        'user_id',
        'author_username',
        'author_avatar_url',
        'kind',
        'post',
    ];

    public function author()
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
