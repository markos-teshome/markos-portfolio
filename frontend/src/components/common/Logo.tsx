import { cn } from '@/utils/cn';

/** MT monogram: the last stroke of the M is the stem of the T, and a node sits where they connect. */
export function Logo({ className, draw = false }: { className?: string; draw?: boolean }) {
  return (
    <svg viewBox="0 0 52 34" className={cn(draw && 'logo-draw', className)} fill="none" aria-hidden="true">
      <path
        pathLength={1}
        d="M4 31V6l12 13L28 6M28 6h20M38 6v25"
        stroke="currentColor"
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path className="logo-mark" d="m16 23 4.5 4.5L16 32l-4.5-4.5z" fill="var(--accent)" />
    </svg>
  );
}
