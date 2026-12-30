import type { ReactNode } from 'react';
import { Backdrop } from '@/components/ui/Backdrop';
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
    <div className="page-top">
      <Backdrop />
      <Container className="pb-12 pt-6 md:pb-16 md:pt-10">
        <Breadcrumbs items={[{ label, path }]} />
        <h1 className="mt-6 max-w-4xl text-title md:mt-9">{title}</h1>
        <p className="mt-4 max-w-2xl text-lg text-muted md:text-xl md:leading-relaxed">{intro}</p>
        {children}
      </Container>
    </div>
  );
}
