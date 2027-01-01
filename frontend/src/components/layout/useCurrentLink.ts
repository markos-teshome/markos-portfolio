import { useLocation } from 'react-router';
import { useActiveSection } from '@/hooks/useActiveSection';
import { mainLinks, sectionToPath } from './navigation';

const sectionIds = Object.keys(sectionToPath);

/** The main link for this page or, on the homepage, for the section in view. */
export function useCurrentLink(): string | undefined {
  const { pathname } = useLocation();
  const section = useActiveSection(sectionIds, pathname === '/');
  if (section) return sectionToPath[section];
  return mainLinks.find((link) => (link.to === '/' ? pathname === '/' : pathname.startsWith(link.to)))?.to;
}
