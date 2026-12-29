import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { AcademicSummary } from '@/components/common/AcademicSummary';
import { FidelTable } from '@/components/common/FidelTable';
import { ArrowLink } from '@/components/ui/ArrowLink';
import { Container } from '@/components/ui/Container';
import { usePortfolio } from '@/context/portfolio-context';

/** `compact` is the homepage version: the degree results, with interests by title only. */
export function Research({ compact = false }: { compact?: boolean }) {
  const { t } = useTranslation();
  const { research } = usePortfolio();
  return (
    <section id="research" aria-labelledby="research-title" className="bg-band py-16 md:py-24">
      <Container>
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
          <h2 id="research-title" className="max-w-2xl text-heading">
            {t(compact ? 'pages.academic.title' : 'pages.research.title')}
          </h2>
          {compact && <ArrowLink to="/academic">{t('pages.academic.more')}</ArrowLink>}
        </div>
        {compact && (
          <div className="mt-8">
            <AcademicSummary />
          </div>
        )}

        <div className="mt-10 grid items-start gap-x-14 gap-y-10 lg:grid-cols-2">
          <div>
            {compact && <h3 className="mb-3 text-2xl">{t('pages.research.title')}</h3>}
            <p className="text-lg text-muted">{research.statement}</p>
            {compact ? (
              <div className="mt-7">
                <FidelTable />
              </div>
            ) : (
              <p className="mt-4 text-muted">{t('pages.research.futureNote')}</p>
            )}
          </div>
          {compact ? (
            <div>
              <ul className="space-y-3">
                {research.interests.map((interest) => (
                  <li key={interest.id} className="rounded-2xl bg-band-cell px-5 py-4 font-medium leading-snug">
                    {interest.title}
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-[0.9375rem] text-muted">{t('pages.research.futureNote')}</p>
            </div>
          ) : (
            <FidelTable />
          )}
        </div>

        {!compact && (
          <>
            <ul className="mt-12 grid gap-5 md:grid-cols-2">
              {research.interests.map((interest) => (
                <li key={interest.id} className="rounded-2xl bg-band-cell p-6 md:p-7">
                  <h3 className="text-xl leading-snug">{interest.title}</h3>
                  <p className="mt-2 text-muted">{interest.description}</p>
                </li>
              ))}
            </ul>
            <h3 className="mt-12 text-2xl">{t('pages.research.explorations')}</h3>
            <ul className="mt-4 divide-y divide-band-line border-y border-band-line">
              {research.explorations.map((item) => (
                <li key={item.id} className="grid gap-x-8 gap-y-1 py-4 md:grid-cols-[1fr_1fr_auto] md:items-baseline">
                  <p className="text-lg font-medium">{item.title}</p>
                  <p className="text-muted">{item.description}</p>
                  <p className="md:min-w-24 md:text-right">
                    {item.projectSlug && (
                      <Link to={`/projects/${item.projectSlug}`} className="inline-flex min-h-8 items-center text-brand-text">
                        <span className="link">{t('pages.research.caseStudy')}</span>
                        <span className="sr-only">: {item.title}</span>
                      </Link>
                    )}
                  </p>
                </li>
              ))}
            </ul>
          </>
        )}
      </Container>
    </section>
  );
}
