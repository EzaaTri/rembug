import { useEffect, useRef } from 'react';
import echo from '@/echo';

export type BroadcastNotificationPayload = {
    id: string;
    type?: string;
    message?: string;
    thread_slug?: string | null;
    thread_title?: string;
    created_at?: string;
    [key: string]: unknown;
};

type Listener = (notification: BroadcastNotificationPayload) => void;

// Berbagi satu koneksi channel privat per user agar tidak terjadi duplikasi subscribe
const channelListeners = new Map<string, Set<Listener>>();

function subscribe(userId: string, listener: Listener): () => void {
    const channelName = `App.Models.User.${userId}`;
    let listeners = channelListeners.get(channelName);

    if (!listeners) {
        listeners = new Set<Listener>();
        channelListeners.set(channelName, listeners);

        echo.private(channelName).notification((payload: BroadcastNotificationPayload) => {
            const currentListeners = channelListeners.get(channelName);
            currentListeners?.forEach((cb) => cb(payload));
        });
    }

    listeners.add(listener);

    return () => {
        const currentListeners = channelListeners.get(channelName);
        if (!currentListeners) return;

        currentListeners.delete(listener);
        if (currentListeners.size === 0) {
            channelListeners.delete(channelName);
            echo.leave(channelName);
        }
    };
}

export function useRealtimeNotifications(
    userId: string | number | undefined | null,
    onNotification: Listener,
) {
    const callbackRef = useRef<Listener>(onNotification);
    callbackRef.current = onNotification;

    useEffect(() => {
        if (!userId) return;

        return subscribe(String(userId), (payload) => {
            callbackRef.current(payload);
        });
    }, [userId]);
}
