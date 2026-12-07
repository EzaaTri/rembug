<?php

namespace App\Events;

use Illuminate\Broadcasting\Channel;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class CommentDeleted implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public string $threadId;

    public string $commentId;

    public int $commentsCount;

    public function __construct(string $threadId, string $commentId, int $commentsCount)
    {
        $this->threadId = $threadId;
        $this->commentId = $commentId;
        $this->commentsCount = $commentsCount;
    }

    public function broadcastOn(): array
    {
        return [
            new Channel("thread.{$this->threadId}"),
        ];
    }

    public function broadcastAs(): string
    {
        return 'comment.deleted';
    }

    public function broadcastWith(): array
    {
        return [
            'comment_id' => $this->commentId,
            'comments_count' => $this->commentsCount,
        ];
    }
}
