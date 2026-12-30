import { ArrowUp } from 'lucide-react';
import { Link } from 'react-router';
import { Logo } from '@/components/common/Logo';
import { SocialLinks } from '@/components/common/SocialLinks';
import { Container } from '@/components/ui/Container';
import { usePortfolio } from '@/context/portfolio-context';
import { t } from '@/text';
import { mainLinks } from './navigation';

export function Footer() {
  const { profile, contact, resumes } = usePortfolio();
  const toTop = () => {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' });
    document.getElementById('main')?.focus({ preventScroll: true });
  };
  const linkClass = 'inline-flex min-h-11 items-center text-muted transition-colors duration-200 hover:text-ink';

  return (
    <footer className="site-footer relative overflow-hidden border-t border-line">
      <Container className="py-14">
        <div className="flex flex-wrap items-start justify-between gap-x-16 gap-y-8">
          <div>
            <Link to="/" aria-label={t('nav.homeLabel', { name: profile.fullName })} className="inline-block">
              <Logo className="h-8" />
            </Link>
            <p className="mt-5 font-display text-xl font-semibold">{profile.fullName}</p>
            <p className="mt-0.5 text-muted">{profile.role + t('comma') + contact.location}</p>
          </div>
          <SocialLinks className="-mx-3 sm:mx-0" />
        </div>
        <nav aria-label={t('nav.footer')} className="mt-8 border-t border-line pt-4">
          <ul className="flex flex-wrap gap-x-7">
            {mainLinks.map((link) => (
              <li key={link.to}>
                <Link to={link.to} className={linkClass}>
                  {t(`nav.${link.key}`)}
                </Link>
              </li>
            ))}
            {resumes.map((resume) => (
              <li key={resume.id}>
                <Link to={resume.path} className={linkClass}>
                  {resume.title}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4 text-[0.9375rem] text-muted">
          <p>{t('footer.rights', { year: new Date().getFullYear(), name: profile.fullName })}</p>
          <button
            type="button"
            onClick={toTop}
            className="group inline-flex min-h-11 items-center gap-2 font-medium transition-colors duration-200 hover:text-ink"
          >
            {t('nav.backToTop')}
            <ArrowUp aria-hidden className="size-4 transition-transform duration-200 group-hover:-translate-y-0.5" />
          </button>
        </div>
      </Container>
      <div aria-hidden className="tibeb text-brand opacity-25" />
    </footer>
  );
}
