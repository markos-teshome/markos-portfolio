import { t } from '@/text';
import { cn } from '@/utils/cn';

export function TechList({ items, limit, className }: { items: string[]; limit?: number; className?: string }) {
  if (items.length === 0) return null;
  return (
    <ul aria-label={t('pages.projects.technologies')} className={cn('flex flex-wrap gap-x-4 gap-y-1 font-mono text-[0.8125rem] text-muted', className)}>
      {items.slice(0, limit).map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}
