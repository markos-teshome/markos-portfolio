import { useReducedMotion } from 'motion/react';
import * as m from 'motion/react-m';
import type { ReactNode } from 'react';

interface Props {
  children: ReactNode;
  className?: string;
  /** Place in a row of items that arrive one after another. */
  index?: number;
}

/** Fades and rises once when it scrolls into view. Plain markup when reduced motion is on. */
export function Reveal({ children, className, index = 0 }: Props) {
  const reduced = useReducedMotion();
  if (reduced) return <div className={className}>{children}</div>;
  return (
    <m.div
      data-reveal
      className={className}
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '0px 0px -8% 0px' }}
      transition={{ duration: 0.5, delay: Math.min(index, 5) * 0.08, ease: [0.22, 0.8, 0.3, 1] }}
    >
      {children}
    </m.div>
  );
}
