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

/** Public links for a project, already validated and sorted by prepareContent. `about` names the project for screen readers. */
export function ProjectLinks({ project, about = false }: { project: Project; about?: boolean }) {
  return (project.links ?? []).map((link) => {
    const Icon = icons[link.type];
    return (
      <ButtonLink key={link.url} to={link.url} external variant="secondary">
        <Icon aria-hidden />
        {link.label ?? t(`links.${link.type}`)}
        <span className="sr-only">
          {about && `: ${project.title} `}({t('actions.newTab')})
        </span>
        <ExternalLink aria-hidden className="!size-3.5 text-muted" />
      </ButtonLink>
    );
  });
}

/** The first public link as a plain text link, for cards. */
export function ProjectQuickLink({ project }: { project: Project }) {
  const link = project.links?.[0];
  if (!link) return null;
  return (
    <a
      href={link.url}
      target="_blank"
      rel="noreferrer"
      className="relative z-10 inline-flex min-h-11 items-center gap-1.5 font-medium text-muted transition-colors duration-200 hover:text-ink"
    >
      {link.label ?? t(`links.${link.type}`)}
      <ExternalLink aria-hidden className="size-3.5" />
      <span className="sr-only">
        : {project.title} ({t('actions.newTab')})
      </span>
    </a>
  );
}
