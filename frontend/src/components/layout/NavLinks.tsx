import { useEffect, useRef } from 'react';
import { Link } from 'react-router';
import { t } from '@/text';
import { cn } from '@/utils/cn';
import { mainLinks } from './navigation';
import { useCurrentLink } from './useCurrentLink';

/** The main links, with one line that glides to the current page, or to the homepage section in view. */
export function NavLinks() {
  const current = useCurrentLink();
  const list = useRef<HTMLUListElement>(null);
  const line = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const place = () => {
      const link = list.current?.querySelector<HTMLElement>('[aria-current]');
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
            <Link
              to={link.to}
              aria-current={current === link.to ? 'true' : undefined}
              className={cn(
                'group flex min-h-11 items-center whitespace-nowrap px-3.5 text-[0.9375rem] font-medium transition-colors duration-200',
                current === link.to ? 'text-ink' : 'text-muted hover:text-ink',
              )}
            >
              <span
                className={cn(
                  'bg-[linear-gradient(currentColor,currentColor)] bg-[length:0_1px] bg-[position:0_100%] bg-no-repeat py-1 transition-[background-size] duration-250 ease-(--ease)',
                  current !== link.to && 'group-hover:bg-[length:100%_1px]',
                )}
              >
                {t(`nav.${link.key}`)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <span
        ref={line}
        aria-hidden
        className="absolute bottom-1 left-0 h-0.5 w-px origin-left bg-(--accent) opacity-0 transition-[transform,opacity] duration-300 ease-(--ease)"
      />
    </nav>
  );
}
