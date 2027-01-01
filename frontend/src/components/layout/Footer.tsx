import { ArrowUp, Search } from 'lucide-react';
import { Link } from 'react-router';
import { Logo } from '@/components/common/Logo';
import { SocialLinks } from '@/components/common/SocialLinks';
import { Container } from '@/components/ui/Container';
import { usePortfolio } from '@/context/portfolio-context';
import { useOffscreenPause } from '@/hooks/useOffscreenPause';
import { t } from '@/text';
import { moreLinks } from './navigation';
import { openPalette } from './palette';

const actionClass = 'group inline-flex min-h-11 items-center gap-2 transition-colors duration-200 hover:text-ink';

/** A woven border after the Ethiopian tibeb, with a light that passes over it now and then. */
function WovenBorder() {
  const ref = useOffscreenPause<HTMLDivElement>();
  return (
    <div ref={ref} aria-hidden className="border-y border-line bg-bg-alt py-1.5">
      <div className="tibeb relative overflow-hidden opacity-70">
        <span className="sweep absolute inset-y-0 left-0 w-1/4 bg-[linear-gradient(90deg,transparent,var(--ink),transparent)]" />
      </div>
    </div>
  );
}

export function Footer() {
  const { profile, contact } = usePortfolio();
  const toTop = () => {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' });
    document.getElementById('main')?.focus({ preventScroll: true });
  };

  return (
    <footer className="site-footer">
      <WovenBorder />
      <Container className="py-10">
        <div className="grid items-center gap-x-16 gap-y-7 lg:grid-cols-[1fr_auto]">
          <div className="flex items-center gap-5">
            <Link to="/" aria-label={t('nav.homeLabel', { name: profile.fullName })} className="shrink-0">
              <Logo className="h-9" />
            </Link>
            <div className="leading-snug">
              <p className="text-lg font-semibold tracking-tight">{profile.fullName}</p>
              <p className="mt-0.5 text-[0.9375rem] text-muted">
                {profile.role}
                {t('comma')}
                {contact.location}
              </p>
            </div>
          </div>
          <nav aria-label={t('nav.footer')}>
            <ul className="flex flex-wrap gap-x-7 text-[0.9375rem] text-muted">
              {moreLinks.map((link) => (
                <li key={link.to}>
                  <Link to={link.to} className={actionClass}>
                    {t(`nav.${link.key}`)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="mt-7 flex flex-wrap items-center justify-between gap-x-8 gap-y-1 border-t border-line pt-4 text-[0.9375rem] text-muted">
          <p>{t('footer.rights', { year: new Date().getFullYear(), name: profile.fullName })}</p>
          <div className="flex flex-wrap items-center gap-x-6">
            <SocialLinks className="-mx-3" />
            <button type="button" onClick={openPalette} aria-haspopup="dialog" aria-keyshortcuts="Control+K Meta+K" className={actionClass}>
              <Search aria-hidden className="size-4" />
              {t('palette.short')} <kbd aria-hidden className="hidden font-mono text-[0.8125rem] md:inline">Ctrl K</kbd>
            </button>
            <button type="button" onClick={toTop} className={actionClass}>
              {t('nav.backToTop')}
              <ArrowUp aria-hidden className="size-4 transition-transform duration-200 group-hover:-translate-y-0.5" />
            </button>
          </div>
        </div>
      </Container>
    </footer>
  );
}
