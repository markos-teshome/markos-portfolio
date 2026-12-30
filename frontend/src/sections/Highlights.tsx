import { Container } from '@/components/ui/Container';
import { usePortfolio } from '@/context/portfolio-context';
import { useCountUp } from '@/hooks/useCountUp';
import { t } from '@/text';
import { cn } from '@/utils/cn';

function Value({ children }: { children: string }) {
  const { ref, shown } = useCountUp(children);
  return (
    <>
      <span className="sr-only">{children}</span>
      <span ref={ref} aria-hidden className="tabular-nums">
        {shown}
      </span>
    </>
  );
}

/** Four results in large figures, each with what it means. */
export function Highlights() {
  const { highlights } = usePortfolio();
  return (
    <section aria-label={t('pages.highlights.title')} className="relative pb-6 lg:pb-10">
      <Container>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-10 border-t border-line pt-10 lg:grid-cols-4 lg:gap-x-10 lg:pt-12">
          {highlights.map((item) => (
            <div key={item.id} className="flex flex-col">
              <dt className="order-2 mt-3 font-medium leading-snug">{item.label}</dt>
              <dd
                className={cn(
                  'order-1 flex flex-wrap items-baseline gap-x-1 font-display text-[clamp(2.125rem,1.4rem+2.6vw,3.5rem)] font-semibold leading-none tracking-tight',
                  item.icon === 'award' && 'text-award',
                )}
              >
                <Value>{item.value}</Value>
                {item.suffix && <span className="text-lg font-medium tracking-normal text-muted md:text-xl">{item.suffix}</span>}
              </dd>
              <dd className="order-3 mt-1 text-[0.9375rem] leading-snug text-muted">{item.detail}</dd>
            </div>
          ))}
        </dl>
      </Container>
    </section>
  );
}
