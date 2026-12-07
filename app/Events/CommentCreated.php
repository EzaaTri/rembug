<?php

namespace App\Events;

use App\Models\Comment;
use Illuminate\Broadcasting\Channel;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class CommentCreated implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public string $threadId;

    public array $commentData;

    public int $commentsCount;

    public function __construct(Comment $comment, int $commentsCount)
    {
        $comment->loadMissing('user:id,name,username,avatar');

        $this->threadId = (string) $comment->thread_id;
        $this->commentsCount = $commentsCount;
        $this->commentData = [
            'id' => $comment->id,
            'body' => $comment->body,
            'created_at' => $comment->created_at?->toIso8601String(),
            'parent_id' => $comment->parent_id,
            'user' => [
                'id' => $comment->user->id,
                'name' => $comment->user->name,
                'username' => $comment->user->username,
                'avatar' => $comment->user->avatar,
            ],
            'likes_count' => 0,
            'is_liked' => false,
            'replies' => [],
        ];
    }

    // Broadcast ke channel publik utas agar semua pembaca melihat komentar baru
    public function broadcastOn(): array
    {
        return [
            new Channel("thread.{$this->threadId}"),
        ];
    }

    public function broadcastAs(): string
    {
        return 'comment.created';
    }

    public function broadcastWith(): array
    {
        return [
            'comment' => $this->commentData,
            'comments_count' => $this->commentsCount,
        ];
    }
}
