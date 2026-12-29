import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { skillIcons } from '@/components/common/skill-icons';
import { ArrowLink } from '@/components/ui/ArrowLink';
import { Container } from '@/components/ui/Container';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { usePortfolio } from '@/context/portfolio-context';
import type { Technology } from '@/types/content';
import { cn } from '@/utils/cn';
import { slugify } from '@/utils/format';
import { technologyEvidence, type TechnologyLevel } from '@/utils/projects';

/** Levels differ by shape as well as color: solid, outlined, hollow round, small dot. */
const levelMarks: Record<TechnologyLevel, string> = {
  professional: 'rotate-45 bg-brand',
  project: 'rotate-45 border-2 border-brand',
  exploring: 'rounded-full border-2 border-accent',
  familiar: 'scale-75 rounded-full bg-line-strong',
};
const levels = Object.keys(levelMarks) as TechnologyLevel[];

const LevelMark = ({ level }: { level: TechnologyLevel }) => (
  <span aria-hidden className={cn('inline-block size-2.5 shrink-0', levelMarks[level])} />
);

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
  const { t } = useTranslation();
  const { projects, experience } = usePortfolio();
  const evidence = technologyEvidence(technology, projects, experience);
  return (
    <div aria-live="polite" className="card p-6 lg:sticky lg:top-24">
      <div className="flex items-center gap-4">
        <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-brand-faint text-brand-text">
          <TechIcon name={technology.name} className="size-6" />
        </span>
        <h3 className="text-2xl leading-tight">{technology.name}</h3>
      </div>
      <p className="mt-4 flex items-center gap-2.5 font-medium">
        <LevelMark level={evidence.level} /> {t(`pages.expertise.levels.${evidence.level}`)}
      </p>
      <p className="mt-1 text-[0.9375rem] text-muted">{t(`pages.expertise.levelNotes.${evidence.level}`)}</p>
      {evidence.roles.length > 0 && (
        <>
          <h4 className="mt-5 font-sans text-[0.9375rem] font-medium text-muted">{t('pages.expertise.roles')}</h4>
          <ul className="mt-1">
            {evidence.roles.map((role) => (
              <li key={role.id} className="py-0.5">
                {role.organisation}
              </li>
            ))}
          </ul>
        </>
      )}
      {evidence.projects.length > 0 && (
        <>
          <h4 className="mt-5 font-sans text-[0.9375rem] font-medium text-muted">{t('pages.expertise.usedIn')}</h4>
          <ul className="mt-1">
            {evidence.projects.slice(0, 3).map((project) => (
              <li key={project.slug}>
                <Link to={`/projects/${project.slug}`} className="inline-flex min-h-8 items-center hover:text-brand-text">
                  <span className="link">{project.shortTitle ?? project.title}</span>
                </Link>
              </li>
            ))}
          </ul>
          <ArrowLink to={`/projects?tech=${slugify(technology.name)}`} className="mt-2">
            {t('pages.expertise.browse', { name: technology.name })}
          </ArrowLink>
        </>
      )}
    </div>
  );
}

export function Expertise() {
  const { t } = useTranslation();
  const { technologyGroups, technologies, projects, experience } = usePortfolio();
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
    <section id="expertise" aria-labelledby="expertise-title" className="py-16 md:py-24">
      <Container>
        <SectionHeading id="expertise-title" title={t('pages.expertise.title')} intro={t('pages.expertise.intro')} />
        <div
          ref={tabs}
          role="tablist"
          aria-label={t('pages.expertise.groups')}
          onKeyDown={onKeyDown}
          className="flex flex-wrap gap-2"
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
                  'min-h-11 rounded-full border px-4 text-[0.9375rem] font-medium transition-colors',
                  current
                    ? 'border-transparent bg-brand-solid text-white'
                    : 'border-line bg-surface text-muted hover:border-line-strong hover:text-ink',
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
          className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]"
        >
          <div>
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {inGroup(groupId).map((item) => {
                const { level } = technologyEvidence(item, projects, experience);
                const current = item.name === selected;
                return (
                  <li key={item.name}>
                    <button
                      type="button"
                      aria-pressed={current}
                      onClick={() => setSelected(item.name)}
                      className={cn(
                        'flex size-full min-h-24 flex-col justify-between gap-3 rounded-2xl border p-4 text-left transition-colors',
                        current ? 'border-brand bg-brand-faint' : 'border-line bg-surface hover:border-line-strong',
                      )}
                    >
                      <span className="flex w-full items-center justify-between">
                        <TechIcon name={item.name} className="size-6 text-brand-text" />
                        <LevelMark level={level} />
                      </span>
                      <span className="font-medium leading-tight">
                        {item.name}
                        <span className="sr-only">, {t(`pages.expertise.levels.${level}`)}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <ul aria-hidden className="mt-5 flex flex-wrap gap-x-6 gap-y-1.5 text-[0.9375rem] text-muted">
              {levels.map((level) => (
                <li key={level} className="flex items-center gap-2.5">
                  <LevelMark level={level} /> {t(`pages.expertise.levels.${level}`)}
                </li>
              ))}
            </ul>
          </div>
          <Detail technology={technology} />
        </div>
      </Container>
    </section>
  );
}
