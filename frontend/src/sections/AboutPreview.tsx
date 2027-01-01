import { ArrowLink } from '@/components/ui/ArrowLink';
import { Container } from '@/components/ui/Container';
import { Reveal } from '@/components/ui/Reveal';
import { Stressed } from '@/components/ui/Stressed';
import { usePortfolio } from '@/context/portfolio-context';
import { t } from '@/text';
import { Highlights } from './Highlights';

/** One large sentence, two short paragraphs and three results. The rest is on the About page. */
export function AboutPreview() {
  const { profile } = usePortfolio();
  return (
    <section id="about" aria-labelledby="about-title" className="section border-t border-line">
      <Container>
        <Reveal>
          <h2 id="about-title" className="max-w-[17em] text-[clamp(2.125rem,1.4rem+2.6vw,4rem)] leading-[1.06] tracking-[-0.04em]">
            <Stressed text={profile.headline} />
          </h2>
        </Reveal>
        <div className="mt-12 grid gap-x-16 gap-y-14 md:mt-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]">
          <Reveal className="space-y-4 text-lg text-muted">
            {profile.about.short.slice(0, 2).map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
            <ArrowLink to="/about">{t('pages.about.more')}</ArrowLink>
          </Reveal>
          <Reveal index={1} className="lg:border-l lg:border-line lg:pl-12">
            <Highlights limit={3} compact className="sm:gap-x-6" />
          </Reveal>
        </div>
      </Container>
    </section>
  );
}
