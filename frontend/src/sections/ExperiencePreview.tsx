import { useTranslation } from 'react-i18next';
import { ExperienceList } from '@/components/common/ExperienceList';
import { ArrowLink } from '@/components/ui/ArrowLink';
import { Container } from '@/components/ui/Container';
import { usePortfolio } from '@/context/portfolio-context';

export function ExperiencePreview() {
  const { t } = useTranslation();
  const { experience } = usePortfolio();
  return (
    <section id="experience" aria-labelledby="experience-title" className="border-t border-line bg-surface py-16 md:py-24">
      <Container className="grid gap-x-14 gap-y-8 lg:grid-cols-[17rem_minmax(0,1fr)]">
        <div>
          <h2 id="experience-title" className="text-heading">
            {t('pages.experience.title')}
          </h2>
          <ArrowLink to="/experience" className="mt-3">
            {t('pages.experience.more')}
          </ArrowLink>
        </div>
        <ExperienceList roles={experience.filter((role) => !role.nonTechnical)} />
      </Container>
    </section>
  );
}
