import { useTranslation } from 'react-i18next';
import { ArrowLink } from '@/components/ui/ArrowLink';
import { Container } from '@/components/ui/Container';
import { Reveal } from '@/components/ui/Reveal';
import { usePortfolio } from '@/context/portfolio-context';

export function AboutPreview() {
  const { t } = useTranslation();
  const { profile } = usePortfolio();
  return (
    <section id="about" aria-labelledby="about-title" className="py-16 md:py-24">
      <Container>
        <Reveal className="grid gap-x-14 gap-y-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
          <div>
            <h2 id="about-title" className="text-heading">
              {t('pages.about.title')}
            </h2>
            <p className="mt-5 font-display text-lead font-medium">{profile.about.lead}</p>
          </div>
          <div className="space-y-4 text-lg text-muted lg:pt-2">
            {profile.about.short.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
            <ArrowLink to="/about">{t('pages.about.more')}</ArrowLink>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
