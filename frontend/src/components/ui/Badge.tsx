import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';

const tones = {
  neutral: 'border-line text-muted',
  positive: 'border-positive/35 text-positive',
  award: 'border-award/40 bg-award-faint text-award',
};

/** A short fact, such as a status or a work mode. */
export function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: keyof typeof tones }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-sm font-medium leading-6',
        tones[tone],
      )}
    >
      {tone === 'positive' && <span aria-hidden className="size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}
