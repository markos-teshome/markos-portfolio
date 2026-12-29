import { useTranslation } from 'react-i18next';
import { AwardList } from '@/components/common/AwardList';
import { ArrowLink } from '@/components/ui/ArrowLink';
import { Container } from '@/components/ui/Container';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { usePortfolio } from '@/context/portfolio-context';
import { useFormat } from '@/hooks/useFormat';

/** Awards beside the featured leadership roles, for the homepage. */
export function Recognition() {
  const { t } = useTranslation();
  const { period } = useFormat();
  const { leadership } = usePortfolio();
  return (
    <section id="recognition" aria-labelledby="recognition-title" className="py-16 md:py-24">
      <Container>
        <SectionHeading
          id="recognition-title"
          title={t('pages.recognition.title')}
          action={<ArrowLink to="/about#leadership">{t('pages.recognition.more')}</ArrowLink>}
        />
        <div className="grid items-start gap-x-14 gap-y-12 lg:grid-cols-2">
          <div>
            <h3 className="mb-4 text-2xl">{t('pages.recognition.awards')}</h3>
            <AwardList headingLevel="h4" />
          </div>
          <div>
            <h3 className="mb-4 text-2xl">{t('pages.recognition.leadership')}</h3>
            <ul className="divide-y divide-line border-y border-line">
              {leadership
                .filter((role) => role.featured)
                .map((role) => (
                  <li key={role.id} className="py-4">
                    <h4 className="font-sans text-lg font-semibold leading-snug">{role.title}</h4>
                    <p className="text-muted">
                      {role.organisation}. {period(role.start, role.end)}
                    </p>
                    {role.impact && (
                      <p className="mt-1">
                        <strong className="font-semibold text-brand-text">{role.impact.value}</strong> {role.impact.label}
                      </p>
                    )}
                  </li>
                ))}
            </ul>
          </div>
        </div>
      </Container>
    </section>
  );
}
