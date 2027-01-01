import { ArrowRight } from 'lucide-react';
import { useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { PageHeader } from '@/components/common/PageHeader';
import { ProjectMedia } from '@/components/common/ProjectMedia';
import { skillIcons } from '@/components/common/skill-icons';
import { ArrowLink } from '@/components/ui/ArrowLink';
import { Container } from '@/components/ui/Container';
import { usePortfolio } from '@/context/portfolio-context';
import { usePageSeo } from '@/hooks/useSeo';
import { usePointerLight } from '@/hooks/usePointerLight';
import { t } from '@/text';
import type { Technology } from '@/types/content';
import { cn } from '@/utils/cn';
import { slugify } from '@/utils/format';
import { technologyEvidence, type TechnologyLevel } from '@/utils/projects';

/** Shape and colour both tell the levels apart. */
const marks: Record<TechnologyLevel, string> = {
  professional: 'bg-brand rounded-full',
  project: 'border-2 border-brand rounded-full',
  exploring: 'bg-accent rotate-45',
  familiar: 'border border-line-strong rounded-full',
};
const Mark = ({ level, className }: { level: TechnologyLevel; className?: string }) => (
  <span aria-hidden className={cn('inline-block size-2.5 shrink-0', marks[level], className)} />
);

const levels: TechnologyLevel[] = ['professional', 'project', 'exploring', 'familiar'];

function Icon({ name, className }: { name: string; className?: string }) {
  const Brand = skillIcons[name];
  if (Brand) return <Brand aria-hidden className={className} />;
  return (
    <span aria-hidden className={cn('grid place-items-center font-mono text-lg font-semibold', className)}>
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
      <Icon name={technology.name} className="size-12 text-brand-text" />
      <h3 className="mt-5 text-2xl leading-tight tracking-[-0.03em]">{technology.name}</h3>
      <p className="mt-2.5 flex items-center gap-2.5 font-medium">
        <Mark level={evidence.level} /> {t(`pages.skills.levels.${evidence.level}`)}
      </p>
      <p className="mt-1 text-[0.9375rem] text-muted">{t(`pages.skills.levelNotes.${evidence.level}`)}</p>
      {evidence.roles.length > 0 && (
        <p className="mt-4 text-[0.9375rem] text-muted">
          {t('pages.skills.roles')} <span className="text-ink">{evidence.roles.map((role) => role.organisation).join(t('comma'))}</span>
        </p>
      )}
      {evidence.projects.length > 0 && (
        <>
          <h4 className="mt-6 text-[0.9375rem] font-medium text-muted">{t('pages.skills.demonstrated')}</h4>
          <ul className="mt-2 space-y-1">
            {evidence.projects.slice(0, 3).map((project) => (
              <li key={project.slug}>
                <Link to={`/projects/${project.slug}`} className="group -mx-2 flex items-center gap-3.5 rounded-xl p-2 transition-colors hover:bg-brand-faint">
                  <span aria-hidden className="block w-20 shrink-0">
                    <ProjectMedia project={project} thumbnail className="rounded-lg" />
                  </span>
                  <span className="min-w-0 flex-1 font-medium leading-snug">{project.shortTitle ?? project.title}</span>
                  <ArrowRight aria-hidden className="size-4 shrink-0 text-muted transition-transform duration-200 group-hover:translate-x-0.5" />
                </Link>
              </li>
            ))}
          </ul>
          <ArrowLink to={`/projects?tech=${slugify(technology.name)}`} className="mt-2 text-[0.9375rem]">
            {t('pages.skills.browse', { name: technology.name })}
          </ArrowLink>
        </>
      )}
    </div>
  );
}

/** Categories on one side, their technologies in the middle, and the evidence for the chosen one beside them. */
function Studio({ start }: { start: string | null }) {
  const { technologyGroups, technologies, projects, experience } = usePortfolio();
  const groups = technologyGroups
    .map((group) => ({ ...group, items: technologies.filter((item) => item.group === group.id) }))
    .filter((group) => group.items.length > 0);
  const asked = technologies.find((item) => slugify(item.name) === start);
  const [groupId, setGroupId] = useState(asked?.group ?? groups[0]?.id);
  const [name, setName] = useState(asked?.name);
  const studio = usePointerLight<HTMLDivElement>();
  const tabs = useRef<HTMLDivElement>(null);
  const detail = useRef<HTMLDivElement>(null);

  const index = Math.max(0, groups.findIndex((group) => group.id === groupId));
  const group = groups[index];
  if (!group) return null;
  const selected = group.items.find((item) => item.name === name) ?? group.items[0];

  const open = (next: number) => {
    const target = groups[(next + groups.length) % groups.length];
    setGroupId(target.id);
    setName(undefined);
    const tab = tabs.current?.querySelector<HTMLElement>(`#tab-${target.id}`);
    tab?.focus();
    tab?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };
  const choose = (next: string) => {
    setName(next);
    // On a phone the details are below the technologies, so bring them into view.
    if (window.matchMedia('(width >= 64rem)').matches) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    requestAnimationFrame(() => detail.current?.scrollIntoView({ block: 'center', behavior: still ? 'auto' : 'smooth' }));
  };
  const onKeyDown = (event: React.KeyboardEvent) => {
    const next = { ArrowDown: index + 1, ArrowRight: index + 1, ArrowUp: index - 1, ArrowLeft: index - 1, Home: 0, End: groups.length - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    open(next);
  };

  return (
    <div ref={studio} className="edge lit rounded-[26px] bg-surface shadow-lift">
      <div className="relative z-[1] grid lg:grid-cols-[15.5rem_minmax(0,1fr)_20rem]">
        <div
          ref={tabs}
          role="tablist"
          aria-label={t('pages.skills.categories')}
          onKeyDown={onKeyDown}
          className="relative flex gap-1 overflow-x-auto border-b border-line p-3 [scrollbar-width:none] lg:flex-col lg:gap-0 lg:border-b-0 lg:border-r lg:p-4"
        >
          <span
            aria-hidden
            className="absolute left-4 right-4 top-4 hidden h-13 rounded-xl bg-brand-faint transition-transform duration-350 ease-(--ease) lg:block"
            style={{ transform: `translateY(${index * 100}%)` }}
          />
          {groups.map((item, i) => (
            <button
              key={item.id}
              id={`tab-${item.id}`}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-controls="studio-panel"
              tabIndex={i === index ? 0 : -1}
              onClick={() => open(i)}
              className={cn(
                'relative flex min-h-11 shrink-0 items-center justify-between gap-3 whitespace-nowrap rounded-xl px-3.5 text-[0.9375rem] font-medium transition-colors duration-200 lg:h-13 lg:whitespace-normal lg:text-left lg:leading-tight',
                i === index ? 'bg-brand-faint text-ink lg:bg-transparent' : 'text-muted hover:text-ink',
              )}
            >
              {item.name}
              {item.items.every((technology) => technology.exploring) && <Mark level="exploring" className="size-2" />}
            </button>
          ))}
        </div>
        <div id="studio-panel" role="tabpanel" aria-labelledby={`tab-${group.id}`} className="relative min-h-72 p-5 sm:p-8 lg:min-h-[36rem]">
          <div aria-hidden className="grid-lines absolute inset-0 [mask:radial-gradient(closest-side,#000,transparent)]" />
          <h2 className="relative text-xl tracking-[-0.02em]">{group.name}</h2>
          <p className="relative mt-1 text-[0.9375rem] text-muted">{t('pages.skills.choose')}</p>
          <ul key={group.id} className="relative mt-6 grid grid-cols-2 gap-x-2 gap-y-3 min-[420px]:grid-cols-3 sm:grid-cols-4 lg:mt-10 lg:grid-cols-3 xl:grid-cols-4">
            {group.items.map((item, i) => {
              const on = item === selected;
              const { level } = technologyEvidence(item, projects, experience);
              return (
                <li key={item.name} className="rise-in" style={{ '--i': i * 0.5 } as React.CSSProperties}>
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => choose(item.name)}
                    className={cn(
                      'group relative flex size-full min-h-31 flex-col items-center justify-start gap-3 rounded-2xl px-2 pb-3 pt-6 text-center text-[0.9375rem] font-medium leading-tight transition-colors duration-200',
                      on ? 'bg-brand-faint text-ink' : 'text-muted hover:text-ink',
                    )}
                  >
                    <Icon
                      name={item.name}
                      className={cn('size-10 transition-[transform,color] duration-300 ease-(--ease) group-hover:-translate-y-1', on ? 'text-brand-text' : 'group-hover:text-accent-text')}
                    />
                    {item.name}
                    <Mark level={level} className="absolute right-3 top-3 size-2" />
                    <span className="sr-only">, {t(`pages.skills.levels.${level}`)}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
        <div ref={detail} aria-live="polite" className="border-t border-line bg-bg-alt/60 p-6 sm:p-8 lg:rounded-r-[26px] lg:border-l lg:border-t-0 lg:p-7">
          <Detail technology={selected} />
        </div>
      </div>
    </div>
  );
}

export function SkillsPage() {
  usePageSeo('skills');
  const [params] = useSearchParams();
  const tech = params.get('tech');
  return (
    <>
      <PageHeader
        title={t('pages.skills.pageTitle')}
        intro={t('pages.skills.pageIntro')}
        path="/skills"
        label={t('nav.skills')}
        className="pb-10 md:pb-12"
        aside={
          <ul aria-label={t('pages.skills.legend')} className="grid grid-cols-2 gap-x-6 gap-y-2.5 text-[0.9375rem] text-muted lg:justify-self-end">
            {levels.map((level) => (
              <li key={level} className="flex items-center gap-2.5 leading-tight">
                <Mark level={level} /> {t(`pages.skills.levels.${level}`)}
              </li>
            ))}
          </ul>
        }
      />
      <Container className="pb-20 md:pb-28">
        <Studio key={tech} start={tech} />
      </Container>
    </>
  );
}
