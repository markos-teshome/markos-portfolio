import { useEffect, useState } from 'react';

/** True once something has been going on for longer than a visitor expects. */
export function useSlow(active: boolean, after = 6000): boolean {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!active) return;
    const timer = window.setTimeout(() => setSlow(true), after);
    return () => {
      window.clearTimeout(timer);
      setSlow(false);
    };
  }, [active, after]);
  return slow;
}
