import type { ReactNode } from 'react';
import { Container } from '@/components/ui/Container';
import { Breadcrumbs } from './Breadcrumbs';

interface Props {
  title: string;
  intro: string;
  path: string;
  label: string;
  children?: ReactNode;
}

export function PageHeader({ title, intro, path, label, children }: Props) {
  return (
    <div className="hero-light">
      <Container className="pb-10 pt-6 md:pb-14 md:pt-8">
        <Breadcrumbs items={[{ label, path }]} />
        <h1 className="mt-6 max-w-4xl text-title md:mt-9">{title}</h1>
        <p className="mt-4 max-w-2xl text-lg text-muted">{intro}</p>
        {children}
      </Container>
    </div>
  );
}
