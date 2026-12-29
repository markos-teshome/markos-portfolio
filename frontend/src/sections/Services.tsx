import { Globe, GraduationCap, Layers, Plug, Smartphone, Wrench } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ArrowLink } from '@/components/ui/ArrowLink';
import { BulletList } from '@/components/ui/BulletList';
import { Container } from '@/components/ui/Container';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { usePortfolio } from '@/context/portfolio-context';
import type { Service } from '@/types/content';

const icons = {
  globe: Globe,
  layers: Layers,
  smartphone: Smartphone,
  plug: Plug,
  graduation: GraduationCap,
  wrench: Wrench,
} satisfies Record<Service['icon'], unknown>;

export function Services() {
  const { t } = useTranslation();
  const { services } = usePortfolio();
  return (
    <section id="services" aria-labelledby="services-title" className="bg-bg-alt py-16 md:py-24">
      <Container>
        <SectionHeading id="services-title" title={t('pages.services.title')} intro={t('pages.services.intro')} />
        <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {services.map((service) => {
            const Icon = icons[service.icon];
            return (
              <li key={service.id} className="card flex flex-col p-6 md:p-7">
                <h3 className="flex items-center gap-3 text-xl leading-snug">
                  <Icon aria-hidden className="size-6 shrink-0 text-brand-text" strokeWidth={1.75} />
                  {service.title}
                </h3>
                <p className="mt-3 text-muted">{service.description}</p>
                <BulletList
                  items={service.deliverables}
                  label={t('pages.services.deliverables')}
                  className="mb-4 mt-4 space-y-1 text-[0.9375rem]"
                />
                <ArrowLink to={`/contact?service=${service.id}#contact-form`} className="mt-auto">
                  {t('actions.discuss')}
                  <span className="sr-only">: {service.title}</span>
                </ArrowLink>
              </li>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}
