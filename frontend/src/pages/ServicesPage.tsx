import { Globe, GraduationCap, Layers, Plug, Smartphone, Wrench } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { ArrowLink } from '@/components/ui/ArrowLink';
import { Container } from '@/components/ui/Container';
import { usePortfolio } from '@/context/portfolio-context';
import { usePointerLight } from '@/hooks/usePointerLight';
import { usePageSeo } from '@/hooks/useSeo';
import { t } from '@/text';
import type { Service } from '@/types/content';
import { cn } from '@/utils/cn';

const icons = {
  globe: Globe,
  layers: Layers,
  smartphone: Smartphone,
  plug: Plug,
  graduation: GraduationCap,
  wrench: Wrench,
} satisfies Record<Service['icon'], unknown>;

function ServicePanel({ service, wide }: { service: Service; wide: boolean }) {
  const panel = usePointerLight<HTMLLIElement>();
  const Icon = icons[service.icon];
  return (
    <li ref={panel} className={cn('lit relative flex flex-col overflow-hidden rounded-[22px] border border-line bg-surface p-7 md:p-9', wide ? 'md:col-span-7' : 'md:col-span-5')}>
      <Icon aria-hidden className="absolute -bottom-8 -right-6 size-44 text-brand opacity-[0.09]" strokeWidth={1} />
      <Icon aria-hidden className="size-8 text-accent-text" strokeWidth={1.4} />
      <h2 className="mt-8 text-[clamp(1.5rem,1.2rem+1.1vw,2.125rem)] leading-tight">{service.title}</h2>
      <p className="mt-3 max-w-[30rem] text-muted">{service.description}</p>
      <ul aria-label={t('pages.services.deliverables')} className="mb-5 mt-6 flex flex-wrap gap-x-5 gap-y-1 font-mono text-[0.8125rem]">
        {service.deliverables.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      <ArrowLink to={`/contact?service=${service.id}#contact-form`} className="relative z-[1] mt-auto self-start">
        {t('actions.discuss')}
        <span className="sr-only">: {service.title}</span>
      </ArrowLink>
    </li>
  );
}

export function ServicesPage() {
  usePageSeo('services');
  const { services } = usePortfolio();
  return (
    <>
      <PageHeader title={t('pages.services.pageTitle')} intro={t('pages.services.intro')} path="/services" label={t('nav.services')} />
      <Container className="pb-20 md:pb-28">
        <ul className="grid gap-4 md:grid-cols-12">
          {services.map((service, i) => (
            <ServicePanel key={service.id} service={service} wide={i % 4 === 0 || i % 4 === 3} />
          ))}
        </ul>
      </Container>
    </>
  );
}
