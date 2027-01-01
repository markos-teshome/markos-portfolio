import { ResearchMap } from '@/components/common/ResearchMap';
import { Explorations } from '@/components/common/Explorations';
import { ArrowLink } from '@/components/ui/ArrowLink';
import { Container } from '@/components/ui/Container';
import { Reveal } from '@/components/ui/Reveal';
import { Stressed } from '@/components/ui/Stressed';
import { usePortfolio } from '@/context/portfolio-context';
import { t } from '@/text';

/** What I want to study, as a network, and below it the work that exists already. */
export function ResearchPreview() {
  const { research } = usePortfolio();
  return (
    <section id="research" aria-labelledby="research-title" className="section relative isolate overflow-hidden">
      <div aria-hidden className="grid-lines absolute inset-0 -z-10 [mask:radial-gradient(60rem_36rem_at_30%_45%,#000,transparent)]" />
      <Container>
        <Reveal className="grid gap-x-16 gap-y-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:items-end">
          <h2 id="research-title" className="max-w-[10em] text-title">
            <Stressed text={t('pages.research.previewTitle')} />
          </h2>
          <p className="text-lg text-muted">{research.statement}</p>
        </Reveal>
        <Reveal className="mt-14 md:mt-16">
          <ResearchMap />
        </Reveal>
        <Reveal className="mt-14 md:mt-16">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-x-8 gap-y-1">
            <h3 className="text-xl">{t('pages.research.worksTitle')}</h3>
            <ArrowLink to="/academic#research">{t('pages.research.previewMore')}</ArrowLink>
          </div>
          <Explorations />
        </Reveal>
      </Container>
    </section>
  );
}
