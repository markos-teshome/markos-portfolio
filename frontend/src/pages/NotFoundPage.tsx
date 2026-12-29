import { useTranslation } from 'react-i18next';
import { ButtonLink } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/States';
import { usePortfolio } from '@/context/portfolio-context';
import { useSeo } from '@/hooks/useSeo';

export function NotFoundPage() {
  const { t } = useTranslation();
  const { profile } = usePortfolio();
  useSeo({ title: `${t('seo.notFound.title')} | ${profile.fullName}`, description: t('seo.notFound.description') }, true);
  return (
    <ErrorState
      title={t('states.notFoundTitle')}
      action={
        <>
          <ButtonLink to="/">{t('states.goHome')}</ButtonLink>
          <ButtonLink to="/projects" variant="secondary">
            {t('states.seeProjects')}
          </ButtonLink>
        </>
      }
    >
      {t('states.notFoundText')}
    </ErrorState>
  );
}
