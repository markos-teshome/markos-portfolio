import { Copy, Send } from 'lucide-react';
import { FaGithub, FaLinkedin } from 'react-icons/fa6';
import { NeuralNetwork } from '@/components/art/NeuralNetwork';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { Reveal } from '@/components/ui/Reveal';
import { Stressed } from '@/components/ui/Stressed';
import { usePortfolio } from '@/context/portfolio-context';
import { useCopy } from '@/hooks/useCopy';
import { t } from '@/text';

const icons = { github: FaGithub, linkedin: FaLinkedin };

/** The closing invitation. The form itself is on the contact page. */
export function ContactPreview() {
  const { contact, socialLinks } = usePortfolio();
  const copy = useCopy();
  return (
    <section id="contact" aria-labelledby="contact-title" className="section relative isolate overflow-hidden border-t border-line bg-bg-alt">
      <NeuralNetwork className="opacity-45 [mask:radial-gradient(closest-side,transparent_30%,#000)]" />
      <Container>
        <Reveal className="mx-auto flex max-w-3xl flex-col items-center text-center">
          <h2 id="contact-title" className="text-display">
            <Stressed text={t('pages.contact.title')} />
          </h2>
          <p className="mt-5 max-w-[34rem] text-lg text-muted">{t('pages.contact.intro')}</p>
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <ButtonLink to="/contact#contact-form">
              <Send aria-hidden /> {t('pages.contact.sendMessage')}
            </ButtonLink>
            <Button variant="secondary" onClick={() => copy(contact.email, t('actions.emailCopied'))}>
              <Copy aria-hidden /> {t('actions.copyEmailShort')}
            </Button>
          </div>
          <ul className="mt-6 flex flex-wrap justify-center gap-x-8">
            {[...socialLinks].reverse().map((link) => {
              if (link.id === 'email') return null;
              const Icon = icons[link.id];
              return (
                <li key={link.id}>
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noreferrer me"
                    className="inline-flex min-h-11 items-center gap-2.5 font-medium text-muted transition-colors duration-200 hover:text-ink"
                  >
                    <Icon aria-hidden className="size-5" /> {link.label}
                    <span className="sr-only">({t('actions.newTab')})</span>
                  </a>
                </li>
              );
            })}
          </ul>
        </Reveal>
      </Container>
    </section>
  );
}
