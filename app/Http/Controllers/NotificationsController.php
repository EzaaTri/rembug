<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class NotificationsController extends Controller
{
    // Daftar notifikasi dengan filter semua / belum dibaca
    public function index(Request $request)
    {
        $filter = $request->query('filter') === 'unread' ? 'unread' : 'all';

        $query = $filter === 'unread'
            ? Auth::user()->unreadNotifications()
            : Auth::user()->notifications();

        $notifications = $query->paginate(15)->withQueryString();

        return inertia('notifications/index', [
            'notifications' => $notifications,
            'filter' => $filter,
            'unreadCount' => Auth::user()->unreadNotifications()->count(),
        ]);
    }

    // Ambil maksimal 10 notifikasi belum dibaca untuk dropdown lonceng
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
                'read' => false,
            ]);

        return response()->json($notifications);
    }

    // Tandai satu notifikasi sebagai sudah dibaca
    public function markAsRead(Request $request, string $id)
    {
        Auth::user()->notifications()->where('id', $id)->update(['read_at' => now()]);

        if ($request->expectsJson()) {
            return response()->json(['success' => true]);
        }

        return back();
    }

    // Tandai semua notifikasi sebagai sudah dibaca
    public function markAllAsRead(Request $request)
    {
        Auth::user()->unreadNotifications->markAsRead();

        if ($request->expectsJson()) {
            return response()->json(['success' => true]);
        }

        return back();
    }

    // Hapus satu notifikasi milik pengguna
    public function destroy(Request $request, string $id)
    {
        Auth::user()->notifications()->where('id', $id)->delete();

        if ($request->expectsJson()) {
            return response()->json(['success' => true]);
        }

        return back();
    }
}
