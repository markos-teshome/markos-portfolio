import { t } from '@/text';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/States';
import { site } from '@/config/site';

/** Shown by the router if a page throws or its code fails to load. */
export function ErrorPage() {
  return (
    <main>
      <ErrorState
        title={t('states.pageErrorTitle')}
        action={<Button onClick={() => window.location.reload()}>{t('states.reload')}</Button>}
      >
        {t('states.failedText', { email: site.email })}
      </ErrorState>
    </main>
  );
}
