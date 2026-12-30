import { ExperienceList } from '@/components/common/ExperienceList';
import { ArrowLink } from '@/components/ui/ArrowLink';
import { Container } from '@/components/ui/Container';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { usePortfolio } from '@/context/portfolio-context';
import { t } from '@/text';

export function ExperiencePreview() {
  const { experience } = usePortfolio();
  return (
    <section id="experience" aria-labelledby="experience-title" className="border-y border-line bg-bg-alt py-20 md:py-28">
      <Container>
        <SectionHeading
          id="experience-title"
          title={t('pages.experience.title')}
          action={<ArrowLink to="/experience">{t('pages.experience.more')}</ArrowLink>}
        />
        <ExperienceList roles={experience.filter((role) => !role.nonTechnical)} />
      </Container>
    </section>
  );
}
