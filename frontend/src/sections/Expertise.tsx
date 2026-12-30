import { ArrowRight } from 'lucide-react';
import { useRef, useState } from 'react';
import { t } from '@/text';
import { Link } from 'react-router';
import { skillIcons } from '@/components/common/skill-icons';
import { ArrowLink } from '@/components/ui/ArrowLink';
import { Container } from '@/components/ui/Container';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { usePortfolio } from '@/context/portfolio-context';
import type { Technology } from '@/types/content';
import { cn } from '@/utils/cn';
import { slugify } from '@/utils/format';
import { technologyEvidence } from '@/utils/projects';

function TechIcon({ name, className }: { name: string; className: string }) {
  const Icon = skillIcons[name];
  return Icon ? (
    <Icon aria-hidden className={className} />
  ) : (
    <span aria-hidden className={cn('grid place-items-center font-mono text-sm font-semibold', className)}>
      {name.slice(0, 2)}
    </span>
  );
}

/** What one technology was used for, worked out from projects and roles. */
function Detail({ technology }: { technology: Technology }) {
  const { projects, experience } = usePortfolio();
  const evidence = technologyEvidence(technology, projects, experience);
  return (
    <div key={technology.name} className="fade-in">
      <div className="flex items-center gap-4">
        <TechIcon name={technology.name} className="size-9 shrink-0 text-brand-text" />
        <h3 className="text-[1.75rem] leading-tight tracking-tight">{technology.name}</h3>
      </div>
      <p className="mt-4 text-muted">
        <strong className="font-medium text-ink">{t(`pages.expertise.levels.${evidence.level}`)}.</strong>{' '}
        {t(`pages.expertise.levelNotes.${evidence.level}`)}
      </p>
      {evidence.projects.length > 0 && (
        <>
          <h4 className="mt-6 font-mono text-sm font-normal text-muted">{t('pages.expertise.usedIn')}</h4>
          <ul className="mt-1">
            {evidence.projects.slice(0, 4).map((project) => (
              <li key={project.slug}>
                <Link
                  to={`/projects/${project.slug}`}
                  className="group flex min-h-11 items-center justify-between gap-4 border-b border-line font-medium transition-colors duration-200 hover:text-brand-text"
                >
                  {project.shortTitle ?? project.title}
                  <ArrowRight aria-hidden className="size-4 shrink-0 text-muted transition-transform duration-200 group-hover:translate-x-1" />
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
      {evidence.roles.length > 0 && (
        <>
          <h4 className="mt-6 font-mono text-sm font-normal text-muted">{t('pages.expertise.roles')}</h4>
          <ul className="mt-2 space-y-1">
            {evidence.roles.map((role) => (
              <li key={role.id}>
                <span className="font-medium">{role.organisation}</span>
                <span className="text-muted">{t('comma') + role.role}</span>
              </li>
            ))}
          </ul>
        </>
      )}
      {evidence.projects.length > 0 && (
        <ArrowLink to={`/projects?tech=${slugify(technology.name)}`} className="mt-3">
          {t('pages.expertise.browse', { name: technology.name })}
        </ArrowLink>
      )}
    </div>
  );
}

export function Expertise() {
  const { technologyGroups, technologies } = usePortfolio();
  const groups = technologyGroups.filter((group) => technologies.some((item) => item.group === group.id));
  const inGroup = (id: string) => technologies.filter((item) => item.group === id);
  const [groupId, setGroupId] = useState(() => (groups[1] ?? groups[0])?.id ?? '');
  const [selected, setSelected] = useState(() => inGroup(groupId)[0]?.name ?? '');
  const tabs = useRef<HTMLDivElement>(null);
  const technology = technologies.find((item) => item.name === selected);
  if (!technology) return null;

  const openGroup = (id: string) => {
    setGroupId(id);
    setSelected(inGroup(id)[0].name);
  };

  // Arrow keys move between tabs, as expected of a tab list.
  const onKeyDown = (event: React.KeyboardEvent) => {
    const index = groups.findIndex((group) => group.id === groupId);
    const target = { ArrowRight: index + 1, ArrowDown: index + 1, ArrowLeft: index - 1, ArrowUp: index - 1, Home: 0, End: groups.length - 1 }[
      event.key
    ];
    if (target === undefined) return;
    event.preventDefault();
    const next = (target + groups.length) % groups.length;
    openGroup(groups[next].id);
    tabs.current?.querySelectorAll<HTMLElement>('[role=tab]')[next]?.focus();
  };

  return (
    <section id="expertise" aria-labelledby="expertise-title" className="py-20 md:py-28">
      <Container>
        <SectionHeading id="expertise-title" title={t('pages.expertise.title')} intro={t('pages.expertise.intro')} />
        <div
          ref={tabs}
          role="tablist"
          aria-label={t('pages.expertise.groups')}
          onKeyDown={onKeyDown}
          className="flex flex-wrap gap-x-7 gap-y-1 border-b border-line"
        >
          {groups.map((group) => {
            const current = group.id === groupId;
            return (
              <button
                key={group.id}
                type="button"
                role="tab"
                id={`tab-${group.id}`}
                aria-selected={current}
                aria-controls="expertise-panel"
                tabIndex={current ? 0 : -1}
                onClick={() => openGroup(group.id)}
                className={cn(
                  'relative min-h-12 font-medium transition-colors duration-200',
                  'after:absolute after:inset-x-0 after:-bottom-px after:h-0.5 after:origin-left after:bg-brand after:transition-transform after:duration-300 after:ease-(--ease)',
                  current ? 'text-ink' : 'text-muted after:scale-x-0 hover:text-ink',
                )}
              >
                {group.name}
              </button>
            );
          })}
        </div>
        <div
          id="expertise-panel"
          role="tabpanel"
          aria-labelledby={`tab-${groupId}`}
          className="mt-8 grid items-start gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]"
        >
          <ul key={groupId} className="grid grid-cols-2 gap-x-2 gap-y-1 sm:grid-cols-3">
            {inGroup(groupId).map((item, i) => {
              const current = item.name === selected;
              return (
                <li key={item.name} className="rise-in" style={{ '--i': Math.min(i, 8) * 0.6 } as React.CSSProperties}>
                  <button
                    type="button"
                    aria-pressed={current}
                    onClick={() => setSelected(item.name)}
                    className={cn(
                      'group flex min-h-14 w-full items-center gap-3.5 rounded-[10px] px-3 py-2 text-left font-medium leading-tight transition-colors duration-200',
                      current ? 'bg-brand-faint text-brand-text' : 'hover:bg-bg-alt',
                    )}
                  >
                    <TechIcon
                      name={item.name}
                      className={cn(
                        'size-6 shrink-0 transition-[color,transform] duration-200 group-hover:scale-110',
                        current ? 'text-brand-text' : 'text-muted group-hover:text-ink',
                      )}
                    />
                    <span className="min-w-0 break-words">{item.name}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          <div aria-live="polite" className="border-t border-line pt-8 lg:sticky lg:top-24 lg:border-l lg:border-t-0 lg:pl-12 lg:pt-0">
            <Detail technology={technology} />
          </div>
        </div>
      </Container>
    </section>
  );
}
