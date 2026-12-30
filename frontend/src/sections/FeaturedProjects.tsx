import { ProjectCard } from '@/components/common/ProjectCard';
import { ArrowLink } from '@/components/ui/ArrowLink';
import { Container } from '@/components/ui/Container';
import { Reveal } from '@/components/ui/Reveal';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { usePortfolio } from '@/context/portfolio-context';
import { t } from '@/text';
import type { Project } from '@/types/content';
import { cn } from '@/utils/cn';

/** Pairs of uneven width, wide side alternating. A project left over gets a row of its own. */
const pairsOf = (projects: Project[]) =>
  Array.from({ length: Math.ceil(projects.length / 2) }, (_, i) => projects.slice(i * 2, i * 2 + 2));

/** One large project, then the others. Which ones, and how many, is set in the dashboard. */
export function FeaturedProjects() {
  const { projects, settings } = usePortfolio();
  const [first, ...rest] = projects.filter((project) => project.featured).slice(0, settings.homepageProjects);
  if (!first) return null;

  return (
    <section id="projects" aria-labelledby="projects-title" className="border-y border-line bg-bg-alt py-20 md:py-28">
      <Container>
        <SectionHeading
          id="projects-title"
          title={t('pages.projects.title')}
          intro={t('pages.projects.intro')}
          action={<ArrowLink to="/projects">{t('actions.allProjects', { total: projects.length })}</ArrowLink>}
        />
        <Reveal>
          <ProjectCard project={first} layout="feature" />
        </Reveal>
        {pairsOf(rest).map((pair, row) => (
          <ul
            key={pair[0].slug}
            className={cn(
              'mt-16 grid gap-x-10 gap-y-16 md:mt-20',
              pair.length === 2 &&
                (row % 2 ? 'md:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]' : 'md:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]'),
            )}
          >
            {pair.map((project, i) => (
              <li key={project.slug}>
                <Reveal index={i} className="h-full">
                  <ProjectCard
                    project={project}
                    layout={pair.length === 1 ? 'row' : 'stacked'}
                    mediaClassName={pair.length === 2 ? 'md:aspect-auto md:h-[clamp(15rem,27vw,22rem)]' : undefined}
                  />
                </Reveal>
              </li>
            ))}
          </ul>
        ))}
      </Container>
    </section>
  );
}
