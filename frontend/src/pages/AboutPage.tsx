import { FileText } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { CertificationGallery } from '@/components/common/CertificationGallery';
import { Journey } from '@/components/common/Journey';
import { LeadershipCards } from '@/components/common/LeadershipCards';
import { PageHeader } from '@/components/common/PageHeader';
import { ButtonLink } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { useLanguage, usePortfolio } from '@/context/portfolio-context';
import { useFormat } from '@/hooks/useFormat';
import { usePageSeo } from '@/hooks/useSeo';
import { Services } from '@/sections/Services';
import { hasAsset, PORTRAIT } from '@/utils/assets';

export function AboutPage() {
  usePageSeo('about');
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { list } = useFormat();
  const { profile, contact, education, resumes } = usePortfolio();
  const facts = [
    [t('pages.about.facts.basedIn'), contact.location],
    [t('pages.about.facts.degree'), education.shortDegree],
    [t('pages.about.facts.university'), education.university],
    [t('pages.about.facts.also'), list(profile.identities)],
    [t('pages.about.facts.languages'), list(profile.languages.map((item) => item.name))],
  ];
  const second = profile.aboutImage && hasAsset(profile.aboutImage.src) ? profile.aboutImage : null;
  const portrait = profile.portrait && hasAsset(profile.portrait.src) ? profile.portrait : null;

  return (
    <>
      <PageHeader title={t('pages.about.pageTitle')} intro={profile.about.lead} path="/about" label={t('nav.about')} />

      <section aria-labelledby="story-title" className="border-t border-line bg-surface py-14 md:py-20">
        <Container className="grid gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <div>
            <h2 id="story-title" className="text-heading">
              {t('pages.about.storyTitle')}
            </h2>
            <div className="mt-6 max-w-[42rem] space-y-5 text-lg text-muted">
              {profile.about.long.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
            <div className="mt-10 max-w-[42rem] rounded-2xl bg-brand-faint p-6 md:p-7">
              <h3 className="text-xl">{t('pages.about.ambitionTitle')}</h3>
              <p className="mt-2 text-lg">{profile.ambition}</p>
            </div>
          </div>
          <div className="lg:order-first lg:col-start-2 lg:row-start-1">
            {second ? (
              <figure>
                <img src={second.src} alt={second.alt} className="w-full rounded-2xl border border-line" />
                {second.caption && <figcaption className="mt-2 text-[0.9375rem] text-muted">{second.caption}</figcaption>}
              </figure>
            ) : (
              (portrait || hasAsset(PORTRAIT)) && (
                <img
                  src={portrait?.src ?? PORTRAIT}
                  alt={portrait?.alt ?? t('pages.hero.portraitAlt', { name: profile.fullName })}
                  width={250}
                  height={250}
                  className="size-56 rounded-2xl border border-line object-contain"
                />
              )
            )}
            <p className="mt-6 font-display text-xl font-semibold">{profile.fullName}</p>
            <p lang={language === 'am' ? 'en' : 'am'} className="mt-0.5 text-lg text-brand-text">
              {profile.nativeName}
            </p>
            <dl className="mt-5 divide-y divide-line border-y border-line">
              {facts.map(([label, value]) => (
                <div key={label} className="flex justify-between gap-6 py-3">
                  <dt className="shrink-0 text-muted">{label}</dt>
                  <dd className="text-right font-medium">{value}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-6 flex flex-wrap gap-3">
              {resumes.map((resume) => (
                <ButtonLink key={resume.id} to={resume.path} variant="secondary">
                  <FileText aria-hidden /> {resume.title}
                </ButtonLink>
              ))}
            </div>
          </div>
        </Container>
      </section>

      <section id="journey" aria-labelledby="journey-title" className="py-14 md:py-20">
        <Container>
          <SectionHeading id="journey-title" title={t('pages.about.journeyTitle')} intro={t('pages.about.journeyIntro')} />
          <Journey />
        </Container>
      </section>

      <section id="leadership" aria-labelledby="leadership-title" className="bg-bg-alt py-14 md:py-20">
        <Container>
          <SectionHeading id="leadership-title" title={t('pages.leadership.title')} intro={t('pages.leadership.intro')} />
          <LeadershipCards />
        </Container>
      </section>

      <section id="learning" aria-labelledby="learning-title" className="py-14 md:py-20">
        <Container>
          <SectionHeading id="learning-title" title={t('pages.learning.title')} intro={t('pages.learning.intro')} />
          <CertificationGallery />
        </Container>
      </section>

      <Services />
    </>
  );
}
