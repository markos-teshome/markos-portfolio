import { useEffect, useRef } from 'react';
import { NavLink, useLocation } from 'react-router';
import { useActiveSection } from '@/hooks/useActiveSection';
import { t } from '@/text';
import { cn } from '@/utils/cn';
import { mainLinks, sectionToPath } from './navigation';

const sectionIds = Object.keys(sectionToPath);

/** The main links, with one line that glides to the current page, or to the homepage section in view. */
export function NavLinks() {
  const { pathname } = useLocation();
  const section = useActiveSection(sectionIds, pathname === '/');
  const current = section
    ? sectionToPath[section]
    : mainLinks.find((link) => (link.to === '/' ? pathname === '/' : pathname.startsWith(link.to)))?.to;
  const list = useRef<HTMLUListElement>(null);
  const line = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const place = () => {
      const link = list.current?.querySelector<HTMLElement>('[data-current]');
      if (!line.current) return;
      line.current.style.opacity = link ? '1' : '0';
      if (link) line.current.style.transform = `translateX(${link.offsetLeft + 14}px) scaleX(${link.offsetWidth - 28})`;
    };
    place();
    const observer = new ResizeObserver(place); // Also runs when the web font replaces the first one.
    if (list.current) observer.observe(list.current);
    return () => observer.disconnect();
  }, [current]);

  return (
    <nav aria-label={t('nav.main')} className="relative hidden lg:block">
      <ul ref={list} className="flex items-center">
        {mainLinks.map((link) => (
          <li key={link.to}>
            <NavLink
              to={link.to}
              end={link.to === '/'}
              data-current={current === link.to || undefined}
              className={cn(
                'flex min-h-11 items-center whitespace-nowrap px-3.5 text-[0.9375rem] font-medium transition-colors duration-200',
                current === link.to ? 'text-ink' : 'text-muted hover:text-ink',
              )}
            >
              {t(`nav.${link.key}`)}
            </NavLink>
          </li>
        ))}
      </ul>
      <span
        ref={line}
        aria-hidden
        className="absolute bottom-1 left-0 h-0.5 w-px origin-left bg-brand opacity-0 transition-[transform,opacity] duration-300 ease-(--ease)"
      />
    </nav>
  );
}
