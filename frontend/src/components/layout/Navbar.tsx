import { FileText } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Logo } from '@/components/common/Logo';
import { ThemeToggle } from '@/components/common/ThemeToggle';
import { Container } from '@/components/ui/Container';
import { usePortfolio } from '@/context/portfolio-context';
import { t } from '@/text';
import { cn } from '@/utils/cn';
import { CommandPalette } from './CommandPalette';
import { MobileMenu } from './MobileMenu';
import { NavLinks } from './NavLinks';
import { menuItemClass, NavMenu } from './NavMenu';

export function Navbar() {
  const { profile, resumes } = usePortfolio();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={cn(
        'site-header sticky top-0 z-40 border-b transition-colors duration-300',
        scrolled ? 'border-line bg-bg/80 backdrop-blur-lg backdrop-saturate-150' : 'border-transparent bg-transparent',
      )}
    >
      <Container className="flex h-[4.25rem] items-center justify-between gap-3">
        <Link to="/" aria-label={t('nav.homeLabel', { name: profile.fullName })} className="shrink-0 py-2">
          <Logo draw className="h-7" />
        </Link>
        <NavLinks />
        <div className="flex items-center gap-1">
          <CommandPalette />
          <ThemeToggle />
          <div className="ml-2 hidden lg:block">
            <NavMenu
              id="resume-menu"
              label={
                <>
                  <FileText aria-hidden className="size-[1.125rem]" /> {t('nav.resume')}
                </>
              }
              buttonClassName="min-h-10 whitespace-nowrap rounded-[10px] border border-line-strong/60 bg-surface/70 px-3.5 font-medium hover:border-brand hover:text-brand-text"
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
      {scrolled && <div aria-hidden className="read-progress" />}
    </header>
  );
}
