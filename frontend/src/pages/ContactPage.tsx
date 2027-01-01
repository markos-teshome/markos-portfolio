import { Copy, MapPin } from 'lucide-react';
import { t } from '@/text';
import { useSearchParams } from 'react-router';
import { NeuralNetwork } from '@/components/art/NeuralNetwork';
import { Availability } from '@/components/common/Availability';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { ContactForm } from '@/components/common/ContactForm';
import { SocialLinks } from '@/components/common/SocialLinks';
import { Backdrop } from '@/components/ui/Backdrop';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { Stressed } from '@/components/ui/Stressed';
import { usePortfolio } from '@/context/portfolio-context';
import { useCopy } from '@/hooks/useCopy';
import { usePageSeo } from '@/hooks/useSeo';
import type { ContactValues } from '@/services/contact';
import { isInquiryType } from '@/services/contact-types';
import type { Service } from '@/types/content';

/** Links elsewhere on the site prefill the form through ?type= and ?service=. */
function defaultsFrom(params: URLSearchParams, services: Service[]): Partial<ContactValues> {
  const service = services.find((item) => item.id === params.get('service'));
  if (service) return { inquiryType: 'freelance', subject: service.title };
  const type = params.get('type');
  return isInquiryType(type) ? { inquiryType: type } : {};
}

export function ContactPage() {
  usePageSeo('contact');
  const { contact, services, settings } = usePortfolio();
  const [params] = useSearchParams();
  const copy = useCopy();

  return (
    <div className="page-top overflow-hidden">
      <Backdrop side="left" />
      <NeuralNetwork className="opacity-60 [mask:linear-gradient(100deg,#000_20%,transparent_70%)]" />
      <Container className="pb-20 pt-6 md:pb-28 md:pt-10">
        <Breadcrumbs items={[{ label: t('nav.contact'), path: '/contact' }]} />
        <div className="mt-8 grid grid-cols-1 items-start gap-x-16 gap-y-12 md:mt-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
          <div className="lg:sticky lg:top-28">
            <h1 className="rise-in text-title">
              <Stressed text={t('pages.contact.title')} />
            </h1>
            <p className="mt-5 max-w-[32rem] text-lg text-muted">{t('pages.contact.intro')}</p>
            {contact.availability && <Availability text={contact.availability} className="mt-7" />}
            <section aria-labelledby="direct-title" className="mt-8 max-w-[28rem]">
              <h2 id="direct-title" className="sr-only">
                {t('pages.contact.directTitle')}
              </h2>
              <SocialLinks detailed />
              <div className="mt-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
                <Button variant="secondary" onClick={() => copy(contact.email, t('actions.emailCopied'))}>
                  <Copy aria-hidden /> {t('actions.copyEmail')}
                </Button>
                <p className="flex items-center gap-2 text-[0.9375rem] text-muted">
                  <MapPin aria-hidden className="size-4" /> {contact.location}
                </p>
              </div>
            </section>
          </div>
          <section id="contact-form" aria-labelledby="form-title" className="edge scroll-mt-24 rounded-[26px] bg-surface p-5 shadow-lift [--edge:0.4] sm:p-8 md:p-10">
            <h2 id="form-title" className="mb-6 text-2xl">
              {t('pages.contact.formTitle')}
            </h2>
            {/* Keyed so arriving with another inquiry type resets the prefilled fields. */}
            <ContactForm
              key={params.toString()}
              recipient={contact.email}
              defaults={defaultsFrom(params, services)}
              retentionDays={settings.messageRetentionDays}
            />
          </section>
        </div>
      </Container>
    </div>
  );
}
