import { cn } from '@/utils/cn';

/** The status set in the dashboard, with a slow pulse. */
export function Availability({ text, className }: { text: string; className?: string }) {
  return (
    <p className={cn('inline-flex items-center gap-2.5 text-[0.9375rem] font-medium text-positive', className)}>
      <span aria-hidden className="relative size-2">
        <span className="ping-soft absolute inset-0 rounded-full bg-current" />
        <span className="absolute inset-0 rounded-full bg-current" />
      </span>
      {text}
    </p>
  );
}
