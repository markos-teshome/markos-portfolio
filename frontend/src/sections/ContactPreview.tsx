import { Copy, Mail } from 'lucide-react';
import { FaGithub, FaLinkedin } from 'react-icons/fa6';
import { Availability } from '@/components/common/Availability';
import { ButtonLink } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { Reveal } from '@/components/ui/Reveal';
import { usePortfolio } from '@/context/portfolio-context';
import { useCopy } from '@/hooks/useCopy';
import { useOffscreenPause } from '@/hooks/useOffscreenPause';
import { t } from '@/text';

const icons = { github: FaGithub, linkedin: FaLinkedin };

/** The closing invitation: the one deep block of colour on the homepage. */
export function ContactPreview() {
  const { contact, socialLinks } = usePortfolio();
  const copy = useCopy();
  const ref = useOffscreenPause<HTMLDivElement>();
  return (
    <section id="contact" aria-labelledby="contact-title" className="pb-20 md:pb-28">
      <Container>
        <Reveal>
          <div
            ref={ref}
            data-theme="dark"
            className="relative isolate overflow-hidden rounded-[22px] bg-(--panel) px-6 py-14 text-white sm:px-12 md:py-20 lg:px-20"
          >
            <div aria-hidden className="absolute inset-0 -z-10">
              <span className="backdrop-light opacity-100" />
              <span className="backdrop-light opacity-100" />
              <span className="backdrop-light opacity-80" />
            </div>
            <div className="max-w-3xl">
              {contact.availability && <Availability text={contact.availability} className="mb-5" />}
              <h2 id="contact-title" className="text-title">
                {t('pages.contact.title')}
              </h2>
              <p className="mt-5 max-w-2xl text-lg text-white/85 md:text-xl md:leading-relaxed">{t('pages.contact.intro')}</p>
              <div className="mt-9 flex flex-wrap items-center gap-3">
                <ButtonLink to="/contact#contact-form" variant="inverse">
                  <Mail aria-hidden /> {t('pages.contact.writeMessage')}
                </ButtonLink>
                <button
                  type="button"
                  onClick={() => copy(contact.email, t('actions.emailCopied'))}
                  className="group inline-flex min-h-12 items-center gap-2 rounded-[10px] border border-white/40 px-4 font-medium transition-colors duration-200 hover:border-white hover:bg-white/10 focus-visible:outline-white"
                >
                  <Copy aria-hidden className="size-[1.125rem] shrink-0 transition-transform duration-200 group-hover:-rotate-6" />
                  <span className="sr-only">{t('actions.copyEmail')}: </span>
                  <span className="break-all text-left">{contact.email}</span>
                </button>
              </div>
              <ul className="mt-7 flex flex-wrap gap-x-7 gap-y-1">
                {socialLinks.map((link) => {
                  if (link.id === 'email') return null;
                  const Icon = icons[link.id];
                  return (
                    <li key={link.id}>
                      <a
                        href={link.url}
                        target="_blank"
                        rel="noreferrer me"
                        className="inline-flex min-h-11 items-center gap-2.5 font-medium text-white/85 transition-colors duration-200 hover:text-white focus-visible:outline-white"
                      >
                        <Icon aria-hidden className="size-5" /> {link.label}
                        <span className="sr-only">({t('actions.newTab')})</span>
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
