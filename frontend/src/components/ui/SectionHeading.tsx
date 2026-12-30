import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';

interface Props {
  id: string;
  title: string;
  intro?: string;
  action?: ReactNode;
  className?: string;
}

export function SectionHeading({ id, title, intro, action, className }: Props) {
  return (
    <div className={cn('mb-10 flex flex-wrap items-end justify-between gap-x-8 gap-y-3 md:mb-14', className)}>
      <div className="max-w-2xl">
        <h2 id={id} className="text-heading">
          {title}
        </h2>
        {intro && <p className="mt-3 text-lg text-muted">{intro}</p>}
      </div>
      {action}
    </div>
  );
}
