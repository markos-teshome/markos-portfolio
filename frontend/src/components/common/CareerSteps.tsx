import * as m from 'motion/react-m';
import { useReducedMotion } from 'motion/react';
import { usePortfolio } from '@/context/portfolio-context';
import { useFormat } from '@/hooks/useFormat';
import { t } from '@/text';
import { cn } from '@/utils/cn';
import { monthIndex } from '@/utils/format';

/** Study and software roles as a few dated steps, read from the same records as the Experience page. */
export function CareerSteps() {
  const { month } = useFormat();
  const reduced = useReducedMotion();
  const { education, experience } = usePortfolio();
  const steps = [
    { date: education.start, title: t('pages.about.stepStudy'), detail: education.university, study: true },
    { date: education.end, title: t('pages.about.stepGraduated'), detail: education.shortDegree, study: true },
    ...experience
      .filter((role) => !role.nonTechnical)
      .map((role) => ({ date: role.start, title: role.role, detail: role.organisation, study: false })),
  ]
    .sort((a, b) => monthIndex(a.date) - monthIndex(b.date))
    .slice(-5);

  return (
    <div className="relative">
      <m.div
        aria-hidden
        className="absolute left-0 right-0 top-[5px] hidden h-px origin-left bg-(image:--spectrum) md:block"
        initial={reduced ? false : { scaleX: 0 }}
        whileInView={{ scaleX: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 1, ease: [0.22, 0.8, 0.3, 1] }}
      />
      <ol
        aria-label={t('pages.about.stepsLabel')}
        className="grid gap-y-6 border-l border-line pl-6 md:grid-flow-col md:auto-cols-fr md:gap-x-8 md:border-0 md:pl-0"
      >
        {steps.map((step) => (
          <li key={step.date + step.title + step.detail} className="relative md:pt-7">
            <span
              aria-hidden
              className={cn(
                'absolute -left-[1.85rem] top-2 size-[11px] rounded-full border-2 border-brand md:left-0 md:top-0',
                step.study ? 'bg-brand' : 'bg-bg',
              )}
            />
            <p className="font-mono text-sm text-muted">{month(step.date)}</p>
            <p className="mt-1 font-medium leading-snug">{step.title}</p>
            <p className="text-[0.9375rem] leading-snug text-muted">{step.detail}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
