import { useEffect, useState } from 'react';

export type MentionUser = {
    id: string;
    name: string;
    username: string;
    avatar: string | null;
};

export function useUserMentionSearch(query: string | null) {
    const [users, setUsers] = useState<MentionUser[]>([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (query === null) {
            setUsers([]);
            setLoading(false);
            return;
        }

        const controller = new AbortController();
        const timer = setTimeout(async () => {
            setLoading(true);
            try {
                const res = await fetch(`/api/users/search?q=${encodeURIComponent(query)}`, {
                    headers: {
                        Accept: 'application/json',
                        'X-Requested-With': 'XMLHttpRequest',
                    },
                    signal: controller.signal,
                });
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                const json = await res.json();
                setUsers(Array.isArray(json.data) ? json.data : []);
            } catch (err) {
                if ((err as Error).name !== 'AbortError') {
                    setUsers([]);
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }, 120);

        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [query]);

    return { users, loading };
}
