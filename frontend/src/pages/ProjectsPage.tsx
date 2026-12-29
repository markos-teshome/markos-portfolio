import { Search, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { FilterButtons } from '@/components/common/FilterButtons';
import { PageHeader } from '@/components/common/PageHeader';
import { ProjectCard } from '@/components/common/ProjectCard';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { EmptyState } from '@/components/ui/States';
import { usePortfolio } from '@/context/portfolio-context';
import { usePageSeo } from '@/hooks/useSeo';
import { useUrlFilters } from '@/hooks/useUrlFilters';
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
      <label htmlFor={id} className="mb-1 block text-[0.9375rem] text-muted">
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
  const { t } = useTranslation();
  const { projects, categories, technologies } = usePortfolio();
  const options = filterOptions(projects, categories, technologies);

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

  return (
    <>
      <PageHeader
        title={t('pages.projects.pageTitle')}
        intro={t('pages.projects.pageIntro')}
        path="/projects"
        label={t('nav.projects')}
      />
      <Container className="pb-16 md:pb-24">
        <div className="card space-y-5 p-5 md:p-6">
          <FilterButtons
            label={t('pages.projects.category')}
            options={[
              { value: '', label: t('pages.projects.allCategories') },
              ...options.categories.map((item) => ({ value: item.id, label: item.name })),
            ]}
            value={filters.category}
            onChange={(value) => update('category', value)}
          />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.6fr)_repeat(3,minmax(0,1fr))]">
            <div>
              <label htmlFor="project-search" className="mb-1 block text-[0.9375rem] text-muted">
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
        <div className="mt-6">
          {shown.length > 0 ? (
            <ul className="grid gap-5 md:grid-cols-2">
              {shown.map((project) => (
                <li key={project.slug}>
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
