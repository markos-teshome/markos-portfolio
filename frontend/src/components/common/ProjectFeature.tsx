import { ArrowRight, Award } from 'lucide-react';
import { useViewTransitionState } from 'react-router';
import { BulletList } from '@/components/ui/BulletList';
import { ButtonLink } from '@/components/ui/Button';
import { Stressed } from '@/components/ui/Stressed';
import { usePointerLight } from '@/hooks/usePointerLight';
import { t } from '@/text';
import type { Project } from '@/types/content';
import { cn } from '@/utils/cn';
import { ProjectLinks } from './ProjectLinks';
import { ProjectMedia } from './ProjectMedia';
import { TechList } from './TechList';

interface Props {
  project: Project;
  /** Also lists what I did. */
  contribution?: boolean;
  headingLevel?: 'h2' | 'h3';
}

/** One project as a wide stage: picture on one side, the story and its links on the other. */
export function ProjectFeature({ project, contribution, headingLevel: Heading = 'h3' }: Props) {
  const stage = usePointerLight<HTMLElement>();
  const path = `/projects/${project.slug}`;
  const moving = useViewTransitionState(path);
  const mine = contribution ? project.responsibilities : undefined;
  return (
    <article ref={stage} className="edge lit group rounded-[26px] bg-surface shadow-lift">
      <div className="relative z-[1] grid gap-x-12 gap-y-8 p-3 sm:p-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:items-center">
        <ProjectMedia
          project={project}
          className={cn('rounded-[16px] sm:rounded-[14px]', mine ? 'lg:aspect-auto lg:h-full lg:min-h-[32rem]' : 'lg:aspect-[4/3]')}
          style={moving ? { viewTransitionName: `picture-${project.slug}` } : undefined}
        />
        <div className="px-3 pb-5 sm:px-4 lg:py-8 lg:pl-0 lg:pr-8">
          {project.achievement && (
            <p className="mb-5 flex items-start gap-2.5 text-[0.9375rem] font-medium leading-snug text-gold">
              <Award aria-hidden className="mt-0.5 size-[1.125rem] shrink-0" />
              {project.achievement}
            </p>
          )}
          <Heading className="text-[clamp(1.75rem,1.25rem+1.6vw,2.625rem)] font-semibold leading-[1.1] tracking-[-0.035em]">
            <Stressed text={project.title} />
          </Heading>
          <p className="mt-4 text-lg text-muted">{project.summary}</p>
          {mine && (
            <>
              <p className="mt-6 font-semibold">{t('pages.projects.contribution')}</p>
              <BulletList items={mine} className="mt-2.5 space-y-1.5 text-muted" />
            </>
          )}
          <TechList items={project.technologies} className="mt-6" />
          <div className="mt-7 flex flex-wrap gap-3">
            <ButtonLink to={path} className="hover:[&_svg]:translate-x-1">
              {t('actions.viewCaseStudy')}
              <span className="sr-only">: {project.title}</span> <ArrowRight aria-hidden />
            </ButtonLink>
            <ProjectLinks project={project} about />
          </div>
        </div>
      </div>
    </article>
  );
}
