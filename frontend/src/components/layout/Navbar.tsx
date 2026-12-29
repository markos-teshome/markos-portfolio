import { FileText } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, NavLink, useLocation } from 'react-router';
import { LanguageSwitch } from '@/components/common/LanguageSwitch';
import { Logo } from '@/components/common/Logo';
import { ThemeToggle } from '@/components/common/ThemeToggle';
import { Container } from '@/components/ui/Container';
import { usePortfolio } from '@/context/portfolio-context';
import { useActiveSection } from '@/hooks/useActiveSection';
import { cn } from '@/utils/cn';
import { CommandPalette } from './CommandPalette';
import { MobileMenu } from './MobileMenu';
import { menuItemClass, NavMenu } from './NavMenu';
import { mainLinks, moreLinks, sectionToPath } from './navigation';

const sectionIds = Object.keys(sectionToPath);

export function Navbar() {
  const { t } = useTranslation();
  const { profile, resumes } = usePortfolio();
  const { pathname } = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const section = useActiveSection(sectionIds, pathname === '/');
  const sectionPath = section ? sectionToPath[section] : null;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={cn(
        'site-header sticky top-0 z-40 border-b transition-colors duration-200',
        scrolled ? 'border-line bg-bg/90 backdrop-blur-md' : 'border-transparent bg-transparent',
      )}
    >
      <Container className="flex h-16 items-center justify-between gap-3">
        <Link to="/" aria-label={t('nav.homeLabel', { name: profile.fullName })} className="shrink-0 py-2">
          <Logo className="h-7" />
        </Link>

        <nav aria-label={t('nav.main')} className="hidden items-center xl:flex">
          <ul className="flex items-center">
            {mainLinks.map((link) => (
              <li key={link.to}>
                <NavLink
                  to={link.to}
                  end={link.to === '/'}
                  className={({ isActive }) => {
                    const highlighted = sectionPath ? sectionPath === link.to : isActive;
                    return cn(
                      'relative flex min-h-11 items-center whitespace-nowrap px-3 text-[0.9375rem] transition-colors',
                      'after:absolute after:inset-x-3 after:bottom-1 after:h-0.5 after:origin-left after:scale-x-0 after:rounded-full after:bg-brand after:transition-transform after:duration-200',
                      highlighted
                        ? 'font-medium text-ink after:scale-x-100'
                        : 'text-muted hover:text-ink hover:after:scale-x-100',
                    );
                  }}
                >
                  {t(`nav.${link.key}`)}
                </NavLink>
              </li>
            ))}
          </ul>
          <NavMenu
            id="more-menu"
            label={t('nav.more')}
            buttonClassName="min-h-11 whitespace-nowrap px-3 text-muted hover:text-ink"
          >
            {moreLinks.map((link) => (
              <li key={link.to}>
                <Link to={link.to} className={menuItemClass}>
                  {t(`nav.${link.key}`)}
                </Link>
              </li>
            ))}
          </NavMenu>
        </nav>

        <div className="flex items-center gap-1">
          <CommandPalette />
          <LanguageSwitch className="max-[359px]:hidden" />
          <ThemeToggle />
          <div className="ml-1 hidden xl:block">
            <NavMenu
              id="resume-menu"
              label={
                <>
                  <FileText aria-hidden className="size-[1.125rem]" /> {t('nav.resume')}
                </>
              }
              buttonClassName="min-h-10 whitespace-nowrap rounded-[10px] border border-line-strong/70 bg-surface px-3.5 font-medium hover:border-ink"
            >
              {resumes.map((resume) => (
                <li key={resume.id}>
                  <Link to={resume.path} className={menuItemClass}>
                    <span className="font-medium">{resume.title}</span>
                    <span className="text-sm text-muted">{resume.description}</span>
                  </Link>
                </li>
              ))}
            </NavMenu>
          </div>
          <MobileMenu />
        </div>
      </Container>
    </header>
  );
}
