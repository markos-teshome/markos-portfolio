import { FileText } from 'lucide-react';
import { t } from '@/text';
import { ExperienceChart } from '@/components/common/ExperienceChart';
import { ExperienceList } from '@/components/common/ExperienceList';
import { PageHeader } from '@/components/common/PageHeader';
import { ButtonLink } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { usePortfolio } from '@/context/portfolio-context';
import { usePageSeo } from '@/hooks/useSeo';

export function ExperiencePage() {
  usePageSeo('experience');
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
            className="py-14 md:py-20"
          >
            <h2 id={`${group.id}-title`} className="mb-10 text-heading">
              {group.title}
            </h2>
            <ExperienceList roles={group.roles} />
          </section>
        ))}
        <section aria-labelledby="hire-title" className="border-t border-line pt-14 md:pt-20">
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
