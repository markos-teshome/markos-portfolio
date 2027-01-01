import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router';
import { ArrowLink } from '@/components/ui/ArrowLink';
import { Container } from '@/components/ui/Container';
import { Reveal } from '@/components/ui/Reveal';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { usePortfolio } from '@/context/portfolio-context';
import { useFormat } from '@/hooks/useFormat';
import { t } from '@/text';

/** The three latest software roles, one line of result each. */
export function ExperiencePreview() {
  const { period } = useFormat();
  const { experience } = usePortfolio();
  return (
    <section id="experience" aria-labelledby="experience-title" className="section">
      <Container>
        <SectionHeading id="experience-title" title={t('pages.experience.title')} action={<ArrowLink to="/experience">{t('pages.experience.more')}</ArrowLink>} />
        <ol className="border-b border-line">
          {experience
            .filter((role) => !role.nonTechnical)
            .slice(0, 3)
            .map((role, i) => (
              <li key={role.id}>
                <Reveal index={i} className="group relative grid gap-x-10 gap-y-2 border-t border-line py-7 md:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)_2.25rem] md:py-9">
                  <div>
                    <h3 className="text-2xl leading-tight tracking-[-0.03em] md:text-[1.75rem]">
                      <Link to={`/experience#role-${role.id}`} className="transition-colors duration-200 after:absolute after:inset-0 group-hover:text-brand-text">
                        {role.organisation}
                      </Link>
                    </h3>
                    <p className="mt-1.5 text-muted">{role.role}</p>
                  </div>
                  <div>
                    <p className="text-lg leading-relaxed">{(role.achievements.find((item) => item.highlight) ?? role.achievements[0])?.text ?? role.summary}</p>
                    <p className="mt-1.5 font-mono text-[0.8125rem] text-muted">{period(role.start, role.end)}</p>
                  </div>
                  <ArrowUpRight aria-hidden className="hidden size-6 text-muted transition-[transform,color] duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-brand-text md:block" />
                </Reveal>
              </li>
            ))}
        </ol>
      </Container>
    </section>
  );
}
