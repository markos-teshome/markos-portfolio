import { Award } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Badge } from '@/components/ui/Badge';
import { usePortfolio } from '@/context/portfolio-context';
import type { Project } from '@/types/content';
import { cn } from '@/utils/cn';
import { ProjectMedia } from './ProjectMedia';
import { TechList } from './TechList';

interface Props {
  project: Project;
  /** `wide` puts the picture beside the text on large screens. */
  layout?: 'stacked' | 'wide';
  headingLevel?: 'h2' | 'h3';
}

/** A project in a grid. The title link covers the whole card. */
export function ProjectCard({ project, layout = 'stacked', headingLevel: Heading = 'h3' }: Props) {
  const { t } = useTranslation();
  const { categories } = usePortfolio();
  const wide = layout === 'wide';
  const names = project.categories.map((id) => categories.find((item) => item.id === id)?.name).filter(Boolean);
  return (
    <article
      className={cn(
        'card group relative flex h-full flex-col p-3 transition-shadow duration-200 hover:shadow-lift',
        wide && 'lg:grid lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:items-center',
      )}
    >
      <ProjectMedia project={project} className="rounded-[10px]" />
      <div className={cn('flex flex-1 flex-col p-3 pt-5 sm:p-4 sm:pt-5', wide && 'lg:p-8')}>
        <div className="flex min-h-8 flex-wrap items-center justify-between gap-x-3 gap-y-1.5 text-[0.9375rem] text-muted">
          <p>{names.slice(0, wide ? 2 : 1).join(t('comma'))}</p>
          {project.status && (
            <Badge tone={project.status === 'live' ? 'positive' : 'neutral'}>{t(`status.${project.status}`)}</Badge>
          )}
        </div>
        <Heading className={cn('mt-2 leading-tight tracking-tight', wide ? 'text-2xl lg:text-[2rem]' : 'text-2xl')}>
          <Link
            to={`/projects/${project.slug}`}
            className="transition-colors after:absolute after:inset-0 after:rounded-2xl group-hover:text-brand-text"
          >
            {project.title}
          </Link>
        </Heading>
        <p className="mt-2.5 text-muted">{project.summary}</p>
        {project.achievement && (
          <p className="mt-4 flex items-start gap-2 text-[0.9375rem] font-medium text-award">
            <Award aria-hidden className="mt-0.5 size-[1.125rem] shrink-0" />
            {project.achievement}
          </p>
        )}
        <TechList items={project.technologies} limit={wide ? 6 : 4} className="mt-auto pt-5" />
      </div>
    </article>
  );
}
