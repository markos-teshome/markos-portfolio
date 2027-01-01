import { Expand, Monitor, Smartphone } from 'lucide-react';
import { useState } from 'react';
import { t } from '@/text';
import type { Project } from '@/types/content';
import { cn } from '@/utils/cn';
import { ImageViewer } from './ImageViewer';
import { PictureSwitch } from './PictureSwitch';
import { availableImages } from './project-images';
import { ProjectMedia } from './ProjectMedia';

/** The pictures of a project: one large, thumbnails to change it, and a full-screen viewer. */
export function ProjectStage({ project }: { project: Project }) {
  const images = availableImages(project);
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const image = images[index];
  const media = (
    <ProjectMedia
      project={project}
      index={index}
      eager
      className={cn('rounded-[22px] shadow-lift', image && 'lg:aspect-[2/1]')}
      style={{ viewTransitionName: `picture-${project.slug}` }}
    />
  );
  if (!image) {
    return (
      // A drawing keeps its own shape, so nothing is cut off. The note stands beside it on a laptop.
      <figure className="items-end gap-8 lg:grid lg:grid-cols-[minmax(0,54rem)_minmax(0,1fr)]">
        {media}
        <figcaption className="mt-3 text-[0.9375rem] text-muted">{t('gallery.illustration')}</figcaption>
      </figure>
    );
  }
  const bothSizes = new Set(images.map((item) => item.device ?? 'desktop')).size > 1;
  const Device = image.device === 'mobile' ? Smartphone : Monitor;
  return (
    <figure>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={t('gallery.open', { index: index + 1, total: images.length, alt: image.alt })}
        className="group relative block w-full cursor-zoom-in rounded-[22px]"
      >
        {media}
        <span
          aria-hidden
          className="absolute bottom-3 right-3 grid size-11 place-items-center rounded-[10px] bg-raised text-ink opacity-85 shadow-card transition-opacity duration-200 group-hover:opacity-100"
        >
          <Expand className="size-5" />
        </span>
      </button>
      <figcaption className="mt-3 flex min-h-11 flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <PictureSwitch images={images} value={index} onChange={setIndex} />
        {image.caption ? (
          <span className="text-[0.9375rem] text-muted">{image.caption}</span>
        ) : (
          bothSizes && (
            <span className="flex items-center gap-2 text-[0.9375rem] text-muted">
              <Device aria-hidden className="size-4 shrink-0" />
              {t(image.device === 'mobile' ? 'gallery.mobileView' : 'gallery.desktopView')}
            </span>
          )
        )}
      </figcaption>
      {open && <ImageViewer images={images} start={index} onClose={() => setOpen(false)} />}
    </figure>
  );
}
