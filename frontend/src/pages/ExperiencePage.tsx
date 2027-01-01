import { FileText } from 'lucide-react';
import { CareerTimeline } from '@/components/common/CareerTimeline';
import { ExperienceChart } from '@/components/common/ExperienceChart';
import { PageHeader } from '@/components/common/PageHeader';
import { ButtonLink } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { usePageSeo } from '@/hooks/useSeo';
import { t } from '@/text';

export function ExperiencePage() {
  usePageSeo('experience');
  return (
    <>
      <PageHeader
        title={t('pages.experience.pageTitle')}
        intro={t('pages.experience.pageIntro')}
        path="/experience"
        label={t('nav.experience')}
        light="left"
      >
        <ExperienceChart />
      </PageHeader>
      <Container className="pb-20 pt-6 md:pb-28 md:pt-12">
        <CareerTimeline />
      </Container>
      <section aria-labelledby="hire-title" className="border-t border-line bg-bg-alt py-16 md:py-20">
        <Container className="flex flex-wrap items-end justify-between gap-x-16 gap-y-8">
          <div className="max-w-2xl">
            <h2 id="hire-title" className="text-heading">
              {t('pages.experience.hireTitle')}
            </h2>
            <p className="mt-4 text-lg text-muted">{t('pages.experience.hireText')}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <ButtonLink to="/contact?type=employment#contact-form">{t('actions.getInTouch')}</ButtonLink>
            <ButtonLink to="/resume" variant="secondary">
              <FileText aria-hidden /> {t('actions.engineeringResume')}
            </ButtonLink>
          </div>
        </Container>
      </section>
    </>
  );
}
