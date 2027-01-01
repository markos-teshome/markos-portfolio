import { cn } from '@/utils/cn';

/** Two soft lights behind a page top. */
export function Backdrop({ side = 'right' }: { side?: 'left' | 'right' }) {
  return <div aria-hidden className={cn('backdrop print:hidden', side === 'left' && 'backdrop-left')} />;
}
