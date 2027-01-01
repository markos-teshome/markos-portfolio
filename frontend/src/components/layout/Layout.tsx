import { LazyMotion } from 'motion/react';
import { useEffect, useRef } from 'react';
import { t } from '@/text';
import { Toaster } from 'react-hot-toast';
import { Navigate, Outlet, ScrollRestoration, useLocation } from 'react-router';
import { Footer } from './Footer';
import { Navbar } from './Navbar';
import { movedSections } from './navigation';

/** Loaded after first paint, in time for the first section below the fold. */
const loadFeatures = () =>
  import('./motion-features').then(
    (module) => module.default,
    (error: unknown) => {
      document.documentElement.classList.add('no-motion'); // Shows everything that waits for its entrance.
      throw error;
    },
  );

/** Links within the current page glide to their target. Going to another page starts at the top at once. */
function setGlide(event: React.MouseEvent) {
  const link = (event.target as Element).closest?.('a');
  const samePage = Boolean(link?.hash) && link?.pathname === window.location.pathname;
  document.documentElement.toggleAttribute('data-smooth', samePage);
}

export function Layout() {
  const { pathname, hash } = useLocation();
  const moved = movedSections[pathname.replace(/(.)\/$/, '$1') + hash];
  const main = useRef<HTMLElement>(null);
  const previousPath = useRef(pathname);

  // After client-side navigation, move focus so keyboard and screen reader users start at the new page.
  useEffect(() => {
    if (previousPath.current === pathname) return;
    previousPath.current = pathname;
    document.documentElement.removeAttribute('data-smooth');
    main.current?.focus({ preventScroll: true });
  }, [pathname]);

  return (
    <LazyMotion features={loadFeatures} strict>
      <a
        href="#main"
        className="fixed left-4 top-3 z-50 -translate-y-24 rounded-[10px] bg-brand-solid px-4 py-2 font-medium text-on-brand focus:translate-y-0 print:hidden"
      >
        {t('nav.skip')}
      </a>
      <div onClickCapture={setGlide}>
      <Navbar />
      <main id="main" ref={main} tabIndex={-1}>
        <div key={pathname} className="page-in">
          {moved ? <Navigate to={moved} replace /> : <Outlet />}
        </div>
      </main>
      <Footer />
      </div>
      <ScrollRestoration />
      <Toaster
        position="bottom-right"
        toastOptions={{
          duration: 6000,
          style: {
            background: 'var(--surface)',
            color: 'var(--ink)',
            border: '1px solid var(--line-strong)',
            borderRadius: '10px',
          },
        }}
      />
    </LazyMotion>
  );
}
