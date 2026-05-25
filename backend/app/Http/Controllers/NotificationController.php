<?php

namespace App\Http\Controllers;

use App\Models\Notification;
use App\Services\NotificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class NotificationController extends Controller
{
    public function __construct(protected NotificationService $notifications) {}

    /**
     * GET /api/notifications
     */
    public function index(Request $request): JsonResponse
    {
        $userId = $request->session()->get('user_id');
        if (! $userId) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        $items = Notification::where('user_id', $userId)
            ->orderBy('created_at', 'desc')
            ->limit(50)
            ->get();

        $unread = Notification::where('user_id', $userId)
            ->where('read', false)
            ->count();

        return response()->json([
            'notifications' => $items->map(fn ($n) => $this->notifications->format($n)),
            'unread_count'  => $unread,
        ]);
    }

    /**
     * PATCH /api/notifications/{id}/read
     */
    public function markRead(string $id, Request $request): JsonResponse
    {
        $userId = $request->session()->get('user_id');
        if (! $userId) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        $notification = Notification::find($id);
        if ($notification && (string) $notification->user_id !== (string) $userId) {
            $notification = null;
        }

        if (! $notification) {
            return response()->json(['message' => 'Notification not found.'], 404);
        }

        $notification->read = true;
        $notification->save();

        return response()->json(['message' => 'Marked as read.']);
    }

    /**
     * POST /api/notifications/read-all
     */
    public function markAllRead(Request $request): JsonResponse
    {
        $userId = $request->session()->get('user_id');
        if (! $userId) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        Notification::where('user_id', $userId)
            ->where('read', false)
            ->update(['read' => true]);

        return response()->json(['message' => 'All notifications marked as read.']);
    }
}
