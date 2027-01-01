import { ProjectCard } from '@/components/common/ProjectCard';
import { ProjectFeature } from '@/components/common/ProjectFeature';
import { ArrowLink } from '@/components/ui/ArrowLink';
import { Container } from '@/components/ui/Container';
import { Reveal } from '@/components/ui/Reveal';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { usePortfolio } from '@/context/portfolio-context';
import { t } from '@/text';
import { cn } from '@/utils/cn';

/** One wide project, then a tall one beside a pair of rows. Which ones, and how many, is set in the dashboard. */
export function FeaturedProjects() {
  const { projects, settings } = usePortfolio();
  const [first, second, ...rest] = projects.filter((project) => project.featured).slice(0, settings.homepageProjects);
  if (!first) return null;

  return (
    <section id="projects" aria-labelledby="projects-title" className="section bg-bg-alt">
      <Container>
        <SectionHeading
          id="projects-title"
          title={t('pages.projects.title')}
          action={<ArrowLink to="/projects">{t('actions.allProjects', { total: projects.length })}</ArrowLink>}
        />
        <Reveal>
          <ProjectFeature project={first} />
        </Reveal>
        {second && (
          <div className={cn('mt-14 grid gap-x-14 gap-y-14 md:mt-20', rest.length > 0 && 'lg:grid-cols-2')}>
            <Reveal>
              <ProjectCard project={second} />
            </Reveal>
            <ul className="space-y-14 lg:space-y-10">
              {rest.map((project, i) => (
                <li key={project.slug} className="lg:border-line lg:not-first:border-t lg:not-first:pt-10">
                  <Reveal index={i + 1}>
                    <ProjectCard project={project} layout="row" />
                  </Reveal>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Container>
    </section>
  );
}
