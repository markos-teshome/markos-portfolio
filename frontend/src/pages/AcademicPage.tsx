import { Award, FileText } from 'lucide-react';
import { AcademicResults } from '@/components/common/AcademicResults';
import { Explorations } from '@/components/common/Explorations';
import { FidelTable } from '@/components/common/FidelTable';
import { interestIcon } from '@/components/common/interest-icons';
import { PageHeader } from '@/components/common/PageHeader';
import { ProjectFeature } from '@/components/common/ProjectFeature';
import { ArrowLink } from '@/components/ui/ArrowLink';
import { ButtonLink } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { Reveal } from '@/components/ui/Reveal';
import { Stressed } from '@/components/ui/Stressed';
import { usePortfolio } from '@/context/portfolio-context';
import { useFormat } from '@/hooks/useFormat';
import { usePageSeo } from '@/hooks/useSeo';
import { t } from '@/text';

/** Three parts, kept apart on purpose: what I hold, what I have built, and what I hope to study. */
export function AcademicPage() {
  usePageSeo('academic');
  const { month, period } = useFormat();
  const { education, projects, leadership, awards, research } = usePortfolio();
  const finalProject = projects.find((project) => project.slug === education.finalProjectSlug);
  const parts = [
    ['qualifications', t('pages.academic.qualifications')],
    ['completed', t('pages.academic.completed')],
    ['research', t('pages.academic.directions')],
  ];

  return (
    <>
      <PageHeader title={t('pages.academic.pageTitle')} intro={t('pages.academic.pageIntro')} path="/academic" label={t('nav.academic')}>
        <div className="mt-8 flex flex-wrap gap-3">
          <ButtonLink to="/academic-cv">
            <FileText aria-hidden /> {t('actions.academicCv')}
          </ButtonLink>
          <ButtonLink to="/contact?type=academic#contact-form" variant="secondary">
            {t('pages.academic.collaborate')}
          </ButtonLink>
        </div>
        <nav aria-label={t('pages.academic.parts')} className="mt-14 border-t border-line">
          <ul className="grid sm:grid-cols-3">
            {parts.map(([id, label]) => (
              <li key={id}>
                <a href={`#${id}`} className="-mt-px flex min-h-14 items-center border-t border-transparent font-medium text-muted transition-colors duration-200 hover:border-accent hover:text-ink">
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </PageHeader>

      <section id="qualifications" aria-labelledby="qualifications-title" className="border-y border-line bg-bg-alt py-16 md:py-24">
        <Container className="grid gap-x-20 gap-y-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.45fr)]">
          <Reveal>
            <h2 id="qualifications-title" className="font-mono text-[0.8125rem] font-normal tracking-normal text-accent-text">
              {t('pages.academic.qualifications')}
            </h2>
            <h3 className="mt-4 text-[clamp(1.75rem,1.3rem+1.5vw,2.5rem)] leading-[1.12] tracking-[-0.035em]">{education.degree}</h3>
            <p className="mt-5 text-lg font-medium">{education.university}</p>
            <p className="text-muted">
              {education.institute}
              {t('comma')}
              {education.faculty}
            </p>
            <p className="mt-2 font-mono text-[0.8125rem] text-muted">{period(education.start, education.end)}</p>
          </Reveal>
          <div>
            <AcademicResults />
            <h3 className="mt-14 text-lg">{t('pages.academic.coursework')}</h3>
            <ul className="mt-3 flex flex-wrap gap-2">
              {education.coursework.map((subject) => (
                <li key={subject} className="rounded-lg border border-line bg-surface px-3.5 py-1.5 text-[0.9375rem]">
                  {subject}
                </li>
              ))}
            </ul>
          </div>
        </Container>
      </section>

      <section id="completed" aria-labelledby="completed-title" className="section">
        <Container>
          <Reveal className="mb-10 max-w-3xl md:mb-12">
            <h2 id="completed-title" className="text-heading">
              {t('pages.academic.completed')}
            </h2>
            <p className="mt-3 text-lg text-muted">{t('pages.academic.finalProjectText')}</p>
          </Reveal>
          {finalProject && (
            <Reveal>
              <ProjectFeature project={finalProject} />
            </Reveal>
          )}
          <Reveal className="mt-14">
            <h3 className="mb-5 text-xl">{t('pages.research.explorations')}</h3>
            <Explorations />
          </Reveal>
        </Container>
      </section>

      <section id="research" aria-labelledby="research-title" className="section relative isolate overflow-hidden border-y border-line bg-bg-alt">
        <div aria-hidden className="grid-lines absolute inset-0 -z-10 [mask:linear-gradient(115deg,#000,transparent_60%)]" />
        <Container>
          <Reveal className="grid items-end gap-x-16 gap-y-6 lg:grid-cols-2">
            <h2 id="research-title" className="text-title">
              <Stressed text={t('pages.research.title')} />
            </h2>
            <div>
              <p className="text-lg">{research.statement}</p>
              <p className="mt-3 text-muted">{t('pages.research.futureNote')}</p>
            </div>
          </Reveal>
          <ul className="mt-14 grid gap-x-16 gap-y-12 md:mt-20 md:grid-cols-2 lg:grid-cols-3">
            {research.interests.map((interest, i) => {
              const Icon = interestIcon(interest.id);
              return (
                <li key={interest.id}>
                  <Reveal index={i % 3}>
                    <Icon aria-hidden className="size-8 text-accent-text" strokeWidth={1.4} />
                    <h3 className="mt-5 text-xl leading-snug tracking-[-0.02em]">{interest.title}</h3>
                    <p className="mt-2 text-muted">{interest.description}</p>
                  </Reveal>
                </li>
              );
            })}
          </ul>
          <Reveal className="mt-16 border-t border-line pt-12 md:mt-24 md:pt-16">
            <FidelTable />
          </Reveal>
        </Container>
      </section>

      <Container className="py-20 md:py-28">
        <Reveal className="mx-auto max-w-4xl">
          <h2 className="font-mono text-[0.8125rem] font-normal tracking-normal text-accent-text">{t('pages.academic.ambition')}</h2>
          <p className="mt-5 font-serif text-[clamp(1.625rem,1.2rem+1.7vw,2.5rem)] italic leading-[1.22]">{education.ambition}</p>
        </Reveal>
        <section aria-labelledby="recognition-title" className="mt-20 grid gap-x-16 gap-y-10 border-t border-line pt-12 md:mt-28 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_minmax(0,1.2fr)]">
          <h2 id="recognition-title" className="text-2xl">
            {t('pages.academic.recognition')}
          </h2>
          <div>
            <ul className="space-y-4">
              {awards.map((award) => (
                <li key={award.id} className="flex gap-3 leading-snug">
                  <Award aria-hidden className="mt-0.5 size-5 shrink-0 text-gold" strokeWidth={1.75} />
                  <p>
                    <span className="font-medium">{award.title}</span>
                    <span className="block text-[0.9375rem] text-muted">
                      {award.organisation}
                      {t('comma')}
                      {month(award.date)}
                    </span>
                  </p>
                </li>
              ))}
            </ul>
            <ArrowLink to="/credentials" className="mt-4">
              {t('pages.academic.credentialsMore')}
            </ArrowLink>
          </div>
          <div>
            <ul className="space-y-4">
              {leadership.slice(0, 3).map((role) => (
                <li key={role.id} className="leading-snug">
                  <p className="font-medium">{role.title}</p>
                  <p className="text-[0.9375rem] text-muted">{role.organisation}</p>
                </li>
              ))}
            </ul>
            <ArrowLink to="/leadership" className="mt-4">
              {t('pages.academic.leadershipMore')}
            </ArrowLink>
          </div>
        </section>
      </Container>
    </>
  );
}
