<?php

namespace App\Http\Controllers;

use App\Models\Notification;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class NotificationsController extends Controller
{
    public function index()
    {
        $notifications = Auth::user()->notifications()->paginate(15);

        return inertia('notifications/index', [
            'notifications' => $notifications,
        ]);
    }

    public function unread(Request $request)
    {
        $notifications = Auth::user()->unreadNotifications()
            ->latest()
            ->limit(10)
            ->get()
            ->map(fn ($n) => [
                'id' => $n->id,
                'message' => $n->data['message'] ?? '',
                'thread_slug' => $n->data['thread_slug'] ?? null,
                'thread_title' => $n->data['thread_title'] ?? '',
                'created_at' => $n->created_at,
            ]);

        return response()->json($notifications);
    }

    public function markAsRead(Request $request, string $id)
    {
        Auth::user()->notifications()->where('id', $id)->update(['read_at' => now()]);

        if ($request->expectsJson()) {
            return response()->json(['success' => true]);
        }

        return back();
    }

    public function markAllAsRead(Request $request)
    {
        Auth::user()->unreadNotifications->markAsRead();

        if ($request->expectsJson()) {
            return response()->json(['success' => true]);
        }

        return back();
    }
}