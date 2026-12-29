import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { usePortfolio } from '@/context/portfolio-context';
import { useFormat } from '@/hooks/useFormat';
import type { Certification } from '@/types/content';
import { FilterButtons } from './FilterButtons';
import { ImageGallery } from './ImageGallery';

function CertificateCard({ item }: { item: Certification }) {
  const { t } = useTranslation();
  const { month } = useFormat();
  const facts = [
    item.issued && t('pages.learning.issued', { date: month(item.issued) }),
    item.expires && t('pages.learning.expires', { date: month(item.expires) }),
    item.credentialId && t('pages.learning.credential', { id: item.credentialId }),
  ].filter(Boolean);
  return (
    <li className="card flex flex-col p-6">
      {item.image && <ImageGallery images={[item.image]} className="mb-5 [&>li]:w-full" />}
      <p className="text-[0.9375rem] font-medium text-accent-text">{t(`pages.learning.categories.${item.category}`)}</p>
      <h3 className="mt-1.5 text-lg leading-snug">{item.name}</h3>
      <p className="mt-1.5 text-muted">{item.issuer}</p>
      {facts.map((fact) => (
        <p key={fact as string} className="mt-1 text-[0.9375rem] text-muted">
          {fact}
        </p>
      ))}
      {item.verifyUrl && (
        <a href={item.verifyUrl} target="_blank" rel="noreferrer" className="mt-auto inline-flex min-h-11 items-center pt-2 text-brand-text">
          <span className="link">{t('actions.verify')}</span>
          <span className="sr-only">
            : {item.name} ({t('actions.newTab')})
          </span>
        </a>
      )}
    </li>
  );
}

/** Certificates with category filters. */
export function CertificationGallery() {
  const { t } = useTranslation();
  const { list } = useFormat();
  const { certifications, settings } = usePortfolio();
  const [category, setCategory] = useState('');
  const categories = [...new Set(certifications.map((item) => item.category))];
  const shown = certifications.filter((item) => !category || item.category === category);

  return (
    <div>
      {categories.length > 1 && (
        <FilterButtons
          label={t('pages.learning.filter')}
          options={[
            { value: '', label: t('pages.learning.all') },
            ...categories.map((value) => ({ value, label: t(`pages.learning.categories.${value}`) })),
          ]}
          value={category}
          onChange={setCategory}
        />
      )}
      <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((item) => (
          <CertificateCard key={item.id} item={item} />
        ))}
      </ul>
      {settings.otherTrainingProviders.length > 0 && (
        <p className="mt-6 text-muted">
          {t('pages.learning.alsoWith', { providers: list(settings.otherTrainingProviders) })}
        </p>
      )}
    </div>
  );
}
