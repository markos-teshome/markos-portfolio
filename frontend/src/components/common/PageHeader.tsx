import type { ReactNode } from 'react';
import { Backdrop } from '@/components/ui/Backdrop';
import { Container } from '@/components/ui/Container';
import { Stressed } from '@/components/ui/Stressed';
import { cn } from '@/utils/cn';
import { Breadcrumbs } from './Breadcrumbs';

interface Props {
  title: string;
  intro?: string;
  path: string;
  label: string;
  /** Which side the light comes from. */
  light?: 'left' | 'right';
  className?: string;
  /** Beside the title on wide screens. */
  aside?: ReactNode;
  children?: ReactNode;
}

export function PageHeader({ title, intro, path, label, light, className, aside, children }: Props) {
  return (
    <div className="page-top">
      <Backdrop side={light} />
      <Container className={cn('pb-12 pt-6 md:pb-16 md:pt-10', className)}>
        <Breadcrumbs items={[{ label, path }]} />
        <div className={cn(aside && 'grid items-end gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]')}>
          <div>
            <h1 className="rise-in mt-8 max-w-[13em] text-title md:mt-14">
              <Stressed text={title} />
            </h1>
            {intro && (
              <p className="rise-in mt-5 max-w-2xl text-lg text-muted md:text-xl md:leading-relaxed" style={{ '--i': 1.5 } as React.CSSProperties}>
                {intro}
              </p>
            )}
          </div>
          {aside}
        </div>
        {children}
      </Container>
    </div>
  );
}
