import { ImageGallery } from '@/components/common/ImageGallery';
import { PageHeader } from '@/components/common/PageHeader';
import { BulletList } from '@/components/ui/BulletList';
import { ButtonLink } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { Reveal } from '@/components/ui/Reveal';
import { usePortfolio } from '@/context/portfolio-context';
import { useFormat } from '@/hooks/useFormat';
import { useOffscreenPause } from '@/hooks/useOffscreenPause';
import { usePageSeo } from '@/hooks/useSeo';
import { t } from '@/text';

/** Lines that spread from one point, for work that reaches many people. Decoration, not data. */
function Reach() {
  const ref = useOffscreenPause<HTMLDivElement>();
  return (
    <div ref={ref} aria-hidden className="absolute inset-0 overflow-hidden">
      <svg viewBox="0 0 600 420" preserveAspectRatio="xMaxYMid slice" fill="none" className="size-full">
        {Array.from({ length: 13 }, (_, i) => {
          const y = 20 + i * 32;
          const path = `M120 210C300 210 330 ${y} 610 ${y}`;
          return (
            <g key={i}>
              <path d={path} stroke="var(--net-line)" opacity="0.28" />
              {i % 3 === 0 && (
                <path d={path} pathLength={100} className="signal" stroke="var(--accent)" strokeWidth="2.5" strokeLinecap="round" style={{ animationDelay: `${i * -0.7}s` }} />
              )}
            </g>
          );
        })}
        <circle cx="120" cy="210" r="5" fill="var(--accent)" />
      </svg>
    </div>
  );
}

/** The role with a verified figure leads. The others follow as a short editorial list. */
export function LeadershipPage() {
  usePageSeo('leadership');
  const { period } = useFormat();
  const { leadership } = usePortfolio();
  const lead = leadership.find((role) => role.impact);
  const others = leadership.filter((role) => role !== lead);

  return (
    <>
      <PageHeader title={t('pages.leadership.title')} intro={t('pages.leadership.intro')} path="/leadership" label={t('nav.leadership')} />
      {lead?.impact && (
        <section aria-labelledby="lead-title" className="border-y border-line bg-bg-alt">
          <Container className="grid lg:grid-cols-2">
            <div className="relative -mx-5 flex min-h-80 flex-col justify-center overflow-hidden px-5 py-12 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0">
              <div className="absolute inset-0 [mask:linear-gradient(90deg,transparent_30%,#000_85%)]">
                <Reach />
              </div>
              <p className="relative">
                <span className="block text-[clamp(4rem,2rem+8vw,8.5rem)] font-semibold leading-[0.9] tracking-[-0.07em]">{lead.impact.value}</span>
                <span className="mt-4 block max-w-[14rem] text-xl leading-snug">{lead.impact.label}</span>
              </p>
            </div>
            <div className="border-line py-12 md:py-20 lg:border-l lg:pl-16">
              <p className="text-accent-text">{t(`pages.leadership.themes.${lead.theme}`)}</p>
              <h2 id="lead-title" className="mt-2 text-heading">
                {lead.title}
              </h2>
              <p className="mt-2 text-muted">
                {lead.organisation}
                {t('comma')}
                {period(lead.start, lead.end)}
              </p>
              <p className="mt-6 text-lg">{lead.description}</p>
              {lead.activities && <BulletList items={lead.activities} className="mt-5 text-muted" />}
              <ImageGallery images={lead.images ?? []} className="mt-7" />
            </div>
          </Container>
        </section>
      )}
      <section aria-labelledby="others-title" className="section">
        <Container>
          <h2 id="others-title" className="sr-only">
            {t('pages.leadership.others')}
          </h2>
          <ul>
            {others.map((role) => (
              <li key={role.id}>
                <Reveal className="grid gap-x-12 gap-y-3 border-t border-line py-9 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] md:py-12">
                  <div>
                    <p className="text-[0.9375rem] text-accent-text">{t(`pages.leadership.themes.${role.theme}`)}</p>
                    <h3 className="mt-1.5 text-[clamp(1.5rem,1.2rem+1.1vw,2.125rem)] leading-tight tracking-[-0.035em]">{role.organisation}</h3>
                  </div>
                  <div>
                    <p className="text-lg leading-relaxed">{role.description}</p>
                    {role.activities && <BulletList items={role.activities} className="mt-3 text-muted" />}
                    <p className="mt-3 text-[0.9375rem] text-muted">
                      {role.title}
                      {t('comma')}
                      {period(role.start, role.end)}
                    </p>
                    <ImageGallery images={role.images ?? []} className="mt-5" />
                  </div>
                </Reveal>
              </li>
            ))}
          </ul>
          <div className="mt-8 md:mt-14 flex flex-wrap items-center justify-between gap-6 rounded-[22px] bg-brand-faint p-7 md:p-10">
            <p className="max-w-xl text-xl font-medium leading-snug">{t('pages.leadership.ctaText')}</p>
            <ButtonLink to="/contact?type=networking#contact-form">{t('pages.leadership.cta')}</ButtonLink>
          </div>
        </Container>
      </section>
    </>
  );
}
