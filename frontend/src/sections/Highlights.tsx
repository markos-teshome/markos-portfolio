import { Award, BookOpenCheck, GraduationCap, Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Container } from '@/components/ui/Container';
import { usePortfolio } from '@/context/portfolio-context';
import type { Highlight } from '@/types/content';
import { cn } from '@/utils/cn';

const icons = {
  graduation: GraduationCap,
  award: Award,
  users: Users,
  book: BookOpenCheck,
} satisfies Record<Highlight['icon'], unknown>;

export function Highlights() {
  const { t } = useTranslation();
  const { highlights } = usePortfolio();
  return (
    <section aria-label={t('pages.highlights.title')} className="border-y border-line bg-surface">
      <Container>
        <dl className="grid grid-cols-2 gap-x-5 lg:grid-cols-4 lg:divide-x lg:divide-line">
          {highlights.map((item) => {
            const Icon = icons[item.icon];
            const award = item.icon === 'award';
            return (
              <div key={item.id} className="flex flex-col py-6 lg:py-7 lg:pl-6 lg:first:pl-0">
                <dt className="order-2 mt-1.5 font-medium leading-snug">{item.label}</dt>
                <dd className="order-1 flex flex-wrap items-baseline gap-x-1 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
                  <Icon
                    aria-hidden
                    strokeWidth={1.75}
                    className={cn('mr-1.5 size-6 self-center', award ? 'text-award' : 'text-brand')}
                  />
                  {item.value}
                  {item.suffix && <span className="text-lg font-medium text-muted">{item.suffix}</span>}
                </dd>
                <dd className="order-3 mt-0.5 text-[0.9375rem] leading-snug text-muted">{item.detail}</dd>
              </div>
            );
          })}
        </dl>
      </Container>
    </section>
  );
}
