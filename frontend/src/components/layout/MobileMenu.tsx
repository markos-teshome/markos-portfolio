import { Menu, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { t } from '@/text';
import { Link } from 'react-router';
import { Logo } from '@/components/common/Logo';
import { SocialLinks } from '@/components/common/SocialLinks';
import { usePortfolio } from '@/context/portfolio-context';
import { cn } from '@/utils/cn';
import { mainLinks, moreLinks } from './navigation';
import { useCurrentLink } from './useCurrentLink';

/** A native modal dialog, which provides focus trapping, Escape and focus return. */
export function MobileMenu() {
  const { resumes } = usePortfolio();
  const current = useCurrentLink();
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
        className="modal isolate m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto overscroll-contain bg-bg text-ink"
      >
        <div aria-hidden className="backdrop" />
        <div className="mx-auto flex min-h-full max-w-2xl flex-col px-5 pb-8 sm:px-6">
          <div className="flex h-[4.5rem] items-center justify-between">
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
            <ul>
              {mainLinks.map((link, i) => (
                <li key={link.to} className="rise-in" style={{ '--i': i * 0.6 } as React.CSSProperties}>
                  <Link
                    to={link.to}
                    aria-current={current === link.to ? 'true' : undefined}
                    className={cn('block py-1.5 text-[1.75rem] font-semibold leading-tight tracking-tight', current === link.to && 'text-brand-text')}
                  >
                    {t(`nav.${link.key}`)}
                  </Link>
                </li>
              ))}
            </ul>
            <ul aria-label={t('nav.more')} className="mt-6 grid grid-cols-2 gap-x-6 border-t border-line pt-4 text-[0.9375rem] text-muted">
              {moreLinks.map((link) => (
                <li key={link.to}>
                  <Link to={link.to} className="flex min-h-11 items-center leading-snug hover:text-ink">
                    {t(`nav.${link.key}`)}
                  </Link>
                </li>
              ))}
            </ul>
            <ul className="mt-4 grid grid-cols-2 gap-3">
              {resumes.map((resume) => (
                <li key={resume.id}>
                  <Link to={resume.path} className="flex min-h-12 items-center justify-center rounded-xl border border-line-strong/50 bg-surface/60 px-3 text-center text-[0.9375rem] font-semibold leading-tight">
                    {resume.title}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <SocialLinks className="-ml-3 mt-auto pt-6" />
        </div>
      </dialog>
    </div>
  );
}
