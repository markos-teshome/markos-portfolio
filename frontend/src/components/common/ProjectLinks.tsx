import { BookText, Code, ExternalLink, FileText, Globe, MonitorPlay } from 'lucide-react';
import type { ComponentType } from 'react';
import { useTranslation } from 'react-i18next';
import { FaAppStoreIos, FaGithub, FaGooglePlay, FaYoutube } from 'react-icons/fa6';
import type { Project, ProjectLinkType } from '@/types/content';
import { ButtonLink } from '@/components/ui/Button';

const icons: Record<ProjectLinkType, ComponentType<{ 'aria-hidden'?: boolean }>> = {
  live: Globe,
  demo: MonitorPlay,
  github: FaGithub,
  'frontend-repo': FaGithub,
  'backend-repo': FaGithub,
  'mobile-repo': FaGithub,
  'api-docs': Code,
  'google-play': FaGooglePlay,
  'app-store': FaAppStoreIos,
  youtube: FaYoutube,
  paper: FileText,
  docs: BookText,
  custom: ExternalLink,
};

/** Public links for a project, already validated and sorted by prepareContent. */
export function ProjectLinks({ project }: { project: Project }) {
  const { t } = useTranslation();
  return (project.links ?? []).map((link) => {
    const Icon = icons[link.type];
    return (
      <ButtonLink key={link.url} to={link.url} external variant="secondary">
        <Icon aria-hidden />
        {link.label ?? t(`links.${link.type}`)}
        <span className="sr-only">({t('actions.newTab')})</span>
        <ExternalLink aria-hidden className="!size-3.5 text-muted" />
      </ButtonLink>
    );
  });
}
