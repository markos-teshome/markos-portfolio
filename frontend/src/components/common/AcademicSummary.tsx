import { useTranslation } from 'react-i18next';
import { usePortfolio } from '@/context/portfolio-context';
import { useFormat } from '@/hooks/useFormat';
import { cn } from '@/utils/cn';

/** The degree and its three results. Heading level follows the surrounding page. */
export function AcademicSummary({ headingLevel: Heading = 'h3' }: { headingLevel?: 'h2' | 'h3' }) {
  const { t } = useTranslation();
  const { period } = useFormat();
  const { education } = usePortfolio();
  const results = [
    { value: education.cgpa, label: t('pages.academic.cgpa') },
    { value: education.exitExam, label: t('pages.academic.exitExam') },
    { value: t('pages.academic.rankValue'), label: t('pages.academic.rank'), award: true },
  ];
  return (
    <div className="card grid gap-8 p-6 md:p-9 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:gap-14">
      <div>
        <Heading className="text-lead">{education.degree}</Heading>
        <p className="mt-3 text-lg font-medium">{education.university}</p>
        <p className="text-muted">
          {education.institute}
          {t('comma')}
          {education.faculty}
        </p>
        <p className="mt-2 text-muted">{period(education.start, education.end)}</p>
      </div>
      <dl className="grid grid-cols-3 gap-4 sm:gap-10">
        {results.map((item) => (
          <div key={item.label} className="flex max-w-[9.5rem] flex-col">
            <dt className="order-2 mt-2 text-sm leading-snug text-muted sm:text-[0.9375rem]">{item.label}</dt>
            <dd
              className={cn(
                'font-display text-4xl font-semibold leading-none tracking-tight sm:text-5xl lg:text-6xl',
                item.award && 'text-award',
              )}
            >
              {item.value}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
