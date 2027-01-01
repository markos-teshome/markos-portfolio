import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router';
import { usePortfolio } from '@/context/portfolio-context';
import { t } from '@/text';

/** Work that exists, as opposed to what I would like to study. */
export function Explorations() {
  const { explorations } = usePortfolio().research;
  return (
    <ul className="grid gap-px overflow-hidden rounded-2xl border border-line bg-line md:grid-cols-3">
      {explorations.map((item) => (
        <li key={item.id} className="group relative bg-surface p-6">
          <h4 className="flex justify-between gap-4 text-lg leading-snug">
            {item.projectSlug ? (
              <Link to={`/projects/${item.projectSlug}`} className="after:absolute after:inset-0 group-hover:text-brand-text">
                {item.title}
                <span className="sr-only">: {t('pages.research.caseStudy')}</span>
              </Link>
            ) : (
              item.title
            )}
            {item.projectSlug && <ArrowUpRight aria-hidden className="mt-1 size-5 shrink-0 text-brand-text" />}
          </h4>
          <p className="mt-2 text-[0.9375rem] text-muted">{item.description}</p>
        </li>
      ))}
    </ul>
  );
}
