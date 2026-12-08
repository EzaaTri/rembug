import { type CSSProperties } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useInitials } from '@/hooks/use-initials';
import { type MentionUser } from '@/hooks/use-user-mention-search';
import { cn } from '@/lib/utils';

type Props = {
    users: MentionUser[];
    loading: boolean;
    selectedIndex: number;
    onSelect: (user: MentionUser) => void;
    onHover?: (index: number) => void;
    className?: string;
    style?: CSSProperties;
};

export function MentionDropdown({
    users,
    loading,
    selectedIndex,
    onSelect,
    onHover,
    className,
    style,
}: Props) {
    const getInitials = useInitials();

    return (
        <div
            role="listbox"
            style={style}
            className={cn(
                'absolute left-0 z-50 mt-1 w-64 max-w-full overflow-hidden rounded-lg border border-border bg-popover text-popover-foreground shadow-lg',
                className,
            )}
        >
            {loading && users.length === 0 ? (
                <div className="px-3 py-2 text-xs text-muted-foreground">Mencari pengguna...</div>
            ) : users.length === 0 ? (
                <div className="px-3 py-2 text-xs text-muted-foreground">Pengguna tidak ditemukan</div>
            ) : (
                <ul className="custom-scrollbar max-h-56 overflow-y-auto py-1">
                    {users.map((user, index) => (
                        <li key={user.id} role="option" aria-selected={index === selectedIndex}>
                            <button
                                type="button"
                                onMouseDown={(e) => {
                                    e.preventDefault();
                                    onSelect(user);
                                }}
                                onMouseEnter={() => onHover?.(index)}
                                className={cn(
                                    'flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm transition-colors',
                                    index === selectedIndex
                                        ? 'bg-accent text-accent-foreground'
                                        : 'hover:bg-accent/60',
                                )}
                            >
                                <Avatar className="size-6 shrink-0">
                                    {user.avatar && <AvatarImage src={user.avatar} alt={user.name} />}
                                    <AvatarFallback className="text-[10px]">
                                        {getInitials(user.name)}
                                    </AvatarFallback>
                                </Avatar>
                                <div className="min-w-0 flex-1 leading-tight">
                                    <div className="truncate font-medium">{user.name}</div>
                                    <div className="truncate text-xs text-muted-foreground">
                                        @{user.username}
                                    </div>
                                </div>
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
