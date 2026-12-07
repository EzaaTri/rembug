<?php

namespace App\Events;

use Illuminate\Broadcasting\Channel;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class CommentLikeUpdated implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public string $threadId;

    public string $commentId;

    public int $likesCount;

    public function __construct(string $threadId, string $commentId, int $likesCount)
    {
        $this->threadId = $threadId;
        $this->commentId = $commentId;
        $this->likesCount = $likesCount;
    }

    public function broadcastOn(): array
    {
        return [
            new Channel("thread.{$this->threadId}"),
        ];
    }

    public function broadcastAs(): string
    {
        return 'comment.like.updated';
    }

    public function broadcastWith(): array
    {
        return [
            'comment_id' => $this->commentId,
            'likes_count' => $this->likesCount,
        ];
    }
}
