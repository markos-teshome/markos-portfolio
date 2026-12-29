import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import type { ContentImage } from '@/types/content';
import { cn } from '@/utils/cn';

interface Props {
  images: ContentImage[];
  /** The image to show first. The viewer opens when it is rendered. */
  start: number;
  onClose: () => void;
}

const SWIPE = 50;

/**
 * Full-screen image viewer. The native modal dialog traps focus, closes on
 * Escape and returns focus to the thumbnail. Arrow keys, buttons and swipes move
 * between images; click or the zoom button shows full size.
 */
export function ImageViewer({ images, start, onClose }: Props) {
  const { t } = useTranslation();
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(start);
  const [zoomed, setZoomed] = useState(false);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const image = images[index];
  const many = images.length > 1;

  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
  }, []);

  const go = (step: number) => {
    setZoomed(false);
    setIndex((current) => (current + step + images.length) % images.length);
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (!many || zoomed) return; // While zoomed, arrow keys scroll the image.
    if (event.key === 'ArrowLeft') go(-1);
    if (event.key === 'ArrowRight') go(1);
  };

  const onTouchEnd = (event: React.TouchEvent) => {
    const from = touchStart.current;
    touchStart.current = null;
    if (!from || !many || zoomed) return;
    const dx = event.changedTouches[0].clientX - from.x;
    const dy = event.changedTouches[0].clientY - from.y;
    if (Math.abs(dx) > SWIPE && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx > 0 ? -1 : 1);
  };

  const control =
    'grid size-12 place-items-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/25 focus-visible:outline-white';

  // Rendered in the body so the surrounding layout cannot affect its size.
  return createPortal(
    <dialog
      ref={dialog}
      aria-label={t('gallery.title')}
      onClose={onClose}
      onKeyDown={onKeyDown}
      className="modal modal-viewer m-0 h-dvh max-h-none w-full max-w-none bg-transparent p-0 text-white open:flex open:flex-col"
    >
      <div className="flex items-center justify-between gap-4 p-3 sm:p-4">
        <p role="status" className="px-2 font-mono text-sm">
          {t('gallery.counter', { index: index + 1, total: images.length })}
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            aria-label={t(zoomed ? 'gallery.zoomOut' : 'gallery.zoomIn')}
            onClick={() => setZoomed((value) => !value)}
            className={control}
          >
            {zoomed ? <ZoomOut aria-hidden className="size-5" /> : <ZoomIn aria-hidden className="size-5" />}
          </button>
          <button
            type="button"
            aria-label={t('gallery.close')}
            onClick={() => dialog.current?.close()}
            className={control}
          >
            <X aria-hidden className="size-5" />
          </button>
        </div>
      </div>
      <div
        className={cn('min-h-0 flex-1', zoomed ? 'overflow-auto' : 'flex items-center justify-center px-4 sm:px-20')}
        onTouchStart={(event) => {
          touchStart.current =
            event.touches.length === 1 ? { x: event.touches[0].clientX, y: event.touches[0].clientY } : null;
        }}
        onTouchEnd={onTouchEnd}
      >
        <img
          key={image.src}
          src={image.src}
          alt={image.alt}
          onClick={() => setZoomed((value) => !value)}
          className={cn(
            'rounded-lg',
            zoomed ? 'mx-auto max-w-none cursor-zoom-out' : 'max-h-full max-w-full cursor-zoom-in object-contain',
          )}
        />
      </div>
      <div className="flex min-h-20 items-center justify-center gap-4 p-3 text-center">
        {many && (
          <button type="button" aria-label={t('gallery.previous')} onClick={() => go(-1)} className={control}>
            <ChevronLeft aria-hidden className="size-6" />
          </button>
        )}
        {image.caption && <p className="max-w-xl">{image.caption}</p>}
        {many && (
          <button type="button" aria-label={t('gallery.next')} onClick={() => go(1)} className={control}>
            <ChevronRight aria-hidden className="size-6" />
          </button>
        )}
      </div>
    </dialog>,
    document.body,
  );
}
