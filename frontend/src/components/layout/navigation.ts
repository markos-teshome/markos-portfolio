import type { ui } from '@/text/ui';

interface NavItem {
  /** Key under `nav` in the interface text. */
  key: keyof typeof ui.nav;
  to: string;
}

export const mainLinks: NavItem[] = [
  { key: 'home', to: '/' },
  { key: 'about', to: '/about' },
  { key: 'skills', to: '/skills' },
  { key: 'projects', to: '/projects' },
  { key: 'experience', to: '/experience' },
  { key: 'academic', to: '/academic' },
  { key: 'contact', to: '/contact' },
];

/** Pages reached from the footer, the mobile menu and search. */
export const moreLinks: NavItem[] = [
  { key: 'research', to: '/academic#research' },
  { key: 'credentials', to: '/credentials' },
  { key: 'leadership', to: '/leadership' },
  { key: 'services', to: '/services' },
];

/** Sections that moved to a page of their own. Old links still arrive. */
export const movedSections: Record<string, string> = {
  '/about#leadership': '/leadership',
  '/about#learning': '/credentials#certificates',
  '/about#services': '/services',
  '/about#journey': '/experience',
  '/academic#awards': '/credentials',
};

/** Homepage section id -> navigation path to highlight while it is in view. */
export const sectionToPath: Record<string, string> = {
  hero: '/',
  about: '/about',
  research: '/academic',
  skills: '/skills',
  projects: '/projects',
  experience: '/experience',
  academic: '/academic',
  contact: '/contact',
};
