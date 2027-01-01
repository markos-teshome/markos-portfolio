import { Accessibility, Code, Expand, Laptop, Network, Users, type LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { usePortfolio } from '@/context/portfolio-context';
import { useFormat } from '@/hooks/useFormat';
import { t } from '@/text';
import type { Certification, CertificationCategory } from '@/types/content';
import { hasAsset } from '@/utils/assets';
import { FilterButtons } from './FilterButtons';
import { ImageViewer } from './ImageViewer';

const looks: Record<CertificationCategory, { icon: LucideIcon; tint: string }> = {
  software: { icon: Code, tint: 'tint-blue' },
  ai: { icon: Network, tint: 'tint-teal' },
  leadership: { icon: Users, tint: 'tint-indigo' },
  'digital-skills': { icon: Laptop, tint: 'tint-blue' },
  accessibility: { icon: Accessibility, tint: 'tint-amber' },
};

/** An approved picture of the certificate, or a cover with the sign of its subject. The cover does not imitate a document. */
function Cover({ item }: { item: Certification }) {
  const [open, setOpen] = useState(false);
  const { icon: Icon, tint } = looks[item.category];
  if (item.image && hasAsset(item.image.src)) {
    return (
      <>
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={t('gallery.open', { index: 1, total: 1, alt: item.image.alt })}
          className="group/cover relative block aspect-[16/10] w-full cursor-zoom-in overflow-hidden bg-white"
        >
          <img src={item.image.src} alt="" loading="lazy" className="size-full object-contain transition-transform duration-500 ease-(--ease) group-hover/cover:scale-[1.02]" />
          <Expand aria-hidden className="absolute bottom-3 right-3 size-10 rounded-lg bg-raised p-2.5 text-ink shadow-card" />
        </button>
        {open && <ImageViewer images={[item.image]} start={0} onClose={() => setOpen(false)} />}
      </>
    );
  }
  return (
    <div aria-hidden className={`${tint} relative aspect-[16/6] overflow-hidden bg-(--t-bg)`}>
      <svg viewBox="0 0 320 120" preserveAspectRatio="xMidYMid slice" fill="none" className="absolute inset-0 size-full">
        {Array.from({ length: 9 }, (_, i) => (
          <circle key={i} cx="268" cy="60" r={16 + i * 17} stroke="var(--t-soft)" />
        ))}
      </svg>
      <Icon className="absolute left-6 top-1/2 size-9 -translate-y-1/2 text-(--t-main)" strokeWidth={1.4} />
    </div>
  );
}

function CertificateCard({ item }: { item: Certification }) {
  const { month } = useFormat();
  const facts = [
    item.issued && t('pages.learning.issued', { date: month(item.issued) }),
    item.expires && t('pages.learning.expires', { date: month(item.expires) }),
    item.credentialId && t('pages.learning.credential', { id: item.credentialId }),
  ].filter((fact): fact is string => Boolean(fact));
  return (
    <li className="rise-in flex flex-col overflow-hidden rounded-[18px] border border-line bg-surface">
      <Cover item={item} />
      <div className="flex flex-1 flex-col p-6">
        <p className="text-sm text-accent-text">{t(`pages.learning.categories.${item.category}`)}</p>
        <h3 className="mt-1.5 text-lg leading-snug">{item.name}</h3>
        <p className="mt-1.5 text-[0.9375rem] text-muted">{item.issuer}</p>
        {facts.map((fact) => (
          <p key={fact} className="mt-3 font-mono text-[0.8125rem] text-muted">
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
      </div>
    </li>
  );
}

/** Certificates with category filters. */
export function CertificationGallery() {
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
      <ul key={category} className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((item) => (
          <CertificateCard key={item.id} item={item} />
        ))}
      </ul>
      {settings.otherTrainingProviders.length > 0 && (
        <p className="mt-8 text-muted">{t('pages.learning.alsoWith', { providers: list(settings.otherTrainingProviders) })}</p>
      )}
    </div>
  );
}
