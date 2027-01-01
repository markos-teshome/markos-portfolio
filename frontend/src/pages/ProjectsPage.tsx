import { Search, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { t } from '@/text';
import { FilterButtons } from '@/components/common/FilterButtons';
import { PageHeader } from '@/components/common/PageHeader';
import { ProjectCard } from '@/components/common/ProjectCard';
import { ProjectFeature } from '@/components/common/ProjectFeature';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { Reveal } from '@/components/ui/Reveal';
import { EmptyState } from '@/components/ui/States';
import { usePortfolio } from '@/context/portfolio-context';
import { usePageSeo } from '@/hooks/useSeo';
import { useUrlFilters } from '@/hooks/useUrlFilters';
import { cn } from '@/utils/cn';
import { slugify } from '@/utils/format';
import { filterOptions, filterProjects, type ProjectFilters } from '@/utils/projects';

function Select({ id, label, value, onChange, children }: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
}) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1 block text-sm text-muted">
        {label}
      </label>
      <select id={id} value={value} onChange={(event) => onChange(event.target.value)} className="field">
        {children}
      </select>
    </div>
  );
}

export function ProjectsPage() {
  usePageSeo('projects');
  const { projects, categories, technologies, technologyGroups } = usePortfolio();
  const options = filterOptions(projects, categories, technologies, technologyGroups);

  // Filters live in the URL so a filtered view can be shared and survives going back.
  // Values that are not on offer are ignored rather than showing an empty page.
  const { params, update, clear } = useUrlFilters();
  const read = (key: string, allowed: string[]) => {
    const value = params.get(key) ?? '';
    return allowed.includes(value) ? value : '';
  };
  const filters: ProjectFilters = {
    query: params.get('q') ?? '',
    category: read('category', options.categories.map((item) => item.id)),
    tech: read('tech', options.technologies.map((item) => slugify(item.name))),
    status: read('status', options.statuses),
    sort: read('sort', ['newest', 'oldest']) as ProjectFilters['sort'],
    featured: params.get('featured') === '1',
  };
  const shown = filterProjects(projects, filters, { categories, technologies });
  const active = Object.values(filters).some(Boolean);
  // Without filters the page is a composed collection. With filters it is a plain grid of results.
  const [first, ...others] = shown;

  return (
    <>
      <PageHeader
        title={t('pages.projects.pageTitle')}
        intro={t('pages.projects.pageIntro')}
        path="/projects"
        label={t('nav.projects')}
        className="pb-9 md:pb-12"
      />
      <Container className="pb-16 md:pb-24">
        <div className="space-y-5">
          <FilterButtons
            label={t('pages.projects.category')}
            options={[
              { value: '', label: t('pages.projects.allCategories') },
              ...options.categories.map((item) => ({ value: item.id, label: item.name })),
            ]}
            value={filters.category}
            onChange={(value) => update('category', value)}
          />
          <div className="grid grid-cols-2 gap-4 max-sm:[&>:nth-child(-n+2)]:col-span-2 lg:grid-cols-[minmax(0,1.6fr)_repeat(3,minmax(0,1fr))]">
            <div>
              <label htmlFor="project-search" className="mb-1 block text-sm text-muted">
                {t('pages.projects.search')}
              </label>
              <div className="relative">
                <Search aria-hidden className="absolute left-3.5 top-1/2 size-[1.125rem] -translate-y-1/2 text-muted" />
                <input
                  id="project-search"
                  type="search"
                  value={filters.query}
                  onChange={(event) => update('q', event.target.value)}
                  placeholder={t('pages.projects.searchPlaceholder')}
                  className="field !pl-10 placeholder:text-muted"
                />
              </div>
            </div>
            <Select id="filter-tech" label={t('pages.projects.technology')} value={filters.tech} onChange={(value) => update('tech', value)}>
              <option value="">{t('pages.projects.anyTechnology')}</option>
              {options.technologies.map((item) => (
                <option key={item.name} value={slugify(item.name)}>
                  {item.name}
                </option>
              ))}
            </Select>
            <Select id="filter-status" label={t('pages.projects.status')} value={filters.status} onChange={(value) => update('status', value)}>
              <option value="">{t('pages.projects.anyStatus')}</option>
              {options.statuses.map((status) => (
                <option key={status} value={status}>
                  {t(`status.${status}`)}
                </option>
              ))}
            </Select>
            <Select id="filter-sort" label={t('pages.projects.sort')} value={filters.sort} onChange={(value) => update('sort', value)}>
              <option value="">{t('pages.projects.sortDefault')}</option>
              <option value="newest">{t('pages.projects.sortNewest')}</option>
              <option value="oldest">{t('pages.projects.sortOldest')}</option>
            </Select>
          </div>
          <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-line pt-4">
            <p role="status" className="font-medium">
              {t('pages.projects.count', { shown: shown.length, total: projects.length })}
            </p>
            <div className="flex flex-wrap items-center gap-x-6">
              <label className="flex min-h-11 cursor-pointer items-center gap-2.5">
                <input
                  type="checkbox"
                  checked={filters.featured}
                  onChange={(event) => update('featured', event.target.checked ? '1' : '')}
                  className="size-[1.125rem] accent-(--brand-solid)"
                />
                {t('pages.projects.featuredOnly')}
              </label>
              {active && shown.length > 0 && (
                <button
                  type="button"
                  onClick={clear}
                  className="inline-flex min-h-11 items-center gap-1.5 font-medium text-brand-text hover:text-ink"
                >
                  <X aria-hidden className="size-4" /> {t('actions.clearFilters')}
                </button>
              )}
            </div>
          </div>
        </div>

        <h2 className="sr-only">{t('pages.projects.listTitle')}</h2>
        <div key={active ? 'results' : 'collection'} className="mt-10">
          {shown.length > 0 && !active ? (
            <>
              <ProjectFeature project={first} contribution />
              <ul className="mt-16 grid gap-x-10 gap-y-16 md:mt-24 md:grid-cols-12 md:gap-y-20">
                {others.map((project, i) => {
                  const wide = i % 4 === 0 || i % 4 === 3;
                  // Without a neighbour the last one takes the whole row.
                  const alone = i === others.length - 1 && i % 2 === 0;
                  return (
                    <li key={project.slug} className={cn(alone ? 'md:col-span-12' : wide ? 'md:col-span-7' : 'md:col-span-5', i % 2 === 1 && 'md:pt-20')}>
                      <Reveal>
                        <ProjectCard project={project} layout={alone ? 'row' : 'stacked'} mediaClassName={wide && !alone ? 'md:aspect-[16/10]' : undefined} />
                      </Reveal>
                    </li>
                  );
                })}
              </ul>
            </>
          ) : shown.length > 0 ? (
            <ul className="grid gap-x-10 gap-y-14 md:grid-cols-2">
              {shown.map((project, i) => (
                <li key={project.slug} className="rise-in" style={{ '--i': Math.min(i, 5) } as React.CSSProperties}>
                  <ProjectCard project={project} />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              title={t('pages.projects.emptyTitle')}
              action={
                <Button variant="secondary" onClick={clear}>
                  {t('actions.clearFilters')}
                </Button>
              }
            >
              {t('pages.projects.emptyText')}
            </EmptyState>
          )}
        </div>
      </Container>
    </>
  );
}
