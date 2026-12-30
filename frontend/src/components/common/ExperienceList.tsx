import { ChevronDown } from 'lucide-react';
import { t } from '@/text';
import { Link } from 'react-router';
import { Badge } from '@/components/ui/Badge';
import { BulletList } from '@/components/ui/BulletList';
import { Reveal } from '@/components/ui/Reveal';
import { usePortfolio } from '@/context/portfolio-context';
import { useFormat } from '@/hooks/useFormat';
import type { Experience } from '@/types/content';
import { hasAsset } from '@/utils/assets';
import { initials } from '@/utils/format';
import { TechList } from './TechList';

function OrganisationMark({ role }: { role: Experience }) {
  const box = 'relative z-10 size-12 shrink-0 rounded-xl border border-line';
  if (role.logo && hasAsset(role.logo.src)) {
    return <img src={role.logo.src} alt={role.logo.alt} loading="lazy" className={`${box} bg-white object-contain p-1.5`} />;
  }
  return (
    <span aria-hidden className={`${box} grid place-items-center bg-raised font-display font-semibold text-brand-text`}>
      {initials(role.organisation)}
    </span>
  );
}

function Role({ role, headingLevel: Heading }: { role: Experience; headingLevel: 'h3' | 'h4' }) {
  const { projects } = usePortfolio();
  const { period } = useFormat();
  const related = projects.filter((project) => role.relatedProjects.includes(project.slug));
  const highlights = role.achievements.filter((item) => item.highlight);
  const rest = role.achievements.filter((item) => !item.highlight);
  const hasDetails = rest.length > 0 || related.length > 0 || role.website || role.certificateUrl;

  return (
    <li className="relative pb-14 pl-16 last:pb-0 sm:pl-20 lg:pl-0">
      <Reveal className="lg:grid lg:grid-cols-[9.5rem_3rem_minmax(0,1fr)] lg:gap-x-8">
        <p className="mb-1.5 font-mono text-sm text-muted lg:mb-0 lg:pt-3.5 lg:text-right">{period(role.start, role.end)}</p>
        <div className="absolute left-0 top-0 lg:static">
          <OrganisationMark role={role} />
        </div>
        <div className="min-w-0">
          <Heading className="text-xl leading-snug tracking-tight md:text-2xl">{role.role}</Heading>
          <p className="mt-0.5 font-medium">
            {role.organisation}
            {role.location && <span className="font-normal text-muted">{t('comma') + role.location}</span>}
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2 empty:hidden">
            {role.end === null && <Badge tone="positive">{t('pages.experience.current')}</Badge>}
            {role.employmentType && <Badge>{t(`employment.${role.employmentType}`)}</Badge>}
            {role.workMode && <Badge>{t(`workMode.${role.workMode}`)}</Badge>}
          </div>
        <p className="mt-3 max-w-2xl text-muted">{role.summary}</p>
        <BulletList items={highlights.map((item) => item.text)} className="mt-2.5 max-w-2xl font-medium" />
        <TechList items={role.technologies} className="mt-4" />
        {hasDetails && (
          <details className="details group/details mt-2">
            <summary className="inline-flex min-h-11 items-center gap-1.5 font-medium text-brand-text hover:text-ink">
              {t('pages.experience.showDetails')}
              <span className="sr-only">: {role.organisation}</span>
              <ChevronDown aria-hidden className="size-4 transition-transform duration-200 group-open/details:rotate-180" />
            </summary>
            <div className="max-w-2xl pb-2 pt-1">
              <BulletList items={rest.map((item) => item.text)} />
              <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1">
                {related.map((project) => (
                  <Link
                    key={project.slug}
                    to={`/projects/${project.slug}`}
                    className="inline-flex min-h-9 items-center text-brand-text"
                  >
                    <span className="link">
                      {t('pages.experience.project')}: {project.shortTitle ?? project.title}
                    </span>
                  </Link>
                ))}
                {role.website && (
                  <a href={role.website} target="_blank" rel="noreferrer" className="inline-flex min-h-9 items-center text-brand-text">
                    <span className="link">{t('actions.website')}</span>
                    <span className="sr-only">
                      : {role.organisation} ({t('actions.newTab')})
                    </span>
                  </a>
                )}
                {role.certificateUrl && (
                  <a href={role.certificateUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-9 items-center text-brand-text">
                    <span className="link">{t('pages.experience.certificate')}</span>
                    <span className="sr-only">
                      : {role.organisation} ({t('actions.newTab')})
                    </span>
                  </a>
                )}
              </div>
            </div>
          </details>
        )}
        </div>
      </Reveal>
    </li>
  );
}

/** Roles on a vertical line, most recent first. The main result is visible; the rest opens on request. */
export function ExperienceList({ roles, headingLevel = 'h3' }: { roles: Experience[]; headingLevel?: 'h3' | 'h4' }) {
  return (
    <div className="relative">
      <span aria-hidden className="absolute bottom-0 left-6 top-0 w-px bg-line lg:left-[13rem]" />
      <span aria-hidden className="career-line absolute bottom-0 left-6 top-0 w-px bg-brand lg:left-[13rem]" />
      <ol>
        {roles.map((role) => (
          <Role key={role.id} role={role} headingLevel={headingLevel} />
        ))}
      </ol>
    </div>
  );
}
