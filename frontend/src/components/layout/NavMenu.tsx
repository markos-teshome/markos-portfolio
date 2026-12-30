import { ChevronDown } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '@/utils/cn';

interface Props {
  id: string;
  label: ReactNode;
  buttonClassName?: string;
  children: ReactNode;
}

/** Disclosure menu: a button that shows a plain list of links. Choosing a link closes it. */
export function NavMenu({ id, label, buttonClassName, children }: Props) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div
      ref={root}
      className="relative"
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((value) => !value)}
        className={cn('flex items-center gap-1.5 text-[0.9375rem] transition-colors duration-200', buttonClassName)}
      >
        {label}
        <ChevronDown aria-hidden className={cn('size-4 transition-transform duration-200', open && 'rotate-180')} />
      </button>
      <ul
        id={id}
        hidden={!open}
        onClick={(event) => (event.target as HTMLElement).closest('a') && setOpen(false)}
        className="drop-in absolute right-0 top-full mt-2 w-72 rounded-2xl border border-line bg-raised p-2 shadow-lift"
      >
        {children}
      </ul>
    </div>
  );
}

export const menuItemClass =
  'flex min-h-11 flex-col justify-center rounded-[10px] px-3 py-2 text-[0.9375rem] leading-snug transition-colors hover:bg-brand-faint';
