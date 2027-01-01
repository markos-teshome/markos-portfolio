import type { ReactNode } from 'react';
import { Reveal } from './Reveal';
import { Stressed } from './Stressed';

interface Props {
  id: string;
  title: string;
  intro?: string;
  /** A link beside the heading. */
  action?: ReactNode;
}

export function SectionHeading({ id, title, intro, action }: Props) {
  return (
    <Reveal className="mb-10 flex flex-wrap items-end justify-between gap-x-10 gap-y-3 md:mb-14">
      <div className="max-w-3xl">
        <h2 id={id} className="text-heading">
          <Stressed text={title} />
        </h2>
        {intro && <p className="mt-3 max-w-2xl text-lg text-muted">{intro}</p>}
      </div>
      {action}
    </Reveal>
  );
}
