import { Medal } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { usePortfolio } from '@/context/portfolio-context';
import { useFormat } from '@/hooks/useFormat';
import { ImageGallery } from './ImageGallery';

/** Awards with a gold marker. Photos and certificates appear once approved files exist. */
export function AwardList({ headingLevel: Heading = 'h3' }: { headingLevel?: 'h3' | 'h4' }) {
  const { t } = useTranslation();
  const { month } = useFormat();
  const { awards, projects } = usePortfolio();
  return (
    <ul className="card divide-y divide-line">
      {awards.map((award) => {
        const project = projects.find((item) => item.slug === award.relatedProject);
        const images = [award.image, award.certificate].filter((image) => image !== undefined);
        return (
          <li key={award.id} className="flex gap-4 p-5 sm:gap-5 sm:p-6">
            <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-full bg-award-faint text-award">
              <Medal className="size-5" strokeWidth={1.75} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                <Heading className="text-xl leading-snug">{award.title}</Heading>
                <p className="text-[0.9375rem] text-award">{month(award.date)}</p>
              </div>
              <p className="mt-0.5 text-muted">{award.organisation}</p>
              {award.description && <p className="mt-1.5">{award.description}</p>}
              {project && (
                <p className="mt-1.5 text-muted">
                  {t('forProject')}{' '}
                  <Link to={`/projects/${project.slug}`} className="link text-brand-text">
                    {project.shortTitle ?? project.title}
                  </Link>
                </p>
              )}
              <ImageGallery images={images} className="mt-4" />
              {award.verifyUrl && (
                <a href={award.verifyUrl} target="_blank" rel="noreferrer" className="mt-2 inline-flex min-h-9 items-center text-brand-text">
                  <span className="link">{t('actions.verify')}</span>
                  <span className="sr-only">
                    : {award.title} ({t('actions.newTab')})
                  </span>
                </a>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
