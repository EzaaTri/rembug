import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Search } from 'lucide-react';
import { ReactNode } from 'react';

type Props = {
    children: ReactNode;
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    hasActiveFilter?: boolean;
};

export function MobileFilterSheet({ children, open, onOpenChange, hasActiveFilter }: Props) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogTrigger asChild>
                <Button
                    variant="outline"
                    size="icon"
                    aria-label="Cari dan filter utas"
                    className="relative size-9 lg:hidden"
                >
                    <Search className="size-4" />
                    {hasActiveFilter && (
                        <span className="bg-primary absolute -top-1 -right-1 size-2.5 rounded-full" />
                    )}
                </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[85vh] w-[calc(100%-2rem)] overflow-y-auto rounded-2xl p-5">
                <DialogHeader className="text-left">
                    <DialogTitle>Cari & Filter</DialogTitle>
                </DialogHeader>
                <div className="mt-2">{children}</div>
            </DialogContent>
        </Dialog>
    );
}
