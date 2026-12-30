import { BookText, Code, ExternalLink, FileText, Globe, MonitorPlay } from 'lucide-react';
import type { ComponentType } from 'react';
import { t } from '@/text';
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

/** The first two public links as plain text links, for cards. */
export function ProjectQuickLinks({ project }: { project: Project }) {
  return (project.links ?? []).slice(0, 2).map((link) => {
    const Icon = icons[link.type];
    return (
      <a
        key={link.url}
        href={link.url}
        target="_blank"
        rel="noreferrer"
        className="relative z-10 inline-flex min-h-11 items-center gap-2 text-[0.9375rem] font-medium text-muted transition-colors duration-200 hover:text-ink [&>svg]:size-4"
      >
        <Icon aria-hidden />
        {link.label ?? t(`links.${link.type}`)}
        <span className="sr-only">
          : {project.title} ({t('actions.newTab')})
        </span>
      </a>
    );
  });
}
