import { Award } from 'lucide-react';
import { ArrowLink } from '@/components/ui/ArrowLink';
import { ButtonLink } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { Reveal } from '@/components/ui/Reveal';
import { Stressed } from '@/components/ui/Stressed';
import { usePortfolio } from '@/context/portfolio-context';
import { useFormat } from '@/hooks/useFormat';
import { t } from '@/text';

/** The degree beside the awards. Everything else is on the academic page. */
export function AcademicPreview() {
  const { month, period } = useFormat();
  const { education, awards } = usePortfolio();
  return (
    <section id="academic" aria-labelledby="academic-title" className="section border-t border-line">
      <Container className="grid gap-x-20 gap-y-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <Reveal>
          <h2 id="academic-title" className="text-heading">
            <Stressed text={t('pages.academic.title')} />
          </h2>
          <h3 className="mt-8 max-w-[18em] text-2xl leading-snug tracking-[-0.025em]">{education.degree}</h3>
          <p className="mt-2 text-lg text-muted">
            {education.university}
            {t('comma')}
            {period(education.start, education.end)}
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
            <ButtonLink to="/academic">{t('pages.academic.more')}</ButtonLink>
            <ArrowLink to="/academic-cv">{t('actions.academicCv')}</ArrowLink>
          </div>
        </Reveal>
        <Reveal index={1}>
          <ul aria-label={t('pages.academic.awards')} className="space-y-7">
            {awards.slice(0, 3).map((award) => (
              <li key={award.id} className="flex gap-5">
                <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-full border border-gold/45 bg-gold-faint text-gold">
                  <Award className="size-5" strokeWidth={1.75} />
                </span>
                <p className="min-w-0 flex-1 leading-snug">
                  <span className="block text-lg font-semibold">{award.title}</span>
                  <span className="mt-1 block text-muted">{award.description ?? award.organisation}</span>
                  <span className="mt-1 block font-mono text-[0.8125rem] text-muted">{month(award.date)}</span>
                </p>
              </li>
            ))}
          </ul>
        </Reveal>
      </Container>
    </section>
  );
}
