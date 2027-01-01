import { Award as AwardIcon } from 'lucide-react';
import { Link } from 'react-router';
import { CertificationGallery } from '@/components/common/CertificationGallery';
import { ImageGallery } from '@/components/common/ImageGallery';
import { PageHeader } from '@/components/common/PageHeader';
import { Container } from '@/components/ui/Container';
import { Reveal } from '@/components/ui/Reveal';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { usePortfolio } from '@/context/portfolio-context';
import { useFormat } from '@/hooks/useFormat';
import { usePageSeo } from '@/hooks/useSeo';
import { usePointerLight } from '@/hooks/usePointerLight';
import { t } from '@/text';
import type { Award } from '@/types/content';
import { cn } from '@/utils/cn';

/** Fine rings, like the engraving on a medal. */
const Engraving = () => (
  <svg viewBox="0 0 200 200" aria-hidden fill="none" stroke="var(--gold)" className="absolute -right-16 -top-16 size-80 opacity-30">
    {Array.from({ length: 18 }, (_, i) => (
      <ellipse key={i} cx="100" cy="100" rx="96" ry="34" strokeWidth="0.6" transform={`rotate(${i * 10} 100 100)`} />
    ))}
  </svg>
);

function AwardPanel({ award, first }: { award: Award; first: boolean }) {
  const { month } = useFormat();
  const { projects } = usePortfolio();
  const panel = usePointerLight<HTMLLIElement>();
  const project = projects.find((item) => item.slug === award.relatedProject);
  const images = [award.image, award.certificate].filter((image) => image !== undefined);
  return (
    <li
      ref={panel}
      className={cn(
        'lit relative flex flex-col overflow-hidden rounded-[22px] border p-6 sm:p-8',
        first ? 'border-gold/50 bg-gold-faint lg:col-span-2 lg:row-span-2 lg:p-12' : 'border-line bg-surface',
      )}
    >
      {first && <Engraving />}
      <p className="relative flex items-center gap-2.5 font-mono text-[0.8125rem] text-gold">
        <AwardIcon aria-hidden className="size-5" strokeWidth={1.75} /> {month(award.date)}
      </p>
      <div className="relative mt-auto pt-10">
        <h3 className={cn('leading-[1.05] tracking-[-0.04em]', first ? 'text-[clamp(2.5rem,1.6rem+3.6vw,4.75rem)]' : 'text-2xl')}>{award.title}</h3>
        {award.description && <p className={cn('mt-3', first && 'text-xl')}>{award.description}</p>}
        <p className="mt-1.5 text-muted">{award.organisation}</p>
        {project && (
          <p className="mt-4 text-muted">
            {t('forProject')}{' '}
            <Link to={`/projects/${project.slug}`} className="link relative z-[1] font-medium text-ink">
              {project.shortTitle ?? project.title}
            </Link>
          </p>
        )}
        <ImageGallery images={images} className="relative z-[1] mt-6" />
        {award.verifyUrl && (
          <a href={award.verifyUrl} target="_blank" rel="noreferrer" className="relative z-[1] mt-3 inline-flex min-h-9 items-center text-brand-text">
            <span className="link">{t('actions.verify')}</span>
            <span className="sr-only">
              : {award.title} ({t('actions.newTab')})
            </span>
          </a>
        )}
      </div>
    </li>
  );
}

export function CredentialsPage() {
  usePageSeo('credentials');
  const { awards } = usePortfolio();
  return (
    <>
      <PageHeader title={t('pages.learning.pageTitle')} intro={t('pages.learning.pageIntro')} path="/credentials" label={t('nav.credentials')} light="left" />
      <Container className="pb-20 md:pb-28">
        <section aria-labelledby="awards-title">
          <h2 id="awards-title" className="sr-only">
            {t('pages.learning.recognition')}
          </h2>
          <ul className="grid gap-4 lg:grid-cols-3">
            {awards.map((award, i) => (
              <AwardPanel key={award.id} award={award} first={i === 0} />
            ))}
          </ul>
        </section>
      </Container>
      <section id="certificates" aria-labelledby="certificates-title" className="section border-t border-line bg-bg-alt">
        <Container>
          <SectionHeading id="certificates-title" title={t('pages.learning.title')} intro={t('pages.learning.intro')} />
          <Reveal>
            <CertificationGallery />
          </Reveal>
        </Container>
      </section>
    </>
  );
}
