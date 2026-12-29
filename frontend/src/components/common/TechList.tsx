import { useTranslation } from 'react-i18next';
import { cn } from '@/utils/cn';

export function TechList({ items, limit, className }: { items: string[]; limit?: number; className?: string }) {
  const { t } = useTranslation();
  if (items.length === 0) return null;
  const hidden = limit ? items.length - limit : 0;
  return (
    <ul aria-label={t('pages.projects.technologies')} className={cn('flex flex-wrap gap-1.5', className)}>
      {items.slice(0, limit).map((item) => (
        <li key={item} className="rounded-md bg-bg-alt px-2 py-0.5 font-mono text-sm text-muted">
          {item}
        </li>
      ))}
      {hidden > 0 && <li className="px-1 py-0.5 font-mono text-sm text-muted">+{hidden}</li>}
    </ul>
  );
}
