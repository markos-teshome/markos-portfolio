import { useState } from 'react';
import { ProjectArt } from '@/components/art/ProjectArt';
import { tintOf } from '@/components/art/tints';
import { t } from '@/text';
import type { Project, ProjectImage } from '@/types/content';
import { cn } from '@/utils/cn';
import { availableImages } from './project-images';

/** Desktop pictures at least this wide are screenshots. Squarer ones are finished pictures that need no frame. */
const SCREEN_RATIO = 1.6;

function DesktopPicture({ image, eager }: { image: ProjectImage; eager?: boolean }) {
  const [ratio, setRatio] = useState<number | null>(null);
  const plain = ratio !== null && ratio < SCREEN_RATIO;
  return (
    <div
      className={cn(
        'absolute overflow-hidden transition-opacity duration-500',
        ratio === null && 'opacity-0',
        plain
          ? 'inset-0 bg-white'
          : 'inset-x-[6%] bottom-0 top-[9%] flex flex-col rounded-t-xl border border-b-0 border-line bg-surface shadow-lift',
      )}
    >
      {!plain && (
        <div aria-hidden className="flex h-6 shrink-0 items-center gap-1.5 border-b border-line px-3">
          <span className="size-2 rounded-full bg-line-strong/60" />
          <span className="size-2 rounded-full bg-line-strong/60" />
          <span className="size-2 rounded-full bg-line-strong/60" />
        </div>
      )}
      <img
        src={image.src}
        alt={image.alt}
        loading={eager ? 'eager' : 'lazy'}
        onLoad={(event) => setRatio(event.currentTarget.naturalWidth / event.currentTarget.naturalHeight)}
        className={cn('min-h-0 w-full flex-1', plain ? 'size-full object-contain' : 'object-cover object-left-top')}
      />
    </div>
  );
}

function PhonePictures({ images }: { images: ProjectImage[] }) {
  return (
    <div className="absolute inset-0 flex items-start justify-center gap-[4%] px-[6%] pt-[7%]">
      {images.slice(0, 3).map((image, i) => (
        <div
          key={image.src}
          className={cn(
            'max-w-60 overflow-hidden rounded-[1.4rem] border-[5px] border-(--t-ink) bg-surface shadow-lift',
            images.length === 1 ? 'w-[38%]' : 'w-[29%]',
            i === 1 && 'mt-[5%]',
          )}
        >
          <img src={image.src} alt={image.alt} loading="lazy" className="w-full" />
        </div>
      ))}
    </div>
  );
}

interface Props {
  project: Project;
  /** Which picture to show. The first one is the cover, chosen in the dashboard. */
  index?: number;
  eager?: boolean;
  /** Very small and only decoration: one bare picture. */
  thumbnail?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

/** A screenshot in a browser or phone frame, or the project's illustration while there are none. */
export function ProjectMedia({ project, index = 0, eager, thumbnail, className, style }: Props) {
  const images = availableImages(project);
  const image = images[index] ?? images[0];
  // Phones are shown together in the cover, and one at a time when chosen.
  const phones = index === 0 ? images.filter((item) => item.device === 'mobile') : [image];
  return (
    <div style={style} className={cn('relative aspect-[3/2] overflow-hidden rounded-[18px] border border-line bg-(--t-bg)', tintOf(project.art), className)}>
      <div className="size-full transition-transform duration-500 ease-(--ease) group-hover:scale-[1.02]">
        {thumbnail && image ? (
          <img src={image.src} alt="" loading="lazy" className="size-full object-cover object-top" />
        ) : image?.device === 'mobile' ? (
          <PhonePictures images={phones} />
        ) : image ? (
          <DesktopPicture key={image.src} image={image} eager={eager} />
        ) : (
          <ProjectArt kind={project.art} label={t('gallery.illustrationFor', { title: project.title })} />
        )}
      </div>
    </div>
  );
}
