import type { ui } from '@/text/ui';

interface NavItem {
  /** Key under `nav` in the interface text. */
  key: keyof typeof ui.nav;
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

/** Parts of the About and Academic pages, offered in search and in the mobile menu. */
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
  academic: '/academic',
  contact: '/contact',
};
