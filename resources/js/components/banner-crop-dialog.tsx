import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { PointerEvent, useCallback, useEffect, useRef, useState } from 'react';

type BannerCropDialogProps = {
    open: boolean;
    imageSrc: string | null;
    onCancel: () => void;
    onCropComplete: (file: File) => void;
};

const OUTPUT_WIDTH = 1500;
const OUTPUT_HEIGHT = 500;
const MIN_ZOOM = 1;
const MAX_ZOOM = 3;

export function BannerCropDialog({ open, imageSrc, onCancel, onCropComplete }: BannerCropDialogProps) {
    const [containerEl, setContainerEl] = useState<HTMLDivElement | null>(null);
    const imgRef = useRef<HTMLImageElement | null>(null);
    const dragRef = useRef<{ startX: number; startY: number; originX: number; originY: number } | null>(null);

    const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });
    const [naturalSize, setNaturalSize] = useState({ width: 0, height: 0 });
    const [zoom, setZoom] = useState(1);
    const [offset, setOffset] = useState({ x: 0, y: 0 });
    const [isDragging, setIsDragging] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);

    useEffect(() => {
        if (!open) {
            setZoom(1);
            setOffset({ x: 0, y: 0 });
            setNaturalSize({ width: 0, height: 0 });
            setContainerSize({ width: 0, height: 0 });
            dragRef.current = null;
            setIsDragging(false);
        }
    }, [open]);

    useEffect(() => {
        if (!open || !containerEl) return;

        const updateSize = () => {
            const rect = containerEl.getBoundingClientRect();
            if (rect.width > 0 && rect.height > 0) {
                setContainerSize({ width: rect.width, height: rect.height });
            }
        };

        updateSize();
        const observer = new ResizeObserver(updateSize);
        observer.observe(containerEl);

        return () => observer.disconnect();
    }, [open, containerEl]);

    const baseScale =
        containerSize.width > 0 && containerSize.height > 0 && naturalSize.width > 0 && naturalSize.height > 0
            ? Math.max(containerSize.width / naturalSize.width, containerSize.height / naturalSize.height)
            : 1;

    const clampOffset = useCallback(
        (nextX: number, nextY: number, targetZoom: number) => {
            if (!containerSize.width || !containerSize.height || !naturalSize.width || !naturalSize.height) {
                return { x: 0, y: 0 };
            }
            const scale = baseScale * targetZoom;
            const maxX = Math.max(0, (naturalSize.width * scale - containerSize.width) / 2);
            const maxY = Math.max(0, (naturalSize.height * scale - containerSize.height) / 2);
            return {
                x: Math.min(maxX, Math.max(-maxX, nextX)),
                y: Math.min(maxY, Math.max(-maxY, nextY)),
            };
        },
        [baseScale, containerSize.height, containerSize.width, naturalSize.height, naturalSize.width],
    );

    const handleZoomChange = (nextZoom: number) => {
        const clampedZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, nextZoom));
        setZoom(clampedZoom);
        setOffset((prev) => clampOffset(prev.x, prev.y, clampedZoom));
    };

    const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
        if (!naturalSize.width || !containerSize.width) return;
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        setIsDragging(true);
        dragRef.current = {
            startX: e.clientX,
            startY: e.clientY,
            originX: offset.x,
            originY: offset.y,
        };
    };

    const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
        if (!dragRef.current) return;
        e.preventDefault();
        const dx = e.clientX - dragRef.current.startX;
        const dy = e.clientY - dragRef.current.startY;
        setOffset(clampOffset(dragRef.current.originX + dx, dragRef.current.originY + dy, zoom));
    };

    const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
        if (!dragRef.current) return;
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
        }
        dragRef.current = null;
        setIsDragging(false);
    };

    const handleApply = () => {
        const img = imgRef.current;
        if (!img || !containerSize.width || !containerSize.height || !naturalSize.width || !naturalSize.height) {
            return;
        }

        setIsProcessing(true);

        const scale = baseScale * zoom;
        const renderedW = naturalSize.width * scale;
        const renderedH = naturalSize.height * scale;
        const imgLeft = (containerSize.width - renderedW) / 2 + offset.x;
        const imgTop = (containerSize.height - renderedH) / 2 + offset.y;

        const sx = Math.max(0, -imgLeft / scale);
        const sy = Math.max(0, -imgTop / scale);
        const sw = Math.min(naturalSize.width - sx, containerSize.width / scale);
        const sh = Math.min(naturalSize.height - sy, containerSize.height / scale);

        const canvas = document.createElement('canvas');
        canvas.width = OUTPUT_WIDTH;
        canvas.height = OUTPUT_HEIGHT;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
            setIsProcessing(false);
            return;
        }

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, OUTPUT_WIDTH, OUTPUT_HEIGHT);

        canvas.toBlob(
            (blob) => {
                setIsProcessing(false);
                if (!blob) return;
                const croppedFile = new File([blob], 'banner.jpg', { type: 'image/jpeg' });
                onCropComplete(croppedFile);
            },
            'image/jpeg',
            0.92,
        );
    };

    const scale = baseScale * zoom;
    const renderedWidth = naturalSize.width * scale;
    const renderedHeight = naturalSize.height * scale;

    return (
        <Dialog open={open} onOpenChange={(nextOpen) => !nextOpen && !isProcessing && onCancel()}>
            <DialogContent className="sm:max-w-2xl">
                <DialogHeader>
                    <DialogTitle>Sesuaikan Banner</DialogTitle>
                    <DialogDescription>Geser dan perbesar gambar untuk memilih area banner profil Anda.</DialogDescription>
                </DialogHeader>

                <div className="space-y-4">
                    <div
                        ref={setContainerEl}
                        onPointerDown={handlePointerDown}
                        onPointerMove={handlePointerMove}
                        onPointerUp={handlePointerUp}
                        onPointerCancel={handlePointerUp}
                        onWheel={(e) => {
                            e.preventDefault();
                            const delta = e.deltaY < 0 ? 0.1 : -0.1;
                            handleZoomChange(zoom + delta);
                        }}
                        className="bg-muted border-border relative aspect-[3/1] w-full touch-none overflow-hidden rounded-xl border select-none"
                        style={{ cursor: isDragging ? 'grabbing' : 'grab' }}
                    >
                        {imageSrc && (
                            <img
                                ref={imgRef}
                                src={imageSrc}
                                alt="Pratinjau crop banner"
                                draggable={false}
                                onLoad={(e) => {
                                    const target = e.currentTarget;
                                    setNaturalSize({ width: target.naturalWidth, height: target.naturalHeight });
                                    if (containerEl) {
                                        const rect = containerEl.getBoundingClientRect();
                                        if (rect.width > 0 && rect.height > 0) {
                                            setContainerSize({ width: rect.width, height: rect.height });
                                        }
                                    }
                                    setZoom(1);
                                    setOffset({ x: 0, y: 0 });
                                }}
                                style={{
                                    width: renderedWidth > 0 ? renderedWidth : undefined,
                                    height: renderedHeight > 0 ? renderedHeight : undefined,
                                    transform: `translate(-50%, -50%) translate(${offset.x}px, ${offset.y}px)`,
                                }}
                                className="pointer-events-none absolute top-1/2 left-1/2 max-w-none select-none"
                            />
                        )}

                        {/* Subtle rule-of-thirds guide */}
                        <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3 opacity-30">
                            <div className="border-r border-b border-white/60" />
                            <div className="border-r border-b border-white/60" />
                            <div className="border-b border-white/60" />
                            <div className="border-r border-b border-white/60" />
                            <div className="border-r border-b border-white/60" />
                            <div className="border-b border-white/60" />
                            <div className="border-r border-white/60" />
                            <div className="border-r border-white/60" />
                            <div />
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <ZoomOut className="text-muted-foreground size-4 shrink-0" />
                        <input
                            type="range"
                            min={MIN_ZOOM}
                            max={MAX_ZOOM}
                            step={0.01}
                            value={zoom}
                            onChange={(e) => handleZoomChange(parseFloat(e.target.value))}
                            aria-label="Perbesar banner"
                            className="accent-primary h-1.5 w-full cursor-pointer"
                        />
                        <ZoomIn className="text-muted-foreground size-4 shrink-0" />
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => {
                                setZoom(1);
                                setOffset({ x: 0, y: 0 });
                            }}
                            aria-label="Reset posisi"
                            title="Reset posisi"
                        >
                            <RotateCcw className="size-4" />
                        </Button>
                    </div>
                </div>

                <DialogFooter>
                    <Button type="button" variant="outline" onClick={onCancel} disabled={isProcessing}>
                        Batal
                    </Button>
                    <Button type="button" onClick={handleApply} disabled={isProcessing || !naturalSize.width || !containerSize.width}>
                        {isProcessing ? 'Memproses...' : 'Terapkan'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
