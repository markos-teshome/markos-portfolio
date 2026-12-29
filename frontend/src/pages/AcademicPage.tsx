import { FileText } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { AcademicSummary } from '@/components/common/AcademicSummary';
import { AwardList } from '@/components/common/AwardList';
import { PageHeader } from '@/components/common/PageHeader';
import { ProjectCard } from '@/components/common/ProjectCard';
import { ArrowLink } from '@/components/ui/ArrowLink';
import { ButtonLink } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { usePortfolio } from '@/context/portfolio-context';
import { useFormat } from '@/hooks/useFormat';
import { usePageSeo } from '@/hooks/useSeo';
import { Research } from '@/sections/Research';

export function AcademicPage() {
  usePageSeo('academic');
  const { t } = useTranslation();
  const { period } = useFormat();
  const { education, projects, leadership } = usePortfolio();
  const finalProject = projects.find((project) => project.slug === education.finalProjectSlug);

  return (
    <>
      <PageHeader
        title={t('pages.academic.pageTitle')}
        intro={t('pages.academic.pageIntro')}
        path="/academic"
        label={t('nav.academic')}
      >
        <div className="mt-7 flex flex-wrap gap-3">
          <ButtonLink to="/academic-cv">
            <FileText aria-hidden /> {t('actions.academicCv')}
          </ButtonLink>
          <ButtonLink to="/contact?type=academic#contact-form" variant="secondary">
            {t('pages.academic.collaborate')}
          </ButtonLink>
        </div>
        <div className="mt-10">
          <AcademicSummary headingLevel="h2" />
        </div>
      </PageHeader>

      <Container className="pb-16 md:pb-24">
        <section aria-labelledby="subjects-title" className="grid gap-x-14 gap-y-5 py-10 md:py-14 lg:grid-cols-[17rem_minmax(0,1fr)]">
          <h2 id="subjects-title" className="text-2xl md:text-3xl">
            {t('pages.academic.coursework')}
          </h2>
          <ul className="flex flex-wrap content-start gap-2.5">
            {education.coursework.map((subject) => (
              <li key={subject} className="rounded-full border border-line bg-surface px-4 py-2 font-medium leading-snug">
                {subject}
              </li>
            ))}
          </ul>
        </section>

        {finalProject && (
          <section aria-labelledby="final-title">
            <h2 id="final-title" className="text-heading">
              {t('pages.academic.finalProject')}
            </h2>
            <p className="mb-7 mt-3 max-w-2xl text-lg text-muted">{t('pages.academic.finalProjectText')}</p>
            <ProjectCard project={finalProject} layout="wide" />
          </section>
        )}
      </Container>

      <Research />

      <Container className="grid gap-x-14 gap-y-14 py-16 md:py-24 lg:grid-cols-2">
        <section id="awards" aria-labelledby="academic-awards">
          <h2 id="academic-awards" className="mb-6 text-heading">
            {t('pages.academic.awards')}
          </h2>
          <AwardList />
        </section>
        <section aria-labelledby="academic-leadership">
          <h2 id="academic-leadership" className="mb-6 text-heading">
            {t('pages.academic.leadership')}
          </h2>
          <ul className="divide-y divide-line border-y border-line">
            {leadership.map((role) => (
              <li key={role.id} className="py-3.5">
                <p className="font-medium leading-snug">{role.title}</p>
                <p className="text-[0.9375rem] text-muted">
                  {role.organisation}. {period(role.start, role.end)}
                </p>
              </li>
            ))}
          </ul>
          <ArrowLink to="/about#leadership" className="mt-3">
            {t('pages.academic.leadershipMore')}
          </ArrowLink>
        </section>
        <section aria-labelledby="ambition-title" className="rounded-[28px] bg-brand-faint p-7 md:p-12 lg:col-span-2">
          <h2 id="ambition-title" className="text-2xl md:text-3xl">
            {t('pages.academic.ambition')}
          </h2>
          <p className="mt-4 max-w-4xl text-lead">{education.ambition}</p>
        </section>
      </Container>
    </>
  );
}
