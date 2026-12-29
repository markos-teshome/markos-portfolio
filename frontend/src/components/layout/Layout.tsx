import { LazyMotion } from 'motion/react';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Toaster } from 'react-hot-toast';
import { Outlet, ScrollRestoration, useLocation } from 'react-router';
import { Footer } from './Footer';
import { Navbar } from './Navbar';

/** Loaded after first paint. Content is fully legible before it arrives. */
const loadFeatures = () => import('./motion-features').then((module) => module.default);

export function Layout() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const main = useRef<HTMLElement>(null);
  const previousPath = useRef(pathname);

  // After client-side navigation, move focus so keyboard and screen reader users start at the new page.
  useEffect(() => {
    if (previousPath.current === pathname) return;
    previousPath.current = pathname;
    main.current?.focus({ preventScroll: true });
  }, [pathname]);

  return (
    <LazyMotion features={loadFeatures} strict>
      <a
        href="#main"
        className="fixed left-4 top-3 z-50 -translate-y-24 rounded-[10px] bg-brand-solid px-4 py-2 font-medium text-white focus:translate-y-0 print:hidden"
      >
        {t('nav.skip')}
      </a>
      <Navbar />
      <main id="main" ref={main} tabIndex={-1}>
        <div key={pathname} className="page-in">
          <Outlet />
        </div>
      </main>
      <Footer />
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
