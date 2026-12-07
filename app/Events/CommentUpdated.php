<?php

namespace App\Events;

use App\Models\Comment;
use Illuminate\Broadcasting\Channel;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class CommentUpdated implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public string $threadId;

    public string $commentId;

    public string $body;

    public function __construct(Comment $comment)
    {
        $this->threadId = (string) $comment->thread_id;
        $this->commentId = (string) $comment->id;
        $this->body = (string) $comment->body;
    }

    public function broadcastOn(): array
    {
        return [
            new Channel("thread.{$this->threadId}"),
        ];
    }

    public function broadcastAs(): string
    {
        return 'comment.updated';
    }

    public function broadcastWith(): array
    {
        return [
            'comment_id' => $this->commentId,
            'body' => $this->body,
        ];
    }
}
