import { useOffscreenPause } from '@/hooks/useOffscreenPause';

/** Slow coloured light behind a page top. `grid` adds fine lines, for the homepage. */
export function Backdrop({ grid = false }: { grid?: boolean }) {
  const ref = useOffscreenPause<HTMLDivElement>();
  return (
    <div ref={ref} aria-hidden className="backdrop print:hidden">
      <span className="backdrop-light" />
      <span className="backdrop-light" />
      <span className="backdrop-light" />
      {grid && <div className="backdrop-grid" />}
    </div>
  );
}
