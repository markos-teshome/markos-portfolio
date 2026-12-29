import { ArrowRight, FileText, MapPin } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Portrait } from '@/components/common/Portrait';
import { SocialLinks } from '@/components/common/SocialLinks';
import { ButtonLink } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { usePortfolio } from '@/context/portfolio-context';

/** Stops "Full-Stack" from breaking across lines, using invisible word joiners. */
const keepHyphens = (text: string) => text.replace(/(\w)-(\w)/g, '$1\u2060-\u2060$2');

export function Hero() {
  const { t } = useTranslation();
  const { profile, contact } = usePortfolio();
  return (
    <section id="hero" aria-labelledby="hero-name" className="hero-light">
      <Container className="grid grid-cols-[minmax(0,1fr)] items-center gap-8 pb-12 pt-6 lg:min-h-[min(calc(100svh-4rem),44rem)] lg:grid-cols-[minmax(0,1.38fr)_minmax(0,1fr)] lg:gap-14 lg:py-8">
        <div className="rise-in">
          <h1 id="hero-name">
            <span className="mb-2 block font-sans text-lg font-normal tracking-normal text-muted">
              {t('pages.hero.greeting')}
            </span>
            <span className="block text-display">{profile.fullName}</span>
          </h1>
          <p className="mt-4 font-display text-[clamp(1.375rem,1.1rem+1.1vw,1.875rem)] font-medium leading-snug tracking-tight text-brand-text">
            {keepHyphens(profile.headline)}
          </p>
          <p className="mt-4 max-w-[37rem] text-lg text-muted">{profile.intro}</p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <ButtonLink to="/projects">
              {t('actions.exploreWork')} <ArrowRight aria-hidden />
            </ButtonLink>
            <ButtonLink to="/resume" variant="secondary">
              <FileText aria-hidden /> {t('actions.engineeringResume')}
            </ButtonLink>
            <ButtonLink to="/academic" variant="secondary">
              {t('actions.academicProfile')}
            </ButtonLink>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 text-[0.9375rem] text-muted">
            <SocialLinks className="-ml-3" />
            <p className="flex items-center gap-2">
              <MapPin aria-hidden className="size-4" /> {contact.location}
            </p>
            {contact.availability && (
              <p className="flex items-center gap-2 font-medium text-positive">
                <span aria-hidden className="size-2 rounded-full bg-current" /> {contact.availability}
              </p>
            )}
          </div>
        </div>
        <Portrait profile={profile} />
      </Container>
    </section>
  );
}
