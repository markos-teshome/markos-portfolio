import type { Experience, Project, ProjectCategory, ProjectStatus, Technology, TechnologyGroup } from '@/types/content';
import { monthIndex, slugify } from './format';

export interface ProjectFilters {
  query: string;
  /** Category id. */
  category: string;
  /** Technology slug, e.g. "django-rest-framework". */
  tech: string;
  status: string;
  featured: boolean;
  sort: '' | 'newest' | 'oldest';
}

export const noFilters: ProjectFilters = { query: '', category: '', tech: '', status: '', featured: false, sort: '' };

/** Names that count as using a technology: itself, plus anything that implies it. */
const namesFor = (technology: Technology) => new Set([technology.name, ...(technology.impliedBy ?? [])]);

export function usesTechnology(names: string[], technology: Technology): boolean {
  const accepted = namesFor(technology);
  return names.some((name) => accepted.has(name));
}

/** Categories nobody has to set: a project belongs to them when it uses a technology of that group. */
const DERIVED = ['frontend', 'backend'];

function inCategory(project: Project, id: string, technologies: Technology[]): boolean {
  if (project.categories.includes(id)) return true;
  return DERIVED.includes(id) && technologies.some((item) => item.group === id && usesTechnology(project.technologies, item));
}

/** Applies every filter, then sorts. Projects without dates go last when sorting by date. */
export function filterProjects(
  projects: Project[],
  filters: ProjectFilters,
  lookups: { categories: ProjectCategory[]; technologies: Technology[] },
): Project[] {
  const words = filters.query.toLowerCase().split(/\s+/).filter(Boolean);
  const technology = lookups.technologies.find((item) => slugify(item.name) === filters.tech);
  const categoryName = (id: string) => lookups.categories.find((item) => item.id === id)?.name ?? id;

  const shown = projects.filter((project) => {
    if (filters.category && !inCategory(project, filters.category, lookups.technologies)) return false;
    if (technology && !usesTechnology(project.technologies, technology)) return false;
    if (filters.status && project.status !== filters.status) return false;
    if (filters.featured && !project.featured) return false;
    if (words.length === 0) return true;
    const text = [
      project.title,
      project.slug.replaceAll('-', ' '),
      project.summary,
      ...project.categories.map(categoryName),
      ...project.technologies,
      ...project.features,
    ]
      .join(' ')
      .toLowerCase();
    return words.every((word) => text.includes(word));
  });

  if (!filters.sort) return shown;
  const direction = filters.sort === 'newest' ? -1 : 1;
  const dateOf = (project: Project) => (project.start ? monthIndex(project.end ?? project.start, 'end') : null);
  return shown.sort((a, b) => {
    const [first, second] = [dateOf(a), dateOf(b)];
    if (first === null || second === null) return Number(first === null) - Number(second === null);
    return (first - second) * direction;
  });
}

/** Filter choices that would return at least one project. */
export function filterOptions(
  projects: Project[],
  categories: ProjectCategory[],
  technologies: Technology[],
  groups: TechnologyGroup[] = [],
) {
  const statuses: ProjectStatus[] = ['live', 'completed', 'in-development'];
  return {
    categories: [...categories, ...groups.filter((group) => DERIVED.includes(group.id))].filter((item) =>
      projects.some((project) => inCategory(project, item.id, technologies)),
    ),
    technologies: technologies
      .filter((item) => projects.some((project) => usesTechnology(project.technologies, item)))
      .sort((a, b) => a.name.localeCompare(b.name)),
    statuses: statuses.filter((status) => projects.some((project) => project.status === status)),
  };
}

/** Other projects that share the most categories and technologies. */
export function relatedProjects(projects: Project[], current: Project, limit = 2): Project[] {
  const overlap = (project: Project) =>
    project.categories.filter((c) => current.categories.includes(c)).length * 2 +
    project.technologies.filter((s) => current.technologies.includes(s)).length;
  return projects
    .filter((project) => project.slug !== current.slug && overlap(project) > 0)
    .sort((a, b) => overlap(b) - overlap(a))
    .slice(0, limit);
}

export type TechnologyLevel = 'professional' | 'project' | 'exploring' | 'familiar';

/** Where a technology was used, and the level that evidence supports. */
export function technologyEvidence(technology: Technology, projects: Project[], experience: Experience[]) {
  const evidence = {
    projects: projects.filter((project) => usesTechnology(project.technologies, technology)),
    roles: experience.filter((role) => usesTechnology(role.technologies, technology)),
  };
  let level: TechnologyLevel = 'familiar';
  if (technology.exploring) level = 'exploring';
  else if (evidence.roles.length > 0) level = 'professional';
  else if (evidence.projects.length > 0) level = 'project';
  return { ...evidence, level };
}
