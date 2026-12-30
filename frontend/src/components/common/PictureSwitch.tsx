import { t } from '@/text';
import type { ProjectImage } from '@/types/content';
import { cn } from '@/utils/cn';

interface Props {
  images: ProjectImage[];
  value: number;
  onChange: (index: number) => void;
  className?: string;
}

/** Small thumbnails that change the picture above them. */
export function PictureSwitch({ images, value, onChange, className }: Props) {
  if (images.length < 2) return null;
  return (
    <div role="group" aria-label={t('gallery.choose')} className={cn('relative z-10 flex flex-wrap gap-2', className)}>
      {images.map((image, i) => (
        <button
          key={image.src}
          type="button"
          aria-pressed={i === value}
          aria-label={t('gallery.show', { index: i + 1, total: images.length })}
          onClick={() => onChange(i)}
          className={cn(
            'h-11 overflow-hidden rounded-lg border-2 bg-white transition-[border-color,opacity] duration-200',
            image.device === 'mobile' ? 'w-11' : 'w-16',
            i === value ? 'border-brand' : 'border-line opacity-65 hover:opacity-100',
          )}
        >
          <img src={image.src} alt="" loading="lazy" className="size-full object-cover object-top" />
        </button>
      ))}
    </div>
  );
}
