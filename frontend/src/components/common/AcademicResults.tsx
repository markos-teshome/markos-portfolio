import { useInView, useReducedMotion } from 'motion/react';
import { useRef, type ReactNode } from 'react';
import { usePortfolio } from '@/context/portfolio-context';
import { t } from '@/text';
import { cn } from '@/utils/cn';

/** Part of a circle, for a result with a known maximum. */
function Dial({ part, drawn, children }: { part: number; drawn: boolean; children: ReactNode }) {
  return (
    <div className="relative size-32 xl:size-36">
      <svg viewBox="0 0 120 120" aria-hidden className="size-full -rotate-90" fill="none" strokeWidth="5">
        <circle cx="60" cy="60" r="54" className="stroke-line" />
        <circle
          cx="60"
          cy="60"
          r="54"
          pathLength={100}
          strokeLinecap="round"
          className="stroke-brand transition-[stroke-dasharray] duration-[900ms] ease-(--ease)"
          strokeDasharray={`${drawn ? part * 100 : 0.01} 100`}
        />
      </svg>
      <span className="absolute inset-0 grid place-items-center text-[2.125rem] font-semibold tracking-[-0.05em]">{children}</span>
    </div>
  );
}

/** One dot for each project in the competition, with ours in gold. */
function Field({ rank, total, drawn }: { rank: number; total: number; drawn: boolean }) {
  return (
    <div className="flex h-32 items-center gap-4 xl:h-36">
      <span className="text-[2.75rem] font-semibold tracking-[-0.05em]">{t('pages.academic.rankValue')}</span>
      <span aria-hidden className="grid grid-cols-[repeat(12,0.3125rem)] gap-[0.3125rem]">
        {Array.from({ length: total }, (_, i) => (
          <span
            key={i}
            className={cn('size-[0.3125rem] rounded-full transition-opacity duration-500', i === rank - 1 ? 'scale-[1.8] bg-gold' : 'bg-line-strong/55', !drawn && 'opacity-0')}
            style={{ transitionDelay: `${i * 5}ms` }}
          />
        ))}
      </span>
    </div>
  );
}

/** The three results of the degree. Each number is also written out, so the drawings are only an addition. */
export function AcademicResults() {
  const { education } = usePortfolio();
  const ref = useRef<HTMLDListElement>(null);
  const reduced = useReducedMotion();
  const seen = useInView(ref, { once: true });
  const drawn = seen || Boolean(reduced);
  const total = Number(/among (\d+)/.exec(education.rank)?.[1]);
  const results = [
    {
      label: t('pages.academic.cgpa'),
      figure: (
        <Dial part={Number(education.cgpa) / 4} drawn={drawn}>
          {education.cgpa}
        </Dial>
      ),
    },
    {
      label: t('pages.academic.exitExam'),
      figure: (
        <Dial part={parseFloat(education.exitExam) / 100} drawn={drawn}>
          {education.exitExam}
        </Dial>
      ),
    },
    // The sentence itself is edited in the dashboard. Without a number in it there is nothing to draw.
    ...(total ? [{ label: t('pages.academic.rank', { total }), figure: <Field rank={2} total={total} drawn={drawn} /> }] : []),
  ];
  return (
    <dl ref={ref} className="flex flex-wrap gap-x-12 gap-y-9 lg:flex-nowrap lg:justify-between lg:gap-x-6">
      {results.map((item) => (
        <div key={item.label} className="flex flex-col">
          <dt className="order-2 mt-4 max-w-[10rem] leading-snug text-muted">{item.label}</dt>
          <dd>{item.figure}</dd>
        </div>
      ))}
    </dl>
  );
}
