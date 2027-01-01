import type { seo as texts } from '../text/seo.ts';

type SeoTexts = typeof texts;

export interface RouteMeta {
  path: string;
  title: string;
  description: string;
}

export const pagePaths = {
  home: '/',
  about: '/about',
  skills: '/skills',
  projects: '/projects',
  experience: '/experience',
  academic: '/academic',
  credentials: '/credentials',
  leadership: '/leadership',
  services: '/services',
  resume: '/resume',
  academicCv: '/academic-cv',
  contact: '/contact',
} as const;

export type PageKey = keyof typeof pagePaths;

export function pageMeta(seo: SeoTexts, key: PageKey, name: string): RouteMeta {
  const { title, description } = seo[key];
  // The homepage leads with the name; other pages lead with their subject.
  return { path: pagePaths[key], title: key === 'home' ? `${name} | ${title}` : `${title} | ${name}`, description };
}

export function projectMeta(project: { slug: string; title: string; summary: string }, name: string): RouteMeta {
  return { path: `/projects/${project.slug}`, title: `${project.title} | ${name}`, description: project.summary };
}

/** Every indexable route, used at build time for static heads and the sitemap. */
export function allRouteMeta(
  seo: SeoTexts,
  projects: { slug: string; title: string; summary: string }[],
  name: string,
): RouteMeta[] {
  return [
    ...(Object.keys(pagePaths) as PageKey[]).map((key) => pageMeta(seo, key, name)),
    ...projects.map((project) => projectMeta(project, name)),
  ];
}
