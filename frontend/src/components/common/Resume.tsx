import { Download, Printer } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { useEnglishPortfolio, useLanguage } from '@/context/portfolio-context';
import type { Resume } from '@/types/content';
import { hasAsset } from '@/utils/assets';

interface SheetProps {
  title: string;
  summary: string;
  kind: Resume['id'];
  children: ReactNode;
}

/** A resume as a web page that prints cleanly on A4. The document is English in every language. */
export function ResumeSheet({ title, summary, kind, children }: SheetProps) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { profile, contact, socialLinks, resumes } = useEnglishPortfolio();
  const current = resumes.find((resume) => resume.id === kind);
  const other = resumes.find((resume) => resume.id !== kind);
  return (
    <Container className="py-10 md:py-14 print:max-w-none print:p-0">
      <div className="mx-auto mb-6 flex max-w-[54rem] flex-wrap items-center gap-3 print:hidden">
        <Button onClick={() => window.print()}>
          <Printer aria-hidden /> {t('resumePage.print')}
        </Button>
        {current && hasAsset(current.pdf) && (
          <ButtonLink to={current.pdf} download variant="secondary">
            <Download aria-hidden /> {t('resumePage.download')}
          </ButtonLink>
        )}
        {other && (
          <ButtonLink to={other.path} variant="secondary">
            {t(kind === 'engineering' ? 'resumePage.viewAcademic' : 'resumePage.viewEngineering')}
          </ButtonLink>
        )}
        {language !== 'en' && <p className="w-full text-muted">{t('resumePage.englishOnly')}</p>}
      </div>
      <article
        lang="en"
        className="resume card mx-auto max-w-[54rem] p-6 sm:p-10 md:p-14 print:rounded-none print:max-w-none print:border-0 print:p-0">
        <header className="border-b-2 border-brand pb-5">
          <h1 className="text-4xl leading-tight tracking-tight print:text-[22pt]">{profile.fullName}</h1>
          <p className="mt-1 font-display text-xl font-medium text-brand-text print:text-[12pt]">{title}</p>
          <ul className="mt-3 flex flex-wrap gap-x-5 text-[0.9375rem] text-muted print:text-[9pt]">
            <li className="py-1 print:py-0">{contact.location}</li>
            {socialLinks.map((link) => (
              <li key={link.id}>
                <a href={link.url} className="inline-block py-1 underline-offset-4 hover:underline print:py-0">
                  {link.id === 'email' ? link.handle : link.url.replace(/^https:\/\/(www\.)?|\/$/g, '')}
                </a>
              </li>
            ))}
          </ul>
        </header>
        <p className="mt-5">{summary}</p>
        {children}
      </article>
    </Container>
  );
}

export function ResumeSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-8 print:mt-[12pt]">
      <h2 className="mb-3 border-b border-line pb-1 text-xl text-brand-text print:mb-[5pt] print:text-[12pt]">{title}</h2>
      <div className="space-y-5 print:space-y-[7pt]">{children}</div>
    </section>
  );
}

interface EntryProps {
  title: string;
  detail?: string;
  period?: string;
  text?: string;
  points?: string[];
}

export function ResumeEntry({ title, detail, period, text, points = [] }: EntryProps) {
  return (
    <div className="break-inside-avoid">
      <div className="flex flex-col justify-between gap-x-6 sm:flex-row sm:items-baseline print:flex-row print:items-baseline">
        <h3 className="text-wrap font-sans text-base font-semibold print:text-[10pt]">
          {title}
          {detail && <span className="font-normal text-muted">, {detail}</span>}
        </h3>
        {period && <p className="shrink-0 text-[0.9375rem] text-muted print:text-[9pt]">{period}</p>}
      </div>
      {text && <p>{text}</p>}
      {points.length > 0 && (
        <ul className="mt-1 list-disc space-y-0.5 pl-5 marker:text-brand">
          {points.map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
