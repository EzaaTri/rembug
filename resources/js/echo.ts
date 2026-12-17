import Echo from 'laravel-echo';
import Pusher from 'pusher-js';

declare global {
    interface Window {
        Pusher: typeof Pusher;
        Echo: Echo<'reverb'> | Echo<'pusher'>;
    }
}

window.Pusher = Pusher;

function getCookie(name: string): string | null {
    const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
    return match ? decodeURIComponent(match[1]) : null;
}

function getAuthHeaders(): Record<string, string> {
    const headers: Record<string, string> = {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
    };

    const xsrfToken = getCookie('XSRF-TOKEN');
    if (xsrfToken) {
        headers['X-XSRF-TOKEN'] = xsrfToken;
    }

    const metaToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content');
    if (metaToken) {
        headers['X-CSRF-TOKEN'] = metaToken;
    }

    return headers;
}

const authorizer = (channel: { name: string }) => ({
    authorize: (socketId: string, callback: (error: Error | null, data: any) => void) => {
        fetch('/broadcasting/auth', {
            method: 'POST',
            credentials: 'same-origin',
            headers: getAuthHeaders(),
            body: JSON.stringify({
                socket_id: socketId,
                channel_name: channel.name,
            }),
        })
            .then(async (response) => {
                if (!response.ok) {
                    throw new Error(`Broadcast auth failed (${response.status})`);
                }
                const data = await response.json();
                callback(null, data);
            })
            .catch((error) => {
                callback(error instanceof Error ? error : new Error(String(error)), null);
            });
    },
});

const driver = (import.meta.env.VITE_BROADCAST_DRIVER ?? 'reverb').toLowerCase();

// Gunakan hostname browser saat development lokal agar WebSocket jalan di laptop & HP (LAN)
const envReverbHost = import.meta.env.VITE_REVERB_HOST;
const reverbHost =
    envReverbHost && !['localhost', '127.0.0.1'].includes(envReverbHost)
        ? envReverbHost
        : window.location.hostname;

const echo =
    driver === 'pusher'
        ? new Echo({
              broadcaster: 'pusher',
              key: import.meta.env.VITE_PUSHER_APP_KEY,
              cluster: import.meta.env.VITE_PUSHER_CLUSTER ?? 'ap1',
              forceTLS: true,
              authorizer,
          })
        : new Echo({
              broadcaster: 'reverb',
              key: import.meta.env.VITE_REVERB_APP_KEY,
              wsHost: reverbHost,
              wsPort: Number(import.meta.env.VITE_REVERB_PORT ?? 80),
              wssPort: Number(import.meta.env.VITE_REVERB_PORT ?? 443),
              forceTLS: (import.meta.env.VITE_REVERB_SCHEME ?? 'https') === 'https',
              enabledTransports: ['ws', 'wss'],
              authorizer,
          });

window.Echo = echo;

export default echo;
