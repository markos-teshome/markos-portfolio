import { Menu, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { t } from '@/text';
import { Link, NavLink } from 'react-router';
import { Availability } from '@/components/common/Availability';
import { Logo } from '@/components/common/Logo';
import { SocialLinks } from '@/components/common/SocialLinks';
import { usePortfolio } from '@/context/portfolio-context';
import { cn } from '@/utils/cn';
import { mainLinks, moreLinks } from './navigation';

/** A native modal dialog, which provides focus trapping, Escape and focus return. */
export function MobileMenu() {
  const { resumes, contact } = usePortfolio();
  const dialog = useRef<HTMLDialogElement>(null);

  // Close if the window grows to the desktop layout while the menu is open.
  useEffect(() => {
    const query = window.matchMedia('(min-width: 64rem)');
    const close = () => dialog.current?.close();
    query.addEventListener('change', close);
    return () => query.removeEventListener('change', close);
  }, []);

  // Any link inside the menu closes it, including links to the current page.
  const onClick = (event: React.MouseEvent) => {
    if ((event.target as HTMLElement).closest('a')) dialog.current?.close();
  };

  const smallLink = 'flex min-h-11 items-center text-muted hover:text-ink';

  return (
    <div className="lg:hidden">
      <button
        type="button"
        aria-label={t('nav.openMenu')}
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
        className="grid size-11 place-items-center rounded-[10px] text-ink hover:bg-bg-alt"
      >
        <Menu aria-hidden className="size-6" />
      </button>
      <dialog
        ref={dialog}
        aria-label={t('nav.menu')}
        onClick={onClick}
        className="modal m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto overscroll-contain bg-bg text-ink"
      >
        <div className="mx-auto flex min-h-full max-w-2xl flex-col px-5 pb-8 sm:px-6">
          <div className="flex h-16 items-center justify-between">
            <Logo className="h-7" />
            <button
              type="button"
              aria-label={t('nav.closeMenu')}
              onClick={() => dialog.current?.close()}
              className="grid size-11 place-items-center rounded-[10px] hover:bg-bg-alt"
            >
              <X aria-hidden className="size-6" />
            </button>
          </div>
          <nav aria-label={t('nav.mobile')} className="mt-3">
            <ul className="divide-y divide-line border-y border-line">
              {mainLinks.map((link, i) => (
                <li key={link.to} className="rise-in" style={{ '--i': i } as React.CSSProperties}>
                  <NavLink
                    to={link.to}
                    end={link.to === '/'}
                    className={({ isActive }) =>
                      cn('block py-2.5 font-display text-2xl font-semibold', isActive && 'text-brand-text')
                    }
                  >
                    {t(`nav.${link.key}`)}
                  </NavLink>
                </li>
              ))}
            </ul>
            <ul className="mt-3 grid grid-cols-2 gap-x-4">
              {resumes.map((resume) => (
                <li key={resume.id}>
                  <Link to={resume.path} className={cn(smallLink, 'font-medium text-ink')}>
                    {resume.title}
                  </Link>
                </li>
              ))}
              {moreLinks.map((link) => (
                <li key={link.to}>
                  <Link to={link.to} className={smallLink}>
                    {t(`nav.${link.key}`)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="mt-auto flex items-center justify-between gap-4 pt-6">
            <SocialLinks className="-ml-3" />
            {contact.availability && <Availability text={contact.availability} />}
          </div>
        </div>
      </dialog>
    </div>
  );
}
