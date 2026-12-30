import { usePortfolio } from '@/context/portfolio-context';
import { useFormat } from '@/hooks/useFormat';
import { currentMonthIndex, monthIndex } from '@/utils/format';
import type { Experience } from '@/types/content';

const endOf = (role: Experience) => (role.end ? monthIndex(role.end, 'end') : currentMonthIndex());

/**
 * Roles on a shared time axis, because several overlapped. Decorative for screen
 * readers: every date is in the list that follows.
 */
export function ExperienceChart() {
  const { month } = useFormat();
  const { experience } = usePortfolio();
  const start = Math.min(...experience.map((role) => monthIndex(role.start)));
  const end = Math.max(...experience.map(endOf)) + 1;
  const span = end - start;
  const chronological = [...experience].reverse();
  const step = span > 24 ? 6 : 3;
  const ticks = Array.from({ length: Math.ceil(span / step) }, (_, i) => start + i * step);

  return (
    <figure aria-hidden className="hidden border-t border-line pt-7 md:block">
      <div className="border-b border-line pb-3">
        {chronological.map((role) => {
          const from = monthIndex(role.start) - start;
          const length = endOf(role) - monthIndex(role.start) + 1;
          return (
            <div key={role.id} className="grid grid-cols-[13rem_1fr] items-center gap-6 py-2">
              <span className="text-[0.9375rem] leading-tight">{role.organisation}</span>
              <span className="relative h-5">
                <span
                  className="absolute inset-y-0 rounded-md"
                  style={{ background: role.nonTechnical ? 'var(--accent)' : 'var(--brand-solid)', left: `${(from / span) * 100}%`, width: `${(length / span) * 100}%` }}
                />
              </span>
            </div>
          );
        })}
      </div>
      <div className="grid grid-cols-[13rem_1fr] gap-6 pt-2">
        <span />
        <span className="relative h-6 font-mono text-sm text-muted">
          {ticks.map((tick) => (
            <span
              key={tick}
              className="absolute whitespace-nowrap"
              // The final label would overflow, so it is aligned to the end of the axis.
              style={end - tick < 3 ? { right: 0 } : { left: `${((tick - start) / span) * 100}%` }}
            >
              {month(`${Math.floor(tick / 12)}-${String((tick % 12) + 1).padStart(2, '0')}`)}
            </span>
          ))}
        </span>
      </div>
    </figure>
  );
}
