import { ArrowUp } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Logo } from '@/components/common/Logo';
import { SocialLinks } from '@/components/common/SocialLinks';
import { Container } from '@/components/ui/Container';
import { usePortfolio } from '@/context/portfolio-context';
import { mainLinks } from './navigation';

export function Footer() {
  const { t } = useTranslation();
  const { profile, contact, settings, resumes } = usePortfolio();
  const toTop = () => {
    window.scrollTo({ top: 0 });
    document.getElementById('main')?.focus({ preventScroll: true });
  };
  const linkClass = 'inline-flex min-h-10 items-center text-muted hover:text-ink';

  return (
    <footer className="site-footer border-t border-line">
      <Container className="py-12 md:py-14">
        <div className="grid gap-10 md:grid-cols-[minmax(0,1fr)_auto_auto] md:gap-16">
          <div>
            <Logo className="h-9" />
            <p className="mt-5 font-display text-xl font-semibold">{profile.fullName}</p>
            <p className="mt-1 text-muted">
              {profile.role + t('comma') + contact.location}
            </p>
            <p className="mt-4 max-w-sm text-muted">{settings.closingLine}</p>
            <SocialLinks className="-ml-3 mt-3" />
          </div>
          <nav aria-label={t('nav.footer')}>
            <p className="font-medium">{t('footer.explore')}</p>
            <ul className="mt-2 grid grid-cols-2 gap-x-10">
              {mainLinks.map((link) => (
                <li key={link.to}>
                  <Link to={link.to} className={linkClass}>
                    {t(`nav.${link.key}`)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div>
            <p className="font-medium">{t('footer.documents')}</p>
            <ul className="mt-2">
              {resumes.map((resume) => (
                <li key={resume.id}>
                  <Link to={resume.path} className={linkClass}>
                    {resume.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div aria-hidden className="tibeb mt-10 text-brand opacity-60" />
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4 text-[0.9375rem] text-muted">
          <p>{t('footer.rights', { year: new Date().getFullYear(), name: profile.fullName })}</p>
          <button
            type="button"
            onClick={toTop}
            className="inline-flex min-h-11 items-center gap-2 font-medium hover:text-ink"
          >
            {t('nav.backToTop')} <ArrowUp aria-hidden className="size-4" />
          </button>
        </div>
      </Container>
    </footer>
  );
}
