import { useState } from 'react';
import { usePortfolio } from '@/context/portfolio-context';
import { useOffscreenPause } from '@/hooks/useOffscreenPause';
import { t } from '@/text';
import { cn } from '@/utils/cn';
import { interestIcon, shortTitle } from './interest-icons';

const WIDTH = 640;
const HEIGHT = 480;

/** Evenly around an ellipse, starting at the upper left. */
const position = (i: number, count: number) => {
  const angle = ((i + 0.5) / count) * Math.PI * 2 - Math.PI * (0.5 + 1 / count) - Math.PI / count;
  return { x: WIDTH / 2 + Math.cos(angle) * 218, y: HEIGHT / 2 + Math.sin(angle) * 186 };
};

/** Research interests as a small network. Choosing a node explains it. On phones the nodes are a plain grid. */
export function ResearchMap() {
  const { interests } = usePortfolio().research;
  const [id, setId] = useState(interests[0]?.id);
  const ref = useOffscreenPause<HTMLDivElement>();
  const selected = interests.find((item) => item.id === id) ?? interests[0];
  if (!selected) return null;
  const points = interests.map((_, i) => position(i, interests.length));
  const centre = { x: WIDTH / 2, y: HEIGHT / 2 };

  return (
    <div className="grid items-center gap-x-14 gap-y-9 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
      <div ref={ref} className="relative md:aspect-[4/3]">
        <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} aria-hidden className="absolute inset-0 hidden size-full md:block" fill="none">
          <ellipse cx={centre.x} cy={centre.y} rx="218" ry="186" className="stroke-line" strokeDasharray="2 7" />
          <ellipse cx={centre.x} cy={centre.y} rx="112" ry="96" className="stroke-line" strokeDasharray="2 7" />
          {points.map((point, i) => {
            const on = interests[i].id === selected.id;
            const next = points[(i + 1) % points.length];
            const path = `M${point.x} ${point.y}L${centre.x} ${centre.y}`;
            return (
              <g key={interests[i].id}>
                <path d={`M${point.x} ${point.y}L${next.x} ${next.y}`} stroke="var(--net-line)" opacity="0.22" />
                <path d={path} stroke={on ? 'var(--accent)' : 'var(--net-line)'} strokeWidth={on ? 1.5 : 1} opacity={on ? 0.8 : 0.4} className="transition-[stroke,opacity] duration-300" />
                {on && <path d={path} pathLength={100} className="signal" stroke="var(--accent)" strokeWidth="3" strokeLinecap="round" />}
              </g>
            );
          })}
        </svg>
        <p className="absolute left-1/2 top-1/2 hidden size-28 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-brand/50 bg-brand-faint text-center font-semibold leading-tight shadow-[0_0_60px_-10px_var(--glow)] md:grid">
          {t('pages.research.centre')}
        </p>
        <ul aria-label={t('pages.research.choose')} className="grid gap-2.5 min-[22.5rem]:grid-cols-2 md:block">
          {interests.map((interest, i) => {
            const Icon = interestIcon(interest.id);
            const on = interest.id === selected.id;
            return (
              <li
                key={interest.id}
                className="md:absolute md:left-(--x) md:top-(--y) md:w-40 md:-translate-x-1/2 md:-translate-y-1/2"
                style={{ '--x': `${(points[i].x / WIDTH) * 100}%`, '--y': `${(points[i].y / HEIGHT) * 100}%` } as React.CSSProperties}
              >
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => setId(interest.id)}
                  className={cn(
                    'flex size-full min-h-14 items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-sm font-medium leading-tight transition-colors duration-200',
                    on ? 'border-accent bg-brand-faint text-ink' : 'border-line bg-surface text-muted hover:border-brand hover:text-ink',
                  )}
                >
                  <Icon aria-hidden className={cn('size-[1.125rem] shrink-0', on && 'text-accent-text')} strokeWidth={1.75} />
                  <span className="min-w-0 break-words">{shortTitle(interest.title)}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      {/* All texts share one grid cell, so that the page does not move when another one is chosen. */}
      <div aria-live="polite" className="grid">
        {interests.map((interest) => (
          <div
            key={interest.id}
            aria-hidden={interest !== selected}
            className={cn('col-start-1 row-start-1', interest === selected ? 'fade-in' : 'invisible')}
          >
            <p className="font-mono text-[0.8125rem] text-accent-text">{t('pages.research.interest')}</p>
            <h3 className="mt-3 text-[clamp(1.5rem,1.2rem+1vw,2rem)] leading-tight tracking-[-0.03em]">{interest.title}</h3>
            <p className="mt-3 text-lg text-muted">{interest.description}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
