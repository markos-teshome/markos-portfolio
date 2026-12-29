import { Copy, MapPin } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { ContactForm } from '@/components/common/ContactForm';
import { PageHeader } from '@/components/common/PageHeader';
import { SocialLinks } from '@/components/common/SocialLinks';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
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
  const { t } = useTranslation();
  const { contact, services, settings } = usePortfolio();
  const [params] = useSearchParams();
  const copy = useCopy();

  return (
    <>
      <PageHeader
        title={t('pages.contact.pageTitle')}
        intro={t('pages.contact.pageIntro')}
        path="/contact"
        label={t('nav.contact')}
      />
      <Container className="grid grid-cols-1 items-start gap-6 pb-16 md:pb-24 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <section id="contact-form" aria-labelledby="form-title" className="card p-5 sm:p-8 md:p-10">
          <h2 id="form-title" className="mb-6 text-2xl md:text-3xl">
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
        <section aria-labelledby="direct-title" className="card p-6 sm:p-8">
          <h2 id="direct-title" className="text-2xl">
            {t('pages.contact.directTitle')}
          </h2>
          <SocialLinks detailed className="mt-4" />
          <Button
            variant="secondary"
            onClick={() => copy(contact.email, t('actions.emailCopied'))}
            className="mt-5 w-full"
          >
            <Copy aria-hidden /> {t('actions.copyEmail')}
          </Button>
          <p className="mt-6 flex items-center gap-2.5 text-muted">
            <MapPin aria-hidden className="size-5" /> {contact.location}
          </p>
          {contact.availability && (
            <p className="mt-2 flex items-center gap-2.5 font-medium text-positive">
              <span aria-hidden className="mx-1.5 size-2 rounded-full bg-current" /> {contact.availability}
            </p>
          )}
        </section>
      </Container>
    </>
  );
}
