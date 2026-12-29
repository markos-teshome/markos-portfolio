/** MT monogram: the right stem of the M carries the bar of the T, with one tibeb diamond below. */
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 34" className={className} fill="none" aria-hidden="true">
      <path d="M4 32V6l10 10L24 6v26M24 6h20M35 6v26" stroke="currentColor" strokeWidth="5" />
      <path d="m14 22.5 4.5 4.5-4.5 4.5L9.5 27z" fill="var(--accent)" />
    </svg>
  );
}
