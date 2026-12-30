import { Link } from 'react-router';
import { FidelTable } from '@/components/common/FidelTable';
import { Container } from '@/components/ui/Container';
import { Reveal } from '@/components/ui/Reveal';
import { usePortfolio } from '@/context/portfolio-context';
import { t } from '@/text';

export function Research() {
  const { research } = usePortfolio();
  return (
    <section id="research" aria-labelledby="research-title" className="border-y border-line bg-bg-alt py-16 md:py-24">
      <Container>
        <h2 id="research-title" className="max-w-2xl text-heading">
          {t('pages.research.title')}
        </h2>
        <div className="mt-8 grid items-start gap-x-16 gap-y-10 lg:grid-cols-2">
          <div>
            <p className="text-xl leading-relaxed">{research.statement}</p>
            <p className="mt-4 text-muted">{t('pages.research.futureNote')}</p>
          </div>
          <FidelTable />
        </div>
        <ul className="mt-14 grid gap-x-16 gap-y-10 md:grid-cols-2">
          {research.interests.map((interest, i) => (
            <li key={interest.id}>
              <Reveal index={i % 2} className="border-t-2 border-brand/60 pt-5">
                <h3 className="text-xl leading-snug">{interest.title}</h3>
                <p className="mt-2 text-muted">{interest.description}</p>
              </Reveal>
            </li>
          ))}
        </ul>
        <h3 className="mt-16 text-2xl">{t('pages.research.explorations')}</h3>
        <ul className="mt-4 divide-y divide-line border-y border-line">
          {research.explorations.map((item) => (
            <li key={item.id} className="grid gap-x-8 gap-y-1 py-4 md:grid-cols-[1fr_1fr_auto] md:items-baseline">
              <p className="text-lg font-medium">{item.title}</p>
              <p className="text-muted">{item.description}</p>
              <p className="md:min-w-24 md:text-right">
                {item.projectSlug && (
                  <Link to={`/projects/${item.projectSlug}`} className="inline-flex min-h-8 items-center text-brand-text">
                    <span className="link">{t('pages.research.caseStudy')}</span>
                    <span className="sr-only">: {item.title}</span>
                  </Link>
                )}
              </p>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
