import { ArrowRight, FileText, MapPin } from 'lucide-react';
import type { CSSProperties } from 'react';
import { NeuralNetwork } from '@/components/art/NeuralNetwork';
import { Availability } from '@/components/common/Availability';
import { Portrait } from '@/components/common/Portrait';
import { SocialLinks } from '@/components/common/SocialLinks';
import { ArrowLink } from '@/components/ui/ArrowLink';
import { Backdrop } from '@/components/ui/Backdrop';
import { ButtonLink } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { usePortfolio } from '@/context/portfolio-context';
import { t } from '@/text';

const step = (i: number) => ({ '--i': i }) as CSSProperties;

/** Who I am, what I do and where to go next. Everything here is edited in the dashboard, under Profile. */
export function Hero() {
  const { profile, contact } = usePortfolio();
  return (
    <section id="hero" aria-labelledby="hero-name" className="page-top overflow-x-clip">
      <Backdrop />
      <NeuralNetwork anchor="[data-portrait]" className="network-side" />
      <Container className="grid items-center gap-x-14 gap-y-16 pb-20 pt-10 md:pt-14 lg:min-h-[min(calc(100svh-4.5rem),48rem)] lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:py-8 short:py-4">
        <div>
          {contact.availability && <Availability text={contact.availability} className="rise-in mb-7 short:mb-4" />}
          <h1 id="hero-name">
            <span style={step(1)} className="rise-in block text-xl font-medium tracking-normal text-muted">
              {t('pages.hero.hello')}
            </span>{' '}
            <span style={step(1.6)} className="rise-in mt-2 block max-w-[9.5em] text-display">
              {profile.fullName}
            </span>
          </h1>
          <p style={step(3)} className="rise-in mt-5 font-serif text-[clamp(1.5rem,1.2rem+1.3vw,2.25rem)] italic leading-tight text-brand-text short:mt-3">
            {profile.role}
          </p>
          <p style={step(4)} className="rise-in mt-5 max-w-[35rem] text-lg text-muted short:mt-3">
            {profile.intro}
          </p>
          <div style={step(5)} className="rise-in mt-8 flex flex-wrap items-center gap-x-3 gap-y-3 short:mt-5">
            <ButtonLink to="/projects" className="hover:[&_svg]:translate-x-1">
              {t('actions.exploreWork')} <ArrowRight aria-hidden />
            </ButtonLink>
            <ButtonLink to="/resume" variant="secondary">
              <FileText aria-hidden /> {t('actions.viewResume')}
            </ButtonLink>
            <ArrowLink to="/academic" className="sm:ml-3">
              {t('pages.hero.academicProfile')}
            </ArrowLink>
          </div>
          <div style={step(6)} className="rise-in mt-8 flex flex-wrap items-center gap-x-6 gap-y-1 text-[0.9375rem] text-muted short:mt-4">
            <p className="flex items-center gap-2">
              <MapPin aria-hidden className="size-4" /> {contact.location}
            </p>
            <SocialLinks className="-ml-3 sm:ml-0" />
          </div>
        </div>
        <Portrait profile={profile} details className="mx-auto w-[min(100%,20rem)] lg:w-full lg:max-w-[21.5rem] short:max-w-[19rem]" />
      </Container>
    </section>
  );
}
