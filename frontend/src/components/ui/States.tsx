import type { ReactNode } from 'react';
import { t } from '@/text';
import { site } from '@/config/site';
import { useSlow } from '@/hooks/useSlow';
import { Backdrop } from './Backdrop';
import { Button } from './Button';
import { Container } from './Container';

/** Shaped like a page, so the layout does not jump when content arrives. */
export function LoadingState() {
  const slow = useSlow(true);
  return (
    <Container className="min-h-dvh py-24">
      <div role="status" className="text-muted">
      <p className="flex items-center gap-4">
        <svg viewBox="0 0 120 24" fill="none" aria-hidden className="h-6 w-28 shrink-0">
          <path d="M6 12H42L60 5H78L114 12" stroke="var(--line-strong)" opacity="0.5" />
          <path d="M6 12H42L60 5H78L114 12" pathLength={100} className="signal" stroke="var(--accent)" strokeWidth="2.5" strokeLinecap="round" />
          {[6, 42, 114].map((x) => (
            <circle key={x} cx={x} cy="12" r="3.5" fill="var(--brand)" />
          ))}
        </svg>
        {t('states.loading')}
      </p>
      {slow && <p className="fade-in mt-3 max-w-prose">{t('states.waking')}</p>}
      </div>
      <div aria-hidden className="mt-10 animate-pulse space-y-4">
        <div className="h-14 max-w-xl rounded-[10px] bg-bg-alt" />
        <div className="h-14 max-w-md rounded-[10px] bg-bg-alt" />
        <div className="h-5 max-w-lg rounded-[10px] bg-bg-alt" />
        <div className="h-5 max-w-sm rounded-[10px] bg-bg-alt" />
      </div>
    </Container>
  );
}

interface MessageProps {
  title: string;
  children: ReactNode;
  action?: ReactNode;
}

/** Two nodes whose connection is missing. */
export const OpenCircuit = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 240 60" fill="none" aria-hidden className={className}>
    <path d="M20 46 62 18l38 14M140 32l38-16 42 30M62 18 20 14M178 16l42-6" stroke="var(--net-line)" opacity="0.6" />
    <path d="M100 32h40" stroke="var(--accent)" strokeWidth="1.5" strokeDasharray="2 6" />
    {[[20, 46], [62, 18], [20, 14], [178, 16], [220, 46], [220, 10]].map(([x, y]) => (
      <circle key={`${x}-${y}`} cx={x} cy={y} r="4" fill="var(--net-node)" />
    ))}
    <circle cx="100" cy="32" r="6" stroke="var(--accent)" strokeWidth="2" />
    <circle cx="140" cy="32" r="6" stroke="var(--accent)" strokeWidth="2" />
  </svg>
);

/** Nothing matched, e.g. a search with no results. */
export function EmptyState({ title, children, action }: MessageProps) {
  return (
    <div className="fade-in relative isolate overflow-hidden rounded-[22px] border border-line bg-bg-alt px-6 py-16 text-center md:py-24">
      <div aria-hidden className="grid-lines absolute inset-0 -z-10 [mask:radial-gradient(closest-side,#000,transparent)]" />
      <OpenCircuit className="mx-auto mb-7 h-14" />
      <p className="text-2xl font-semibold">{title}</p>
      <p className="mx-auto mt-2 max-w-prose text-muted">{children}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

/** A full-page problem: an unknown route or an unexpected error. */
export function ErrorState({ title, children, action, code }: MessageProps & { code?: string }) {
  return (
    <div className="page-top">
    <Backdrop />
    <Container className="flex min-h-[78vh] flex-col items-center justify-center py-20 text-center">
      {code && (
        <p aria-hidden className="text-[clamp(7rem,4rem+16vw,17rem)] font-semibold leading-[0.85] tracking-[-0.08em] text-brand-text opacity-25">
          {code}
        </p>
      )}
      <OpenCircuit className="mb-8 mt-2 h-16 max-w-full" />
      <h1 className="text-title">{title}</h1>
      <p className="mt-4 max-w-prose text-lg text-muted">{children}</p>
      {action && <div className="mt-8 flex flex-wrap justify-center gap-3">{action}</div>}
    </Container>
    </div>
  );
}

/** Shown in place of the site when its content cannot be loaded. */
export function FailedState({ onRetry }: { onRetry: () => void }) {
  return (
    <main role="alert">
      <ErrorState title={t('states.failedTitle')} action={<Button onClick={onRetry}>{t('states.retry')}</Button>}>
        {t('states.failedText', { email: site.email })}
      </ErrorState>
    </main>
  );
}
