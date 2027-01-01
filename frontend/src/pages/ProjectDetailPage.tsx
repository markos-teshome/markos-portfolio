import { ArrowLeft, ArrowRight, Award } from 'lucide-react';
import type { ReactNode } from 'react';
import { t } from '@/text';
import { Link, useParams } from 'react-router';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { ProjectCard } from '@/components/common/ProjectCard';
import { ProjectLinks } from '@/components/common/ProjectLinks';
import { ProjectStage } from '@/components/common/ProjectStage';
import { ProjectVideo } from '@/components/common/ProjectVideo';
import { ShareProject } from '@/components/common/ShareProject';
import { TechList } from '@/components/common/TechList';
import { tintOf } from '@/components/art/tints';
import { Backdrop } from '@/components/ui/Backdrop';
import { Badge } from '@/components/ui/Badge';
import { BulletList } from '@/components/ui/BulletList';
import { Container } from '@/components/ui/Container';
import { usePortfolio } from '@/context/portfolio-context';
import { useActiveSection } from '@/hooks/useActiveSection';
import { useFormat } from '@/hooks/useFormat';
import { useSeo } from '@/hooks/useSeo';
import type { Project } from '@/types/content';
import { cn } from '@/utils/cn';
import { relatedProjects } from '@/utils/projects';
import { projectMeta } from '@/utils/seo';
import { NotFoundPage } from './NotFoundPage';

const Prose = ({ items }: { items: string[] }) => (
  <div className="space-y-4">
    {items.map((text) => (
      <p key={text}>{text}</p>
    ))}
  </div>
);

/** The sections of a case study, in reading order. Sections without content are left out. */
function useSections(project: Project): { id: string; title: string; body: ReactNode }[] {
  const p = project;
  const all: [id: string, title: string, body: ReactNode][] = [
    ['overview', t('pages.project.overview'), p.overview && <Prose items={p.overview} />],
    ['problem', t('pages.project.problem'), p.problem && <Prose items={p.problem} />],
    ['objectives', t('pages.project.objectives'), p.objectives && <BulletList items={p.objectives} />],
    ['solution', t('pages.project.solution'), p.solution && <Prose items={p.solution} />],
    ['video', t('pages.project.video'), p.video && <ProjectVideo video={p.video} />],
    [
      'features',
      t('pages.project.features'),
      p.features.length > 0 && <BulletList items={p.features} className="grid gap-x-8 gap-y-2.5 space-y-0 sm:grid-cols-2" />,
    ],
    [
      'architecture',
      t('pages.project.architecture'),
      p.architecture && (
        <ol className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface text-base">
          {p.architecture.map((row) => (
            <li key={row.layer} className="grid gap-x-6 gap-y-0.5 px-5 py-4 sm:grid-cols-[7rem_1fr_1fr]">
              <span className="font-semibold text-brand-text">{row.layer}</span>
              <span className="font-medium">{row.tech}</span>
              <span className="text-muted">{row.purpose}</span>
            </li>
          ))}
        </ol>
      ),
    ],
    ['team', t('pages.project.team'), p.team && <p>{p.team}</p>],
    ['responsibilities', t('pages.project.responsibilities'), p.responsibilities && <BulletList items={p.responsibilities} />],
    [
      'challenges',
      t('pages.project.challenges'),
      p.challenges && (
        <dl className="space-y-6">
          {p.challenges.map((item) => (
            <div key={item.challenge}>
              <dt className="font-medium">{item.challenge}</dt>
              <dd className="mt-1 text-muted">{item.response}</dd>
            </div>
          ))}
        </dl>
      ),
    ],
    ['results', t('pages.project.results'), p.results && <Prose items={p.results} />],
    ['lessons', t('pages.project.lessons'), p.lessons && <BulletList items={p.lessons} />],
  ];
  return all.filter(([, , body]) => Boolean(body)).map(([id, title, body]) => ({ id, title, body }));
}

