import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ContentImage } from '@/types/content';
import { hasAsset } from '@/utils/assets';
import { cn } from '@/utils/cn';
import { ImageViewer } from './ImageViewer';

interface Props {
  images: (ContentImage & { device?: 'desktop' | 'mobile' })[];
  className?: string;
}

/** Thumbnails that open the full-screen viewer. Files that do not exist are skipped. */
export function ImageGallery({ images, className }: Props) {
  const { t } = useTranslation();
  const [open, setOpen] = useState<number | null>(null);
  const available = images.filter((image) => hasAsset(image.src));
  if (available.length === 0) return null;
  return (
    <>
      <ul className={cn('flex flex-wrap items-start gap-5', className)}>
        {available.map((image, index) => (
          <li key={image.src} className={image.device === 'mobile' ? 'w-[calc(50%-0.625rem)] sm:w-44' : 'w-full sm:w-[calc(50%-0.625rem)]'}>
            <button
              type="button"
              onClick={() => setOpen(index)}
              aria-label={t('gallery.open', { index: index + 1, total: available.length, alt: image.alt })}
              className="block w-full cursor-zoom-in overflow-hidden rounded-xl border border-line transition-colors hover:border-brand"
            >
              <img src={image.src} alt="" loading="lazy" className="w-full" />
            </button>
            {image.caption && <p className="mt-2 text-[0.9375rem] leading-snug text-muted">{image.caption}</p>}
          </li>
        ))}
      </ul>
      {open !== null && <ImageViewer images={available} start={open} onClose={() => setOpen(null)} />}
    </>
  );
}
