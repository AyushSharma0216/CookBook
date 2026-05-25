<?php

namespace App\Services;

use App\Models\Notification;
use App\Models\User;
use Carbon\Carbon;

class NotificationService
{
    /**
     * Fan out a notification to everyone who follows $actor.
     */
    public function notifyFollowers(User $actor, string $type, string $message, string $link, ?string $targetId = null): void
    {
        $actorId = (string) $actor->getKey();

        $followers = User::where('following_user_ids', $actorId)->get();
        if ($followers->isEmpty()) {
            return;
        }

        $now = Carbon::now();
        $rows = [];

        foreach ($followers as $follower) {
            $rows[] = [
                'user_id'           => (string) $follower->getKey(),
                'actor_id'          => $actorId,
                'actor_username'    => $actor->username,
                'actor_avatar_url'  => $actor->avatar_url,
                'type'              => $type,
                'message'           => $message,
                'link'              => $link,
                'target_id'         => $targetId,
                'read'              => false,
                'created_at'        => $now,
                'updated_at'        => $now,
            ];
        }

        Notification::insert($rows);
    }

    /**
     * Drop a single notification into a specific user's inbox.
     * Admin actions (ban / warn / flag / "send notification") all flow
     * through here.
     */
    public function notifyUser(
        string $userId,
        string $type,
        string $message,
        ?string $link = null,
        ?User $actor = null,
        ?string $targetId = null
    ): void {
        if ($userId === '') return;

        Notification::create([
            'user_id'          => $userId,
            'actor_id'         => $actor ? (string) $actor->getKey() : null,
            'actor_username'   => $actor?->username,
            'actor_avatar_url' => $actor?->avatar_url,
            'type'             => $type,
            'message'          => $message,
            'link'             => $link,
            'target_id'        => $targetId,
            'read'             => false,
        ]);
    }

    /**
     * Fan out one notification to every active (non-admin, non-banned)
     * user on the platform. Used by the admin "broadcast announcement"
     * flow. Insert is batched so a multi-thousand-user broadcast is one
     * round-trip, not N.
     */
    public function broadcast(
        string $type,
        string $message,
        ?string $link = null,
        ?User $actor = null,
        ?string $targetId = null
    ): int {
        $recipients = User::where('is_admin', '!=', true)
            ->where('is_banned', '!=', true)
            ->get(['_id']);

        if ($recipients->isEmpty()) return 0;

        $now  = Carbon::now();
        $rows = [];
        foreach ($recipients as $u) {
            $rows[] = [
                'user_id'          => (string) $u->getKey(),
                'actor_id'         => $actor ? (string) $actor->getKey() : null,
                'actor_username'   => $actor?->username,
                'actor_avatar_url' => $actor?->avatar_url,
                'type'             => $type,
                'message'          => $message,
                'link'             => $link,
                'target_id'        => $targetId,
                'read'             => false,
                'created_at'       => $now,
                'updated_at'       => $now,
            ];
        }

        Notification::insert($rows);
        return count($rows);
    }

    public function format(Notification $n): array
    {
        return [
            'id'        => (string) $n->getKey(),
            'type'      => $n->type,
            'message'   => $n->message,
            'link'      => $n->link,
            'read'      => (bool) $n->read,
            'time_ago'  => $n->created_at?->diffForHumans() ?? 'just now',
            'actor'     => [
                'username'   => $n->actor_username,
                'avatar_url' => $n->actor_avatar_url,
            ],
        ];
    }
}
