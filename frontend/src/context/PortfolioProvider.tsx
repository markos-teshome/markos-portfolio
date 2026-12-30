import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { FailedState, LoadingState } from '@/components/ui/States';
import { loadContent } from '@/services/content';
import type { PortfolioContent } from '@/types/content';
import { PortfolioContext } from './portfolio-context';

/** Loads the content once and handles waiting and failure. */
export function PortfolioProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PortfolioContent | 'loading' | 'failed'>('loading');

  const start = useCallback(() => {
    loadContent().then(setState, () => setState('failed'));
  }, []);
  useEffect(start, [start]);

  if (state === 'loading') return <LoadingState />;
  if (state === 'failed') {
    return (
      <FailedState
        onRetry={() => {
          setState('loading');
          start();
        }}
      />
    );
  }
  return <PortfolioContext value={state}>{children}</PortfolioContext>;
}
