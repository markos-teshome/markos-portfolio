import { ArrowRight, FileText, MapPin, Pause, Play } from 'lucide-react';
import { useState, type CSSProperties } from 'react';
import { Availability } from '@/components/common/Availability';
import { Portrait } from '@/components/common/Portrait';
import { RoleRotator } from '@/components/common/RoleRotator';
import { SocialLinks } from '@/components/common/SocialLinks';
import { ArrowLink } from '@/components/ui/ArrowLink';
import { Backdrop } from '@/components/ui/Backdrop';
import { ButtonLink } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { usePortfolio } from '@/context/portfolio-context';
import { t } from '@/text';

const step = (i: number) => ({ '--i': i }) as CSSProperties;

/** Each word rises from its own line. The family name carries the one touch of colour. */
function Name({ children }: { children: string }) {
  const words = children.split(' ');
  return words.map((word, i) => (
    <span key={word}>
      <span className="word">
        <span style={step(i)} className={i === words.length - 1 && i > 0 ? 'spectrum-text' : undefined}>
          {word}
        </span>
      </span>{' '}
    </span>
  ));
}

export function Hero() {
  const { profile, contact } = usePortfolio();
  const [paused, setPaused] = useState(false);
  return (
    <section id="hero" aria-labelledby="hero-name" data-still={paused || undefined} className="page-top overflow-x-clip">
      <Backdrop grid />
      <Container className="grid grid-cols-[minmax(0,1fr)] items-center gap-12 pb-16 pt-10 lg:min-h-[min(calc(100svh-4.25rem),46rem)] lg:grid-cols-[minmax(0,1fr)_clamp(20rem,33vw,29rem)] lg:gap-14 lg:py-8 short:py-3">
        <div>
          {contact.availability && <Availability text={contact.availability} className="rise-in mb-4 short:mb-2" />}
          <h1 id="hero-name">
            <span className="rise-in mb-2 block font-sans text-lg font-normal tracking-normal text-muted md:text-xl">
              {t('pages.hero.greeting')}
            </span>
            <span className="block text-display">
              <Name>{profile.fullName}</Name>
            </span>
          </h1>
          <div style={step(4)} className="rise-in mt-5 short:mt-3 font-display font-medium tracking-tight">
            <p className="text-[clamp(1.5rem,1.1rem+1.3vw,2.125rem)] leading-snug">{profile.role}</p>
            {profile.identities.length > 0 && (
              <div className="mt-1 flex items-center gap-2 text-[clamp(1rem,4.9vw,1.25rem)] leading-normal md:text-2xl md:leading-normal md:motion-reduce:text-base text-brand-text">
                <p className="min-w-0">
                  <RoleRotator roles={profile.identities} paused={paused} />
                </p>
                <button
                  type="button"
                  onClick={() => setPaused(!paused)}
                  aria-label={t(paused ? 'pages.hero.play' : 'pages.hero.pause')}
                  className="grid size-8 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-brand-faint hover:text-ink motion-reduce:hidden [&_svg]:size-3.5 [&_svg]:fill-current"
                >
                  {paused ? <Play aria-hidden /> : <Pause aria-hidden />}
                </button>
              </div>
            )}
          </div>
          <p style={step(5)} className="rise-in mt-4 max-w-[36rem] text-lg text-muted">
            {profile.intro}
          </p>

          <div style={step(6)} className="rise-in mt-8 short:mt-6 flex flex-wrap items-center gap-x-4 gap-y-3">
            <ButtonLink to="/projects" className="hover:[&_svg]:translate-x-1">
              {t('actions.exploreWork')} <ArrowRight aria-hidden />
            </ButtonLink>
            <ButtonLink to="/resume" variant="secondary">
              <FileText aria-hidden /> {t('actions.engineeringResume')}
            </ButtonLink>
            <ArrowLink to="/academic">
              {t('actions.academicProfile')}
            </ArrowLink>
          </div>

          <div style={step(7)} className="rise-in mt-6 short:mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-[0.9375rem] text-muted">
            <SocialLinks className="-ml-3" />
            <p className="flex items-center gap-2">
              <MapPin aria-hidden className="size-4" /> {contact.location}
            </p>
          </div>
        </div>
        <Portrait profile={profile} />
      </Container>
    </section>
  );
}
