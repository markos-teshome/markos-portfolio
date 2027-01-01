import { useInView, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { usePortfolio } from '@/context/portfolio-context';
import { t } from '@/text';
import { cn } from '@/utils/cn';

const DURATION = 900;

/** Counts up to a figure such as "3.85" or "12,000+" once it is seen. Readers and tests always get the real value. */
function Figure({ value }: { value: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();
  const seen = useInView(ref, { once: true, margin: '0px 0px -10% 0px' });
  const [part, setPart] = useState(0);
  const match = /^([\d,.]+)(.*)$/.exec(value);
  const target = match ? Number(match[1].replaceAll(',', '')) : 0;
  const decimals = match?.[1].split('.')[1]?.length ?? 0;
  const counts = !reduced && target > 2;

  useEffect(() => {
    if (!counts || !seen) return;
    let frame = 0;
    const start = performance.now();
    const step = (now: number) => {
      const passed = Math.min(1, (now - start) / DURATION);
      setPart(1 - (1 - passed) ** 4);
      if (passed < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [counts, seen]);

  if (!match || !counts) return value;
  const shown = (target * part).toLocaleString('en', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  // The real value holds the space, so nothing moves while it counts.
  return (
    <span ref={ref} className="relative inline-block tabular-nums">
      <span className={cn(part < 1 && 'opacity-0')}>{value}</span>
      {part < 1 && (
        <span aria-hidden className="absolute inset-0 whitespace-nowrap">
          {shown + match[2]}
        </span>
      )}
    </span>
  );
}

/** Results in large figures, each with what it means. */
export function Highlights({ limit, compact, className }: { limit?: number; compact?: boolean; className?: string }) {
  const { highlights } = usePortfolio();
  return (
    <dl aria-label={t('pages.highlights.title')} className={cn('grid gap-x-12 gap-y-9 sm:grid-cols-3', className)}>
      {highlights.slice(0, limit).map((item) => (
        <div key={item.id} className="flex flex-col">
          <dt className="order-2 mt-3 max-w-[15rem] leading-snug text-muted">{item.label}</dt>
          <dd
            className={cn(
              'whitespace-nowrap font-semibold leading-none tracking-[-0.05em]',
              compact ? 'text-[2.75rem] sm:text-[2.25rem] xl:text-[2.75rem]' : 'text-[clamp(2.75rem,2rem+2.2vw,4rem)]',
            )}
          >
            <Figure value={item.value} />
            {item.suffix && <span className="text-[0.4em] font-medium tracking-tight text-muted">{item.suffix}</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}
