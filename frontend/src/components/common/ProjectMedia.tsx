import { useTranslation } from 'react-i18next';
import { ProjectArt } from '@/components/art/ProjectArt';
import { tintOf } from '@/components/art/tints';
import type { Project, ProjectImage } from '@/types/content';
import { cn } from '@/utils/cn';
import { availableImages } from './project-images';

function BrowserFrame({ image }: { image: ProjectImage }) {
  return (
    <div className="absolute inset-x-[7%] bottom-0 top-[10%] overflow-hidden rounded-t-xl border border-b-0 border-line bg-surface shadow-lift">
      <div aria-hidden className="flex h-6 items-center gap-1.5 border-b border-line px-3">
        <span className="size-2 rounded-full bg-line-strong/60" />
        <span className="size-2 rounded-full bg-line-strong/60" />
        <span className="size-2 rounded-full bg-line-strong/60" />
      </div>
      <img src={image.src} alt={image.alt} loading="lazy" className="h-[calc(100%-1.5rem)] w-full object-cover object-top" />
    </div>
  );
}

function PhoneFrames({ images }: { images: ProjectImage[] }) {
  return (
    <div className="absolute inset-0 flex items-end justify-center gap-[4%] px-[8%] pt-[9%]">
      {images.slice(0, 3).map((image, i) => (
        <div
          key={image.src}
          className={cn(
            'h-full w-[27%] overflow-hidden rounded-t-[1.1rem] border-[5px] border-b-0 border-(--t-ink) bg-surface shadow-lift',
            i === 1 && 'mt-[-4%]',
          )}
        >
          <img src={image.src} alt={image.alt} loading="lazy" className="w-full" />
        </div>
      ))}
    </div>
  );
}

/** Screenshots in a browser or phone frame, or the project's illustration while there are none. */
export function ProjectMedia({ project, className }: { project: Project; className?: string }) {
  const { t } = useTranslation();
  const images = availableImages(project);
  const phones = images.filter((image) => image.device === 'mobile');
  const desktop = images.find((image) => image.device !== 'mobile');
  return (
    <div className={cn('relative aspect-[3/2] overflow-hidden rounded-2xl bg-(--t-bg)', tintOf(project.art), className)}>
      <div className="size-full transition-transform duration-300 ease-out group-hover:scale-[1.02]">
        {desktop ? (
          <BrowserFrame image={desktop} />
        ) : phones.length > 0 ? (
          <PhoneFrames images={phones} />
        ) : (
          <ProjectArt kind={project.art} label={t('gallery.illustrationFor', { title: project.title })} />
        )}
      </div>
    </div>
  );
}
