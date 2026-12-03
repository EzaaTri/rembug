<?php

namespace App\Http\Controllers;

use App\Models\Comment;
use Illuminate\Http\Request;

class CommentReportController extends Controller
{
    public function store(Request $request, Comment $comment): \Illuminate\Http\JsonResponse
    {
        $validated = $request->validate([
            'reason' => ['nullable', 'string', 'max:500'],
        ]);

        if ($comment->user_id === $request->user()->id) {
            return response()->json(['message' => 'Anda tidak dapat melaporkan komentar sendiri.'], 422);
        }

        $comment->reports()->firstOrCreate(
            ['user_id' => $request->user()->id],
            ['reason' => $validated['reason'] ?? null],
        );

        return response()->json(['reported' => true]);
    }
}
