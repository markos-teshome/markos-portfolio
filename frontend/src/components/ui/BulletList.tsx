import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';

/** A list marked with the diamond from the logo. */
export function BulletList({ items, className, label }: { items: ReactNode[]; className?: string; label?: string }) {
  return (
    <ul aria-label={label} className={cn('space-y-2', className)}>
      {items.map((item, i) => (
        <li key={i} className="flex gap-3">
          <span aria-hidden className="mt-[0.62em] size-1.5 shrink-0 rotate-45 bg-brand" />
          <span className="min-w-0">{item}</span>
        </li>
      ))}
    </ul>
  );
}
