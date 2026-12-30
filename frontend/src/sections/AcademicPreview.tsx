import { Award } from 'lucide-react';
import { Link } from 'react-router';
import { ArrowLink } from '@/components/ui/ArrowLink';
import { Container } from '@/components/ui/Container';
import { Reveal } from '@/components/ui/Reveal';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { usePortfolio } from '@/context/portfolio-context';
import { useFormat } from '@/hooks/useFormat';
import { t } from '@/text';

/** The degree and research interests, then the strongest awards and leadership roles. Details are on other pages. */
export function AcademicPreview() {
  const { month, period } = useFormat();
  const { education, research, awards, leadership, projects } = usePortfolio();
  return (
    <section id="academic" aria-labelledby="academic-title" className="py-20 md:py-28">
      <Container>
        <SectionHeading
          id="academic-title"
          title={t('pages.academic.title')}
          action={<ArrowLink to="/academic">{t('pages.academic.more')}</ArrowLink>}
        />
        <Reveal className="grid gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
          <div>
            <h3 className="text-lead">{education.degree}</h3>
            <p className="mt-3 text-lg font-medium">{education.university}</p>
            <p className="text-muted">{period(education.start, education.end)}</p>
            <dl className="mt-6 grid max-w-md grid-cols-2 gap-6 border-t border-line pt-5">
              <div className="flex flex-col">
                <dt className="order-2 text-[0.9375rem] text-muted">{t('pages.academic.cgpaShort')}</dt>
                <dd className="font-display text-3xl font-semibold tracking-tight">{education.cgpa}</dd>
              </div>
              <div className="flex flex-col">
                <dt className="order-2 text-[0.9375rem] text-muted">{t('pages.academic.exitExamLong')}</dt>
                <dd className="font-display text-3xl font-semibold tracking-tight">{education.exitExam}</dd>
              </div>
            </dl>
          </div>
          <div>
            <h3 className="text-2xl">{t('pages.research.title')}</h3>
            <ul className="mt-3">
              {research.interests.map((interest) => (
                <li key={interest.id} className="border-b border-line py-3 text-lg leading-snug">
                  {interest.title}
                </li>
              ))}
            </ul>
            <p className="mt-4 text-[0.9375rem] text-muted">{t('pages.research.futureNote')}</p>
          </div>
        </Reveal>

        <div className="mt-16 grid gap-x-16 gap-y-14 md:mt-20 lg:grid-cols-2">
          <Reveal>
            <h3 className="text-2xl">{t('pages.recognition.awards')}</h3>
            <ul className="mt-4">
              {awards.slice(0, 3).map((award) => {
                const project = projects.find((item) => item.slug === award.relatedProject);
                return (
                  <li key={award.id} className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-3 border-t border-line py-4">
                    <Award aria-hidden className="mt-0.5 size-6 text-award" strokeWidth={1.6} />
                    <div>
                      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                        <h4 className="font-sans text-lg font-semibold leading-snug">{award.title}</h4>
                        <p className="font-mono text-sm text-award">{month(award.date)}</p>
                      </div>
                      <p className="text-muted">{award.organisation}</p>
                      {project && (
                        <Link to={`/projects/${project.slug}`} className="inline-flex min-h-9 items-center text-brand-text">
                          <span className="link">{project.shortTitle ?? project.title}</span>
                        </Link>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
            <ArrowLink to="/academic#awards">{t('pages.recognition.moreAwards')}</ArrowLink>
          </Reveal>
          <Reveal index={1}>
            <h3 className="text-2xl">{t('pages.recognition.leadership')}</h3>
            <ul className="mt-4">
              {leadership
                .filter((role) => role.featured)
                .slice(0, 3)
                .map((role) => (
                  <li key={role.id} className="border-t border-line py-4">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                      <h4 className="font-sans text-lg font-semibold leading-snug">{role.title}</h4>
                      <p className="font-mono text-sm text-muted">{period(role.start, role.end)}</p>
                    </div>
                    <p className="text-muted">{role.organisation}</p>
                  </li>
                ))}
            </ul>
            <ArrowLink to="/about#leadership">{t('pages.recognition.more')}</ArrowLink>
          </Reveal>
        </div>
      </Container>
    </section>
  );
}