function CaseStudy({ project }: { project: Project }) {
  const { period } = useFormat();
  const { projects, categories, profile } = usePortfolio();
  useSeo(projectMeta(project, profile.fullName));

  const index = projects.indexOf(project);
  const previous = projects[index - 1];
  const next = projects[index + 1];
  const related = relatedProjects(projects, project);
  const sections = useSections(project);
  const reading = useActiveSection(sections.map((section) => section.id), true);
  const facts = [
    [
      t('pages.project.category'),
      project.categories.map((id) => categories.find((item) => item.id === id)?.name).filter(Boolean).join(t('comma')),
    ],
    [t('pages.project.context'), project.context],
    [t('pages.project.period'), project.start && period(project.start, project.end ?? project.start)],
  ].filter((fact): fact is [string, string] => Boolean(fact[1]));

  return (
    <article>
      <div className={cn('page-top', tintOf(project.art))}>
        <div aria-hidden className="absolute inset-0 -z-20 bg-[linear-gradient(var(--t-bg),transparent)] opacity-70 print:hidden" />
        <Backdrop />
        <Container className="pb-14 pt-6 md:pt-10">
          <Breadcrumbs
            items={[
              { label: t('nav.projects'), path: '/projects' },
              { label: project.shortTitle ?? project.title, path: `/projects/${project.slug}` },
            ]}
          />
          <header className="rise-in mt-8 max-w-5xl md:mt-14">
            {project.status && (
              <Badge tone={project.status === 'live' ? 'positive' : 'neutral'}>{t(`status.${project.status}`)}</Badge>
            )}
            <h1 className="mt-4 text-title">{project.title}</h1>
            <p className="mt-5 max-w-3xl text-xl leading-relaxed text-muted">{project.summary}</p>
            {project.achievement && (
              <p className="mt-5 flex items-start gap-2.5 text-lg font-medium text-gold">
                <Award aria-hidden className="mt-1 size-5 shrink-0" />
                {project.achievement}
              </p>
            )}
            <div className="mt-8 flex flex-wrap gap-3">
              <ProjectLinks project={project} />
              <ShareProject project={project} />
            </div>
          </header>
          <div className="mt-12 md:mt-16">
            <ProjectStage project={project} />
            <dl className="mt-10 grid gap-x-10 gap-y-7 border-t border-line pt-7 sm:grid-cols-2 lg:grid-flow-col lg:auto-cols-fr lg:grid-cols-none">
              {facts.map(([label, value]) => (
                <div key={label}>
                  <dt className="font-mono text-[0.8125rem] text-accent-text">{label}</dt>
                  <dd className="mt-1 font-medium leading-snug">{value}</dd>
                </div>
              ))}
              {project.technologies.length > 0 && (
                <div className="sm:col-span-2">
                  <dt className="font-mono text-[0.8125rem] text-accent-text">{t('pages.project.technologies')}</dt>
                  <dd className="mt-2">
                    <TechList items={project.technologies} />
                  </dd>
                </div>
              )}
            </dl>
          </div>
        </Container>
      </div>

      <Container className="grid gap-x-14 pb-6 lg:grid-cols-[17rem_minmax(0,1fr)]">
        <nav aria-label={t('pages.project.onThisPage')} className="sticky top-24 hidden self-start py-10 lg:block">
          <p className="font-medium">{t('pages.project.onThisPage')}</p>
          <ul className="mt-2 border-l border-line">
            {sections.map((section) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  className={cn(
                    '-ml-px flex min-h-9 items-center border-l pl-4 transition-colors duration-200 hover:text-ink',
                    reading === section.id ? 'border-brand font-medium text-ink' : 'border-transparent text-muted',
                  )}
                >
                  {section.title}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="[&>section+section:not([id=responsibilities]):not(#responsibilities+section)]:border-t [&>section]:border-line">
          {sections.map((section) => (
            <section key={section.id} id={section.id} aria-labelledby={`${section.id}-title`} className={cn(
                'text-lg [&>*]:max-w-3xl',
                // What I did myself stands out from what the team did.
                section.id === 'responsibilities' ? 'my-8 rounded-[20px] border border-brand/40 bg-brand-faint p-6 md:p-10' : 'py-10 md:py-12',
              )}>
              <h2 id={`${section.id}-title`} className="mb-4 text-2xl md:text-3xl">
                {section.title}
              </h2>
              {section.body}
            </section>
          ))}
        </div>
      </Container>

      {related.length > 0 && (
        <section aria-labelledby="related-title" className="border-y border-line bg-bg-alt py-16 md:py-24">
          <Container>
            <h2 id="related-title" className="mb-10 text-heading">
              {t('pages.project.related')}
            </h2>
            <div className="grid gap-x-10 gap-y-14 md:grid-cols-2">
              {related.map((item) => (
                <ProjectCard key={item.slug} project={item} />
              ))}
            </div>
          </Container>
        </section>
      )}

      <nav aria-label={t('pages.project.more')}>
        <Container className="grid grid-cols-2 gap-6 py-10">
          {previous ? (
            <Link to={`/projects/${previous.slug}`} className="group flex flex-col items-start gap-1">
              <span className="flex items-center gap-2 text-muted">
                <ArrowLeft aria-hidden className="size-4 transition-transform duration-200 group-hover:-translate-x-1" /> {t('pages.project.previous')}
              </span>
              <span className="text-lg font-semibold leading-snug group-hover:text-brand-text md:text-xl">
                {previous.shortTitle ?? previous.title}
              </span>
            </Link>
          ) : (
            <span />
          )}
          {next && (
            <Link to={`/projects/${next.slug}`} className="group flex flex-col items-end gap-1 text-right">
              <span className="flex items-center gap-2 text-muted">
                {t('pages.project.next')} <ArrowRight aria-hidden className="size-4 transition-transform duration-200 group-hover:translate-x-1" />
              </span>
              <span className="text-lg font-semibold leading-snug group-hover:text-brand-text md:text-xl">
                {next.shortTitle ?? next.title}
              </span>
            </Link>
          )}
        </Container>
      </nav>
    </article>
  );
}

export function ProjectDetailPage() {
  const { slug } = useParams();
  const { projects } = usePortfolio();
  const project = projects.find((item) => item.slug === slug);
  return project ? <CaseStudy key={project.slug} project={project} /> : <NotFoundPage />;
}
