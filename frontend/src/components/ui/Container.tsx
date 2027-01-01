import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';

/** 1184px of content, plus side padding. */
export function Container({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('mx-auto w-full max-w-[1232px] px-5 sm:px-6', className)}>{children}</div>;
}
