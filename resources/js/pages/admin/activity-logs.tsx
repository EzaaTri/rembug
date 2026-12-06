import { Pagination } from '@/components/threads/Pagination';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useInitials } from '@/hooks/use-initials';
import AdminLayout from '@/layouts/admin-layout';
import { router } from '@inertiajs/react';
import { History, Search } from 'lucide-react';
import { FormEventHandler, useState } from 'react';

type ActivityLogItem = {
    id: string;
    action: string;
    target_type: string | null;
    target_id: string | null;
    description: string;
    created_at: string;
    admin: {
        id: string;
        name: string;
        username: string;
        avatar?: string | null;
        role: string;
    } | null;
};

type ActivityLogsProps = {
    logs: {
        data: ActivityLogItem[];
        current_page: number;
        last_page: number;
        prev_page_url: string | null;
        next_page_url: string | null;
    };
    filters: {
        search: string;
        action: string;
    };
};

const ACTION_FILTERS = [
    { value: '', label: 'Semua' },
    { value: 'report.', label: 'Laporan' },
    { value: 'thread.', label: 'Utas' },
    { value: 'comment.', label: 'Komentar' },
    { value: 'tag.', label: 'Tag' },
    { value: 'user.', label: 'Pengguna' },
];

export default function AdminActivityLogs({ logs, filters }: ActivityLogsProps) {
    const getInitials = useInitials();
    const [search, setSearch] = useState(filters.search);

    const applyFilter = (nextSearch: string, nextAction: string) => {
        const params: Record<string, string> = {};
        if (nextSearch.trim()) params.search = nextSearch.trim();
        if (nextAction) params.action = nextAction;
        router.get(route('admin.activity-logs.index'), params, { preserveState: true, replace: true });
    };

    const handleSearch: FormEventHandler = (e) => {
        e.preventDefault();
        applyFilter(search, filters.action);
    };

    return (
        <AdminLayout title="Log Aktivitas Moderasi">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Log Aktivitas</h1>
                    <p className="text-muted-foreground text-sm">Riwayat aksi moderasi yang dilakukan oleh Admin dan Superadmin.</p>
                </div>

                <form onSubmit={handleSearch} className="flex w-full gap-2 sm:w-80">
                    <div className="relative flex-1">
                        <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                        <Input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari aktivitas atau admin..."
                            className="pl-9"
                        />
                    </div>
                    <Button type="submit" variant="outline">
                        Cari
                    </Button>
                </form>
            </div>

            <div className="flex flex-wrap gap-2">
                {ACTION_FILTERS.map((opt) => (
                    <Button
                        key={opt.label}
                        type="button"
                        size="sm"
                        variant={filters.action === opt.value ? 'default' : 'outline'}
                        onClick={() => applyFilter(search, opt.value)}
                    >
                        {opt.label}
                    </Button>
                ))}
            </div>

            {logs.data.length === 0 ? (
                <div className="border-border bg-card rounded-2xl border p-10 text-center">
                    <History className="text-muted-foreground/40 mx-auto mb-2 size-10" />
                    <p className="text-muted-foreground text-sm">Belum ada riwayat aktivitas moderasi.</p>
                </div>
            ) : (
                <div className="border-border bg-card divide-border divide-y rounded-2xl border">
                    {logs.data.map((log) => (
                        <div key={log.id} className="flex items-start gap-3 p-4">
                            <Avatar className="mt-0.5 size-8 shrink-0">
                                {log.admin?.avatar && <AvatarImage src={log.admin.avatar} alt={log.admin.name} className="object-cover" />}
                                <AvatarFallback className="text-[11px] font-semibold">
                                    {log.admin ? getInitials(log.admin.name) : '?'}
                                </AvatarFallback>
                            </Avatar>
                            <div className="min-w-0 flex-1 space-y-1">
                                <p className="break-words text-sm">{log.description}</p>
                                <div className="text-muted-foreground flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                                    <span className="text-foreground font-medium">@{log.admin?.username ?? 'sistem'}</span>
                                    <span>·</span>
                                    <code className="bg-muted rounded px-1.5 py-0.5 text-[11px]">{log.action}</code>
                                    <span>·</span>
                                    <span>
                                        {new Date(log.created_at).toLocaleDateString('id-ID', {
                                            day: 'numeric',
                                            month: 'short',
                                            year: 'numeric',
                                            hour: '2-digit',
                                            minute: '2-digit',
                                        })}
                                    </span>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            <Pagination
                currentPage={logs.current_page}
                lastPage={logs.last_page}
                prevPageUrl={logs.prev_page_url}
                nextPageUrl={logs.next_page_url}
            />
        </AdminLayout>
    );
}
