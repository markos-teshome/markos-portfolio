import { Link } from 'react-router';
import { skillIcons } from '@/components/common/skill-icons';
import { ArrowLink } from '@/components/ui/ArrowLink';
import { Container } from '@/components/ui/Container';
import { Reveal } from '@/components/ui/Reveal';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { usePortfolio } from '@/context/portfolio-context';
import { t } from '@/text';
import { slugify } from '@/utils/format';
import { technologyEvidence } from '@/utils/projects';

const SHOWN = 10;

/** The technologies with the most work behind them, set large, and the ones I am studying. */
export function SkillsPreview() {
  const { technologies, projects, experience } = usePortfolio();
  const weight = (item: (typeof technologies)[number]) => {
    const { projects: used, roles } = technologyEvidence(item, projects, experience);
    // Work that names the technology counts before work that only implies it, as Django implies SQL.
    const named = [...used, ...roles].filter((work) => work.technologies.includes(item.name)).length;
    return named + (used.length + roles.length) / 100;
  };
  const main = technologies
    .filter((item) => !item.exploring && weight(item) > 0)
    .sort((a, b) => weight(b) - weight(a))
    .slice(0, SHOWN);
  const exploring = technologies.filter((item) => item.exploring);

  return (
    <section id="skills" aria-labelledby="skills-title" className="section bg-bg-alt">
      <Container>
        <SectionHeading id="skills-title" title={t('pages.skills.title')} action={<ArrowLink to="/skills">{t('pages.skills.more')}</ArrowLink>} />
        <Reveal>
          <ul className="flex flex-wrap items-center gap-x-[0.9em] gap-y-1 text-[clamp(1.625rem,1rem+2.4vw,3.25rem)] font-semibold leading-[1.25] tracking-[-0.04em]">
            {main.map((item) => {
              const Icon = skillIcons[item.name];
              return (
                <li key={item.name}>
                  <Link to={`/skills?tech=${slugify(item.name)}`} className="group inline-flex items-center gap-[0.3em] transition-colors duration-200 hover:text-brand-text">
                    {Icon && <Icon aria-hidden className="size-[0.62em] text-muted transition-colors duration-200 group-hover:text-accent-text" />}
                    {item.name}
                  </Link>
                </li>
              );
            })}
          </ul>
          {exploring.length > 0 && (
            <p className="mt-10 flex flex-wrap items-baseline gap-x-5 gap-y-1 border-t border-line pt-6 text-lg">
              <span className="font-mono text-[0.8125rem] text-accent-text">{t('pages.skills.learning')}</span>
              <span className="text-muted">{exploring.map((item) => item.name).join(t('comma'))}</span>
            </p>
          )}
        </Reveal>
      </Container>
    </section>
  );
}
