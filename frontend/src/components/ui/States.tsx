import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { site } from '@/config/site';
import { Button } from './Button';
import { Container } from './Container';

/** Shaped like a page, so the layout does not jump when content arrives. */
export function LoadingState() {
  const { t } = useTranslation();
  return (
    <Container className="min-h-dvh py-24">
      <p role="status" className="text-muted">
        {t('states.loading')}
      </p>
      <div aria-hidden className="mt-8 animate-pulse space-y-4">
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

/** Nothing matched, e.g. a search with no results. */
export function EmptyState({ title, children, action }: MessageProps) {
  return (
    <div className="rounded-2xl border border-dashed border-line-strong/60 px-6 py-16 text-center">
      <p className="font-display text-2xl font-semibold">{title}</p>
      <p className="mx-auto mt-2 max-w-prose text-muted">{children}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

/** A full-page problem: an unknown route or an unexpected error. */
export function ErrorState({ title, children, action }: MessageProps) {
  return (
    <Container className="flex min-h-[70vh] flex-col items-start justify-center py-24">
      <h1 className="text-title">{title}</h1>
      <p className="mt-4 max-w-prose text-lg text-muted">{children}</p>
      {action && <div className="mt-8 flex flex-wrap gap-3">{action}</div>}
    </Container>
  );
}

/** Shown in place of the site when its content cannot be loaded. */
export function FailedState({ onRetry }: { onRetry: () => void }) {
  const { t } = useTranslation();
  return (
    <main role="alert">
      <ErrorState title={t('states.failedTitle')} action={<Button onClick={onRetry}>{t('states.retry')}</Button>}>
        {t('states.failedText', { email: site.email })}
      </ErrorState>
    </main>
  );
}
