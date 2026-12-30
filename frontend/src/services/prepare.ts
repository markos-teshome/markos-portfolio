import type { PortfolioContent, ProjectLink, Publishable } from '../types/content.ts';

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Public https links only: no other protocols and no embedded credentials. */
export function isSafeLink(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password;
  } catch {
    return false;
  }
}

const byOrder = (a: { order?: number }, b: { order?: number }) => (a.order ?? Infinity) - (b.order ?? Infinity) || 0;

/** Removes drafts and hidden links at any depth and applies display order. */
function clean(value: unknown): unknown {
  if (Array.isArray(value)) {
    const items = value.filter((item) => !isObject(item) || (item.published !== false && item.visible !== false));
    const ordered = items.some((item) => isObject(item) && item.order !== undefined)
      ? [...(items as Publishable[])].sort(byOrder)
      : items;
    return ordered.map(clean);
  }
  if (!isObject(value)) return value;
  return Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, clean(inner)]));
}

/**
 * The one gate all content passes through, from local files and from the API:
 * published items only, in display order, with safe links and no references to
 * projects that are not public.
 */
export function prepareContent(raw: PortfolioContent): PortfolioContent {
  const content = clean(raw) as PortfolioContent;
  const slugs = new Set(content.projects.map((project) => project.slug));
  const known = (slug?: string) => (slug && slugs.has(slug) ? slug : undefined);

  const safeLinks = (links: ProjectLink[] = []) =>
    links.filter((link) => isSafeLink(link.url) && (link.type !== 'custom' || Boolean(link.label)));

  return {
    ...content,
    projects: content.projects.map((project) => ({ ...project, links: safeLinks(project.links) })),
    experience: content.experience.map((role) => ({
      ...role,
      relatedProjects: role.relatedProjects.filter((slug) => slugs.has(slug)),
    })),
    awards: content.awards.map((award) => ({ ...award, relatedProject: known(award.relatedProject) })),
    research: {
      ...content.research,
      explorations: content.research.explorations.map((item) => ({ ...item, projectSlug: known(item.projectSlug) })),
    },
  };
}
