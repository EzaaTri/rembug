<?php

namespace App\Http\Controllers;

use App\Models\Thread;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class ThreadReportController extends Controller
{
    public function store(Request $request, Thread $thread): RedirectResponse|JsonResponse
    {
        $validated = $request->validate([
            'reason' => ['nullable', 'string', 'max:500'],
        ]);

        $wantsPlainJson = $request->expectsJson() && ! $request->header('X-Inertia');

        if ($thread->user_id === $request->user()->id) {
            $message = 'Anda tidak dapat melaporkan utas sendiri.';

            if ($wantsPlainJson) {
                return response()->json(['message' => $message], 422);
            }

            return back()->withErrors(['reason' => $message]);
        }

        $thread->reports()->firstOrCreate(
            ['user_id' => $request->user()->id],
            ['reason' => $validated['reason'] ?? null],
        );

        if ($wantsPlainJson) {
            return response()->json(['reported' => true]);
        }

        return back()->with('status', 'Utas telah dilaporkan.');
    }
}
