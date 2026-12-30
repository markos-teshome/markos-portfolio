import { ArrowRight, Award } from 'lucide-react';
import { useState } from 'react';
import { Link, useViewTransitionState } from 'react-router';
import { Badge } from '@/components/ui/Badge';
import { usePortfolio } from '@/context/portfolio-context';
import { t } from '@/text';
import type { Project } from '@/types/content';
import { cn } from '@/utils/cn';
import { availableImages } from './project-images';
import { PictureSwitch } from './PictureSwitch';
import { ProjectQuickLinks } from './ProjectLinks';
import { ProjectMedia } from './ProjectMedia';
import { TechList } from './TechList';

interface Props {
  project: Project;
  /** `feature`: large picture beside the story. `row`: smaller picture beside the text. */
  layout?: 'stacked' | 'feature' | 'row';
  headingLevel?: 'h2' | 'h3';
  mediaClassName?: string;
}

/** A project with its picture. The title link covers the whole card; the links inside stay separate. */
export function ProjectCard({ project, layout = 'stacked', headingLevel: Heading = 'h3', mediaClassName }: Props) {
  const { categories } = usePortfolio();
  const [picture, setPicture] = useState(0);
  const path = `/projects/${project.slug}`;
  // The picture grows into the one on the project page, where the browser supports it.
  const moving = useViewTransitionState(path);
  const feature = layout === 'feature';
  const beside = layout !== 'stacked';
  const caseStudy = Boolean(project.problem ?? project.solution ?? project.challenges);
  const names = project.categories.map((id) => categories.find((item) => item.id === id)?.name).filter(Boolean);
  return (
    <article
      className={cn(
        'group relative flex h-full flex-col gap-5',
        beside && 'lg:grid lg:items-center lg:gap-12',
        feature && 'lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]',
        layout === 'row' && 'lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]',
      )}
    >
      <ProjectMedia
        project={project}
        index={picture}
        style={moving ? { viewTransitionName: `picture-${project.slug}` } : undefined}
        className={cn(
          'border border-line shadow-card transition-shadow duration-300 group-hover:shadow-lift',
          mediaClassName,
        )}
      />
      <div className="flex flex-1 flex-col">
        <div className="flex min-h-7 flex-wrap items-center justify-between gap-x-3 gap-y-1.5 text-[0.9375rem] text-muted">
          <p>{names.slice(0, beside ? 2 : 1).join(t('comma'))}</p>
          {project.status && (
            <Badge tone={project.status === 'live' ? 'positive' : 'neutral'}>{t(`status.${project.status}`)}</Badge>
          )}
        </div>
        <Heading className={cn('mt-2 tracking-tight', feature ? 'text-[clamp(1.625rem,1.2rem+1.5vw,2.375rem)] leading-[1.12]' : 'text-2xl leading-tight')}>
          <Link to={path} viewTransition className="transition-colors duration-200 after:absolute after:inset-0 group-hover:text-brand-text">
            {project.title}
          </Link>
        </Heading>
        <p className={cn('mt-3 text-muted', feature && 'text-lg')}>{project.summary}</p>
        {project.achievement && (
          <p className="mt-4 flex items-start gap-2 text-[0.9375rem] font-medium text-award">
            <Award aria-hidden className="mt-0.5 size-[1.125rem] shrink-0" />
            {project.achievement}
          </p>
        )}
        <TechList items={project.technologies} limit={feature ? 7 : 4} className="mt-5" />
        {feature && <PictureSwitch images={availableImages(project)} value={picture} onChange={setPicture} className="mt-6" />}
        <div className={cn('flex flex-wrap items-center gap-x-6 gap-y-1 pt-4', !beside && 'mt-auto')}>
          <span aria-hidden className="inline-flex min-h-11 items-center gap-2 font-medium text-brand-text">
            {t(caseStudy ? 'actions.viewCaseStudy' : 'actions.viewProject')}
            <ArrowRight className="size-[1.125rem] transition-transform duration-200 group-hover:translate-x-1" />
          </span>
          <ProjectQuickLinks project={project} />
        </div>
      </div>
    </article>
  );
}
