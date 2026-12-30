import { useEffect, useState } from 'react';
import { useOffscreenPause } from '@/hooks/useOffscreenPause';
import { useFormat } from '@/hooks/useFormat';
import { cn } from '@/utils/cn';

const INTERVAL = 4000;

/**
 * Shows one role at a time. Every role lies in the same grid cell, so the longest one reserves the space.
 * Screen readers, and visitors who prefer less motion, get the whole list instead.
 */
export function RoleRotator({ roles, paused }: { roles: string[]; paused: boolean }) {
  const { list } = useFormat();
  const ref = useOffscreenPause<HTMLSpanElement>();
  const [turn, setTurn] = useState(0);

  useEffect(() => {
    if (paused || roles.length < 2) return;
    const timer = setInterval(() => {
      if (!ref.current?.hasAttribute('data-paused')) setTurn((now) => now + 1);
    }, INTERVAL);
    return () => clearInterval(timer);
  }, [paused, roles.length, ref]);

  const current = turn % roles.length;
  const previous = turn ? (turn - 1) % roles.length : -1;
  return (
    <>
      <span className="sr-only motion-reduce:not-sr-only">{list(roles)}</span>
      <span ref={ref} aria-hidden className="grid overflow-clip whitespace-nowrap motion-reduce:hidden">
        {roles.map((role, i) => (
          <span
            key={role}
            data-role={i === current ? 'current' : undefined}
            className={cn('role', i === current ? 'role-current' : i === previous && 'role-previous')}
          >
            {role}
          </span>
        ))}
      </span>
    </>
  );
}
