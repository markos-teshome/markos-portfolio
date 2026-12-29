import type { Dictionary } from '@/locales/en';

interface NavItem {
  /** Key under `nav` in the dictionary. */
  key: keyof Dictionary['nav'];
  to: string;
}

export const mainLinks: NavItem[] = [
  { key: 'home', to: '/' },
  { key: 'about', to: '/about' },
  { key: 'projects', to: '/projects' },
  { key: 'experience', to: '/experience' },
  { key: 'academic', to: '/academic' },
  { key: 'contact', to: '/contact' },
];

export const moreLinks: NavItem[] = [
  { key: 'research', to: '/academic#research' },
  { key: 'awards', to: '/academic#awards' },
  { key: 'leadership', to: '/about#leadership' },
  { key: 'certifications', to: '/about#learning' },
  { key: 'services', to: '/about#services' },
];

/** Homepage section id -> navigation path to highlight while it is in view. */
export const sectionToPath: Record<string, string> = {
  hero: '/',
  about: '/about',
  projects: '/projects',
  expertise: '/projects',
  experience: '/experience',
  research: '/academic',
  recognition: '/academic',
  contact: '/contact',
};
