import { Link2, Share2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { useCopy } from '@/hooks/useCopy';
import { siteUrl } from '@/services/config';
import type { Project } from '@/types/content';

/** Copies the project's address. Devices with a native share sheet also get a Share button. */
export function ShareProject({ project }: { project: Project }) {
  const { t } = useTranslation();
  const copy = useCopy();
  const url = `${siteUrl || window.location.origin}/projects/${project.slug}`;

  const share = async () => {
    try {
      await navigator.share({ title: project.title, text: project.summary, url });
    } catch (error) {
      // Closing the share sheet is not a failure.
      if ((error as Error).name !== 'AbortError') await copy(url, t('actions.linkCopied'));
    }
  };

  return (
    <>
      <Button variant="secondary" onClick={() => copy(url, t('actions.linkCopied'))}>
        <Link2 aria-hidden /> {t('actions.copyLink')}
      </Button>
      {'share' in navigator && (
        <Button variant="secondary" onClick={share}>
          <Share2 aria-hidden /> {t('actions.share')}
        </Button>
      )}
    </>
  );
}
