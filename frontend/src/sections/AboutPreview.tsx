import { CareerSteps } from '@/components/common/CareerSteps';
import { ArrowLink } from '@/components/ui/ArrowLink';
import { Container } from '@/components/ui/Container';
import { Reveal } from '@/components/ui/Reveal';
import { usePortfolio } from '@/context/portfolio-context';
import { t } from '@/text';
import { hasAsset } from '@/utils/assets';
import { cn } from '@/utils/cn';

/** Heading and paragraphs are the "About" fields of the profile in the dashboard. */
export function AboutPreview() {
  const { profile } = usePortfolio();
  const photo = profile.aboutImage && hasAsset(profile.aboutImage.src) ? profile.aboutImage : null;
  const sentences = profile.about.lead.match(/[^.]+\.?/g) ?? [profile.about.lead];
  return (
    <section id="about" aria-labelledby="about-title" className="py-20 md:py-28">
      <Container>
        <div className="grid gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
          <Reveal>
            <h2 id="about-title" className="text-heading">
              {sentences.map((sentence, i) => (
                <span key={sentence} className={cn('block', i > 0 && 'text-brand-text')}>
                  {sentence.trim()}{' '}
                </span>
              ))}
            </h2>
            {photo && (
              <img src={photo.src} alt={photo.alt} loading="lazy" className="mt-8 w-full max-w-md rounded-[14px] border border-line" />
            )}
          </Reveal>
          <Reveal index={1} className="space-y-5 text-lg text-muted lg:pt-2">
            {profile.about.short.map((paragraph, i) => (
              <p key={paragraph} className={i === 0 ? 'text-xl leading-relaxed text-ink' : undefined}>
                {paragraph}
              </p>
            ))}
            <ArrowLink to="/about">{t('pages.about.more')}</ArrowLink>
          </Reveal>
        </div>
        <div className="mt-14 md:mt-20">
          <CareerSteps />
        </div>
      </Container>
    </section>
  );
}
