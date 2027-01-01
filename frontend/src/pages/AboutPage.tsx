import { ArrowRight, ChevronDown } from 'lucide-react';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { Portrait } from '@/components/common/Portrait';
import { Backdrop } from '@/components/ui/Backdrop';
import { ButtonLink } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { Reveal } from '@/components/ui/Reveal';
import { Stressed } from '@/components/ui/Stressed';
import { usePortfolio } from '@/context/portfolio-context';
import { useFormat } from '@/hooks/useFormat';
import { usePageSeo } from '@/hooks/useSeo';
import { Highlights } from '@/sections/Highlights';
import { t } from '@/text';
import { hasAsset } from '@/utils/assets';

/** A short editorial page: one headline, one photo, a biography of about a hundred words and three results. */
export function AboutPage() {
  usePageSeo('about');
  const { list } = useFormat();
  const { profile, contact } = usePortfolio();
  const [opening, ...paragraphs] = profile.about.short;
  const photo = profile.aboutImage && hasAsset(profile.aboutImage.src) ? profile.aboutImage : null;

  return (
    <>
      <div className="page-top">
        <Backdrop side="left" />
        <Container className="pb-20 pt-6 md:pb-28 md:pt-10">
          <Breadcrumbs items={[{ label: t('nav.about'), path: '/about' }]} />
          <h1 className="rise-in mt-8 max-w-[11em] text-[clamp(2.625rem,1.3rem+5vw,6rem)] leading-[0.98] tracking-[-0.05em] md:mt-14">
            <Stressed text={profile.about.lead} />
          </h1>
          <div className="mt-12 grid items-start gap-x-20 gap-y-12 md:mt-20 md:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
            <div className="max-w-[22rem] md:sticky md:top-28">
              {photo ? (
                <figure>
                  <img src={photo.src} alt={photo.alt} className="w-full rounded-[26px] border border-line shadow-lift" />
                  {photo.caption && <figcaption className="mt-3 text-[0.9375rem] text-muted">{photo.caption}</figcaption>}
                </figure>
              ) : (
                <Portrait profile={profile} />
              )}
              <p className="mt-5 text-[0.9375rem] text-muted">
                {contact.location}
                <br />
                {t('pages.about.languages')}: {list(profile.languages.map((item) => item.name))}
              </p>
            </div>
            <div className="rise-in max-w-[40rem]" style={{ '--i': 2 } as React.CSSProperties}>
              <p className="text-[clamp(1.375rem,1.15rem+0.9vw,1.875rem)] font-medium leading-[1.38] tracking-[-0.02em]">{opening}</p>
              <div className="mt-7 space-y-5 text-lg text-muted">
                {paragraphs.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>
              <ButtonLink to="/contact" className="mt-9 hover:[&_svg]:translate-x-1">
                {t('pages.about.cta')} <ArrowRight aria-hidden />
              </ButtonLink>
            </div>
          </div>
        </Container>
      </div>

      <section aria-label={t('pages.highlights.title')} className="border-y border-line bg-bg-alt py-16 md:py-24">
        <Container>
          <Highlights limit={3} />
        </Container>
      </section>

      <Container className="py-20 md:py-32">
        <Reveal className="mx-auto max-w-4xl text-center">
          <h2 className="font-mono text-[0.8125rem] font-normal tracking-normal text-accent-text">{t('pages.about.ambitionTitle')}</h2>
          <p className="mt-6 font-serif text-[clamp(1.875rem,1.3rem+2.4vw,3.375rem)] italic leading-[1.15] tracking-[-0.015em]">{profile.ambition}</p>
        </Reveal>
        {profile.about.long.length > 0 && (
          <details className="details group/details mx-auto mt-16 max-w-[42rem] border-t border-line">
            <summary className="flex min-h-16 items-center justify-between gap-4 text-lg font-medium hover:text-brand-text">
              {t('pages.about.longer')}
              <ChevronDown aria-hidden className="size-5 transition-transform duration-200 group-open/details:rotate-180" />
            </summary>
            <div className="space-y-4 pb-6 text-muted">
              {profile.about.long.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          </details>
        )}
      </Container>
    </>
  );
}
