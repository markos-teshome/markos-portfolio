import { Copy, Mail } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { ButtonLink } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { usePortfolio } from '@/context/portfolio-context';
import { useCopy } from '@/hooks/useCopy';
import { inquiryTypes } from '@/services/contact-types';

/** The one solid block of color on the homepage. */
export function ContactPreview() {
  const { t } = useTranslation();
  const { contact } = usePortfolio();
  const copy = useCopy();
  return (
    <section id="contact" aria-labelledby="contact-title" className="pb-16 md:pb-24">
      <Container>
        <div className="relative overflow-hidden rounded-[28px] bg-linear-to-br from-(--panel-from) to-(--panel-to) p-7 text-white sm:p-10 lg:p-14">
          <div
            aria-hidden
            className="absolute inset-y-0 right-0 hidden w-[28rem] mask-l-from-0% mask-l-to-100% lg:block"
          >
            <div className="tibeb tibeb-panel absolute inset-0 opacity-25" />
          </div>
          <div className="relative max-w-2xl">
            <h2 id="contact-title" className="text-heading">
              {t('pages.contact.title')}
            </h2>
            <p className="mt-4 text-lg text-white/90">{t('pages.contact.intro')}</p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <ButtonLink to="/contact#contact-form" variant="inverse">
                <Mail aria-hidden /> {t('pages.contact.writeMessage')}
              </ButtonLink>
              <button
                type="button"
                onClick={() => copy(contact.email, t('actions.emailCopied'))}
                className="inline-flex min-h-12 items-center gap-2 rounded-[10px] border border-white/60 px-4 font-medium transition-colors hover:bg-white/15 focus-visible:outline-white"
              >
                <Copy aria-hidden className="size-[1.125rem] shrink-0" />
                <span className="sr-only">{t('actions.copyEmail')}: </span>
                <span className="break-all text-left">{contact.email}</span>
              </button>
            </div>
            <ul className="mt-7 flex flex-wrap gap-x-6 gap-y-1">
              {inquiryTypes
                .filter((type) => type !== 'other')
                .map((type) => (
                  <li key={type}>
                    <Link
                      to={`/contact?type=${type}#contact-form`}
                      className="inline-flex min-h-9 items-center focus-visible:outline-white"
                    >
                      <span className="link">{t(`forms.inquiries.${type}`)}</span>
                    </Link>
                  </li>
                ))}
            </ul>
          </div>
        </div>
      </Container>
    </section>
  );
}
