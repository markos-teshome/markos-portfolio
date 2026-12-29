import { ArrowRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { cn } from '@/utils/cn';

export function ArrowLink({ to, children, className }: { to: string; children: ReactNode; className?: string }) {
  return (
    <Link
      to={to}
      className={cn(
        'group inline-flex min-h-11 items-center gap-2 font-medium text-brand-text transition-colors hover:text-ink',
        className,
      )}
    >
      {children}
      <ArrowRight
        aria-hidden
        className="size-[1.125rem] shrink-0 transition-transform duration-200 group-hover:translate-x-1"
      />
    </Link>
  );
}
