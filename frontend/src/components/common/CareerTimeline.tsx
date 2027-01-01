import { ChevronDown } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Link } from 'react-router';
import { BulletList } from '@/components/ui/BulletList';
import { usePortfolio } from '@/context/portfolio-context';
import { useActiveSection } from '@/hooks/useActiveSection';
import { useFormat } from '@/hooks/useFormat';
import { t } from '@/text';
import type { Experience } from '@/types/content';
import { hasAsset } from '@/utils/assets';
import { cn } from '@/utils/cn';
import { TechList } from './TechList';

const linkClass = 'inline-flex min-h-9 items-center text-brand-text';
const idOf = (role: Experience) => `role-${role.id}`;

function Role({ role, current }: { role: Experience; current: boolean }) {
  const { projects } = usePortfolio();
  const { period } = useFormat();
  const related = projects.filter((project) => role.relatedProjects.includes(project.slug));
  const visible = role.achievements.filter((item) => item.highlight);
  const rest = role.achievements.filter((item) => !visible.includes(item));
  const hasDetails = rest.length > 0 || related.length > 0 || role.website || role.certificateUrl;
  const facts = [
    role.end === null && t('pages.experience.current'),
    role.location,
    role.employmentType && t(`employment.${role.employmentType}`),
    role.workMode && t(`workMode.${role.workMode}`),
    role.nonTechnical && t('pages.experience.other'),
  ].filter(Boolean);

  return (
    <li id={idOf(role)} className="relative scroll-mt-24 pb-5 pl-8 last:pb-0 sm:pl-12">
      <span
        aria-hidden
        className={cn(
          'absolute left-0 top-9 size-[15px] rotate-45 border-2 transition-colors duration-300',
          current ? 'border-accent bg-accent' : 'border-line-strong bg-bg',
        )}
      />
      <article
        className={cn(
          'rounded-[22px] border p-5 transition-[background-color,border-color,box-shadow] duration-400 sm:p-8',
          current ? 'border-line bg-surface shadow-card' : 'border-transparent',
        )}
      >
        <p className="font-mono text-[0.8125rem] text-accent-text">{period(role.start, role.end)}</p>
        <div className="mt-2 flex items-start justify-between gap-5">
          <div>
            <h2 className="text-[clamp(1.5rem,1.2rem+1.1vw,2.125rem)] leading-tight">{role.organisation}</h2>
            <p className="mt-1 text-lg font-medium">{role.role}</p>
          </div>
          {role.logo && hasAsset(role.logo.src) && (
            <img src={role.logo.src} alt={role.logo.alt} loading="lazy" className="size-14 shrink-0 rounded-xl border border-line bg-white object-contain p-1.5" />
          )}
        </div>
        <p className="mt-1 text-[0.9375rem] text-muted">{facts.join(' · ')}</p>
        {visible.map((item) => (
          <p key={item.text} className="mt-5 max-w-[36rem] text-xl leading-snug tracking-[-0.015em]">
            {item.text}
          </p>
        ))}
        <p className="mt-3 max-w-[38rem] text-muted">{role.summary}</p>
        <TechList items={role.technologies} className="mt-4" />
        {hasDetails && (
          <details className="details group/details mt-2">
            <summary className="inline-flex min-h-11 items-center gap-1.5 font-medium text-brand-text hover:text-ink">
              {t('pages.experience.showDetails')}
              <span className="sr-only">: {role.organisation}</span>
              <ChevronDown aria-hidden className="size-4 transition-transform duration-200 group-open/details:rotate-180" />
            </summary>
            <div className="max-w-[38rem] pt-1">
              <BulletList items={rest.map((item) => item.text)} />
              <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1">
                {related.map((project) => (
                  <Link key={project.slug} to={`/projects/${project.slug}`} className={linkClass}>
                    <span className="link">
                      {t('pages.experience.project')}: {project.shortTitle ?? project.title}
                    </span>
                  </Link>
                ))}
                {[
                  [role.website, t('actions.website')],
                  [role.certificateUrl, t('pages.experience.certificate')],
                ].map(
                  ([url, label]) =>
                    url && (
                      <a key={url} href={url} target="_blank" rel="noreferrer" className={linkClass}>
                        <span className="link">{label}</span>
                        <span className="sr-only">
                          : {role.organisation} ({t('actions.newTab')})
                        </span>
                      </a>
                    ),
                )}
              </div>
            </div>
          </details>
        )}
      </article>
    </li>
  );
}

/**
 * Every role on one line, newest first. The line fills while the page scrolls, and the role being read is lifted.
 * On wide screens its year stands beside it, above links to all roles.
 */
export function CareerTimeline() {
  const { experience } = usePortfolio();
  const active = useActiveSection(experience.map(idOf), true) ?? (experience[0] && idOf(experience[0]));
  const list = useRef<HTMLOListElement>(null);
  const line = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let frame = 0;
    const fill = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const box = list.current?.getBoundingClientRect();
        if (!box || !line.current) return;
        const part = (window.innerHeight * 0.45 - box.top) / box.height;
        line.current.style.transform = `scaleY(${Math.max(0, Math.min(1, part))})`;
      });
    };
    fill();
    window.addEventListener('scroll', fill, { passive: true });
    window.addEventListener('resize', fill);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', fill);
      window.removeEventListener('resize', fill);
    };
  }, []);

  const current = experience.find((role) => idOf(role) === active) ?? experience[0];
  if (!current) return null;
  const year = current.start.slice(0, 4);

  return (
    <div className="grid gap-x-16 lg:grid-cols-[17rem_minmax(0,1fr)]">
      <nav aria-label={t('pages.experience.timeline')} className="sticky top-28 hidden self-start lg:block">
        <p key={year} aria-hidden className="fade-in text-[7rem] font-semibold leading-none tracking-[-0.07em] text-brand-text">
          {year}
        </p>
        <ul className="mt-8 space-y-0.5">
          {experience.map((role) => (
            <li key={role.id}>
              <a
                href={`#${idOf(role)}`}
                aria-current={role === current ? 'true' : undefined}
                className={cn(
                  'flex min-h-10 items-center gap-3 py-1 text-[0.9375rem] leading-tight transition-colors duration-200 hover:text-ink',
                  role === current ? 'font-medium text-ink' : 'text-muted',
                )}
              >
                <span aria-hidden className={cn('h-px shrink-0 transition-[width,background-color] duration-300', role === current ? 'w-8 bg-accent' : 'w-4 bg-line-strong')} />
                {role.organisation}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <div className="relative">
        <span aria-hidden className="absolute bottom-6 left-[7px] top-10 w-px bg-line" />
        <span ref={line} aria-hidden className="absolute bottom-6 left-[6.5px] top-10 w-0.5 origin-top scale-y-0 bg-[linear-gradient(var(--brand),var(--accent))]" />
        <ol ref={list} className="relative">
          {experience.map((role) => (
            <Role key={role.id} role={role} current={role === current} />
          ))}
        </ol>
      </div>
    </div>
  );
}
