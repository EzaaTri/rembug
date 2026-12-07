<?php

namespace App\Notifications\Channels;

use Illuminate\Broadcasting\BroadcastException;
use Illuminate\Notifications\Channels\BroadcastChannel;
use Illuminate\Notifications\Notification;
use Illuminate\Support\Facades\Log;

// Channel broadcast yang aman: tetap menyimpan notifikasi DB meski server Reverb mati
class SafeBroadcastChannel extends BroadcastChannel
{
    public function send($notifiable, Notification $notification)
    {
        try {
            return parent::send($notifiable, $notification);
        } catch (BroadcastException $e) {
            Log::warning('Broadcast notifikasi gagal (pastikan server Reverb berjalan dengan `php artisan reverb:start`): '.$e->getMessage());

            return null;
        }
    }
}
