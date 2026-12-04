import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';

type ImageLightboxProps = {
  srcs?: string[];
  currentIndex?: number;
  src: string;
  alt?: string;
  open: boolean;
  onClose: () => void;
  onIndexChange?: (index: number) => void;
};

export function ImageLightbox({ srcs = [], currentIndex = 0, src, alt = '', open, onClose, onIndexChange }: ImageLightboxProps) {
  const images = srcs.length > 0 ? srcs : [src];
  const [activeIdx, setActiveIdx] = useState(currentIndex);

  useEffect(() => {
    setActiveIdx(currentIndex);
  }, [currentIndex]);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight') {
        if (images.length > 1) {
          const next = (activeIdx + 1) % images.length;
          setActiveIdx(next);
          onIndexChange?.(next);
        }
      } else if (e.key === 'ArrowLeft') {
        if (images.length > 1) {
          const prev = (activeIdx - 1 + images.length) % images.length;
          setActiveIdx(prev);
          onIndexChange?.(prev);
        }
      }
    };

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, activeIdx, images.length, onClose, onIndexChange]);

  if (!open || typeof document === 'undefined') {
    return null;
  }

  const handlePrev = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const prev = (activeIdx - 1 + images.length) % images.length;
    setActiveIdx(prev);
    onIndexChange?.(prev);
  };

  const handleNext = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const next = (activeIdx + 1) % images.length;
    setActiveIdx(next);
    onIndexChange?.(next);
  };

  const currentSrc = images[activeIdx] || src;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Pratinjau gambar"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-xs"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }}
    >
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onClose();
        }}
        aria-label="Tutup gambar"
        className="fixed top-4 right-4 z-10 grid size-10 place-items-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
      >
        <X className="size-5" />
      </button>

      {images.length > 1 && (
        <>
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Gambar sebelumnya"
            className="fixed left-4 top-1/2 -translate-y-1/2 z-10 grid size-12 place-items-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
          >
            <ChevronLeft className="size-6" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            aria-label="Gambar berikutnya"
            className="fixed right-4 top-1/2 -translate-y-1/2 z-10 grid size-12 place-items-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
          >
            <ChevronRight className="size-6" />
          </button>
          <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-10 rounded-full bg-black/60 px-3 py-1 text-xs text-white">
            {activeIdx + 1} / {images.length}
          </div>
        </>
      )}

      <img
        src={currentSrc}
        alt={alt}
        className="max-h-[85vh] max-w-[90vw] rounded-lg object-contain shadow-2xl"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
        }}
      />
    </div>,
    document.body,
  );
}
