import { useTranslation } from 'react-i18next';
import { ProjectCard } from '@/components/common/ProjectCard';
import { ArrowLink } from '@/components/ui/ArrowLink';
import { Container } from '@/components/ui/Container';
import { Reveal } from '@/components/ui/Reveal';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { usePortfolio } from '@/context/portfolio-context';

/** One large project, then the rest in a row. How many is a content setting. */
export function FeaturedProjects() {
  const { t } = useTranslation();
  const { projects, settings } = usePortfolio();
  const [first, ...rest] = projects.filter((project) => project.featured).slice(0, settings.homepageProjects);
  if (!first) return null;

  return (
    <section id="projects" aria-labelledby="projects-title" className="bg-bg-alt py-16 md:py-24">
      <Container>
        <SectionHeading
          id="projects-title"
          title={t('pages.projects.title')}
          intro={t('pages.projects.intro')}
          action={<ArrowLink to="/projects">{t('actions.allProjects', { total: projects.length })}</ArrowLink>}
        />
        <Reveal>
          <ProjectCard project={first} layout="wide" />
        </Reveal>
        <ul className="mt-5 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {rest.map((project) => (
            <li key={project.slug}>
              <Reveal className="h-full">
                <ProjectCard project={project} />
              </Reveal>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
