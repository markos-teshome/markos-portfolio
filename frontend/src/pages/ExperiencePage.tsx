import { FileText } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ExperienceChart } from '@/components/common/ExperienceChart';
import { ExperienceList } from '@/components/common/ExperienceList';
import { PageHeader } from '@/components/common/PageHeader';
import { ButtonLink } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { usePortfolio } from '@/context/portfolio-context';
import { usePageSeo } from '@/hooks/useSeo';

export function ExperiencePage() {
  usePageSeo('experience');
  const { t } = useTranslation();
  const { experience } = usePortfolio();
  const groups = [
    { id: 'software', title: t('pages.experience.software'), roles: experience.filter((role) => !role.nonTechnical) },
    { id: 'other', title: t('pages.experience.other'), roles: experience.filter((role) => role.nonTechnical) },
  ].filter((group) => group.roles.length > 0);

  return (
    <>
      <PageHeader
        title={t('pages.experience.pageTitle')}
        intro={t('pages.experience.pageIntro')}
        path="/experience"
        label={t('nav.experience')}
      />
      <Container className="pb-16 md:pb-24">
        <ExperienceChart />
        {groups.map((group) => (
          <section
            key={group.id}
            aria-labelledby={`${group.id}-title`}
            className="grid gap-x-14 gap-y-8 border-line py-12 md:py-16 lg:grid-cols-[17rem_minmax(0,1fr)] [&+section]:border-t"
          >
            <h2 id={`${group.id}-title`} className="text-2xl md:text-3xl">
              {group.title}
            </h2>
            <ExperienceList roles={group.roles} />
          </section>
        ))}
        <section aria-labelledby="hire-title" className="rounded-[28px] bg-brand-faint p-7 md:p-12">
          <h2 id="hire-title" className="text-heading">
            {t('pages.experience.hireTitle')}
          </h2>
          <p className="mt-3 max-w-2xl text-lg text-muted">{t('pages.experience.hireText')}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <ButtonLink to="/contact?type=employment#contact-form">{t('actions.getInTouch')}</ButtonLink>
            <ButtonLink to="/resume" variant="secondary">
              <FileText aria-hidden /> {t('actions.engineeringResume')}
            </ButtonLink>
          </div>
        </section>
      </Container>
    </>
  );
}
