import { Download, Printer } from 'lucide-react';
import type { ReactNode } from 'react';
import { t } from '@/text';
import { Link } from 'react-router';
import { Backdrop } from '@/components/ui/Backdrop';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { usePortfolio } from '@/context/portfolio-context';
import type { Resume } from '@/types/content';
import { hasAsset } from '@/utils/assets';
import { cn } from '@/utils/cn';

interface SheetProps {
  title: string;
  summary: string;
  kind: Resume['id'];
  children: ReactNode;
}

/** A resume as a web page that prints cleanly on A4. */
export function ResumeSheet({ title, summary, kind, children }: SheetProps) {
  const { profile, contact, socialLinks, resumes } = usePortfolio();
  const current = resumes.find((resume) => resume.id === kind);
  return (
    <div className="page-top print:m-0 print:p-0">
      <Backdrop />
      <Container className="grid gap-x-12 gap-y-8 py-10 md:py-14 lg:grid-cols-[13rem_minmax(0,1fr)] print:block print:max-w-none print:p-0">
      <div className="flex flex-wrap content-start gap-3 self-start lg:sticky lg:top-28 lg:flex-col print:hidden">
        <nav aria-label={t('resumePage.choose')} className="flex w-full rounded-xl border border-line bg-surface p-1 lg:flex-col">
          {resumes.map((resume) => (
            <Link
              key={resume.id}
              to={resume.path}
              aria-current={resume === current ? 'page' : undefined}
              className={cn(
                'flex min-h-11 flex-1 items-center justify-center rounded-lg px-3 text-center text-[0.9375rem] font-medium leading-tight transition-colors duration-200 lg:justify-start lg:text-left',
                resume === current ? 'bg-brand-faint text-brand-text' : 'text-muted hover:text-ink',
              )}
            >
              {resume.title}
            </Link>
          ))}
        </nav>
        <Button onClick={() => window.print()} className="px-4 text-[0.9375rem]">
          <Printer aria-hidden /> {t('resumePage.print')}
        </Button>
        {current && hasAsset(current.pdf) && (
          <ButtonLink to={current.pdf} download variant="secondary">
            <Download aria-hidden /> {t('resumePage.download')}
          </ButtonLink>
        )}
      </div>
      <article
        className="resume card relative w-full max-w-[56rem] overflow-hidden p-6 pt-9 shadow-lift sm:p-10 md:p-14 print:max-w-none print:overflow-visible print:rounded-none print:border-0 print:p-0">
        <div aria-hidden className="tibeb absolute inset-x-0 top-0 h-2.5 opacity-80 print:hidden" />
        <header className="border-b border-line-strong/50 pb-6">
          <h1 className="text-[clamp(2rem,1.4rem+2vw,3rem)] leading-tight print:text-[22pt]">{profile.fullName}</h1>
          <p className="mt-1 text-xl font-medium text-brand-text print:text-[12pt]">{title}</p>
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
    </div>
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
