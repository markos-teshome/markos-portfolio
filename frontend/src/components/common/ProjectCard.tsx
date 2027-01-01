import { ArrowUpRight } from 'lucide-react';
import { Link, useViewTransitionState } from 'react-router';
import { usePortfolio } from '@/context/portfolio-context';
import { t } from '@/text';
import type { Project } from '@/types/content';
import { cn } from '@/utils/cn';
import { ProjectQuickLink } from './ProjectLinks';
import { ProjectMedia } from './ProjectMedia';
import { TechList } from './TechList';

interface Props {
  project: Project;
  /** `row`: a small picture beside the text, from tablets up. */
  layout?: 'stacked' | 'row';
  headingLevel?: 'h2' | 'h3';
  mediaClassName?: string;
}

/** A project with its picture. The title link covers the whole card; the public link stays separate. */
export function ProjectCard({ project, layout = 'stacked', headingLevel: Heading = 'h3', mediaClassName }: Props) {
  const { categories } = usePortfolio();
  const path = `/projects/${project.slug}`;
  // The picture grows into the one on the project page, where the browser supports it.
  const moving = useViewTransitionState(path);
  const row = layout === 'row';
  const category = categories.find((item) => item.id === project.categories[0])?.name;
  return (
    <article className={cn('group relative flex flex-col gap-5', row && 'sm:grid sm:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] sm:items-center sm:gap-7')}>
      <ProjectMedia project={project} className={mediaClassName} style={moving ? { viewTransitionName: `picture-${project.slug}` } : undefined} />
      <div>
        <p className="text-[0.9375rem] text-muted">
          {[category, project.status && t(`status.${project.status}`)].filter(Boolean).join(' · ')}
        </p>
        <Heading className={cn('mt-1.5 flex items-start justify-between gap-4 leading-snug tracking-[-0.025em]', row ? 'text-xl' : 'text-2xl')}>
          <Link to={path} viewTransition className="transition-colors duration-200 after:absolute after:inset-0 group-hover:text-brand-text">
            {project.title}
          </Link>
          <span
            aria-hidden
            className="grid size-9 shrink-0 place-items-center rounded-full border border-line text-muted transition-colors duration-200 group-hover:border-transparent group-hover:bg-brand-solid group-hover:text-on-brand"
          >
            <ArrowUpRight className="size-[1.125rem]" />
          </span>
        </Heading>
        <p className={cn('mt-2 max-w-[36rem] text-muted', row && 'text-base')}>{project.summary}</p>
        <TechList items={project.technologies} limit={4} className="mt-3.5" />
        <ProjectQuickLink project={project} />
      </div>
    </article>
  );
}
