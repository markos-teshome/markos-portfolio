import { useTranslation } from 'react-i18next';
import { BulletList } from '@/components/ui/BulletList';
import { usePortfolio } from '@/context/portfolio-context';
import { useFormat } from '@/hooks/useFormat';
import { cn } from '@/utils/cn';
import { ImageGallery } from './ImageGallery';

/** Every leadership role in detail. A role with a verified figure is given the wide place. */
export function LeadershipCards() {
  const { t } = useTranslation();
  const { period } = useFormat();
  const { leadership } = usePortfolio();
  return (
    <ul className="grid gap-5 md:grid-cols-2">
      {leadership.map((role) => (
        <li
          key={role.id}
          className={cn('card p-6 md:p-7', role.impact && 'md:col-span-2 md:grid md:grid-cols-[1fr_auto] md:items-center md:gap-12')}
        >
          <div>
            <p className="text-[0.9375rem] font-medium text-accent-text">{t(`pages.leadership.themes.${role.theme}`)}</p>
            <h3 className="mt-1.5 text-xl leading-snug md:text-2xl">{role.title}</h3>
            <p className="mt-1 text-muted">
              {role.organisation}. {period(role.start, role.end)}
            </p>
            <p className="mt-3 max-w-2xl">{role.description}</p>
            {role.activities && <BulletList items={role.activities} className="mt-3" />}
            <ImageGallery images={role.images ?? []} className="mt-5" />
          </div>
          {role.impact && (
            <p className="mt-6 max-w-[15rem] border-t border-line pt-5 md:mt-0 md:border-l md:border-t-0 md:pl-10 md:pt-0">
              <span className="block font-display text-5xl font-semibold tracking-tight">{role.impact.value}</span>
              <span className="mt-1 block text-muted">{role.impact.label}</span>
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}
