import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link } from 'react-router';
import { cn } from '@/utils/cn';

type Variant = 'primary' | 'secondary' | 'inverse';

const base =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-[10px] border px-5 py-2.5 text-base font-medium leading-tight transition-[color,background-color,border-color,box-shadow,transform] duration-200 active:scale-[0.98] [&_svg]:size-[1.125rem] [&_svg]:shrink-0 [&_svg]:transition-transform [&_svg]:duration-200';

const variants: Record<Variant, string> = {
  primary: 'sheen group/button border-transparent bg-brand-solid text-white shadow-card hover:bg-brand-solid-hover',
  secondary: 'border-line-strong/60 bg-surface/70 text-ink hover:border-brand hover:text-brand-text',
  // For use on the deep contact panel.
  inverse: 'sheen border-transparent bg-white text-(--on-panel) hover:bg-(--on-panel-hover) focus-visible:outline-white',
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
}

export function Button({ variant = 'primary', className, type = 'button', ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(base, variants[variant], 'disabled:cursor-wait disabled:opacity-70', className)}
      {...props}
    />
  );
}

interface ButtonLinkProps {
  /** An in-app path, or a full URL, mailto link or file path when `external` is set. */
  to: string;
  external?: boolean;
  download?: boolean;
  variant?: Variant;
  className?: string;
  children: ReactNode;
}

export function ButtonLink({ to, external, download, variant = 'primary', className, children }: ButtonLinkProps) {
  const classes = cn(base, variants[variant], className);
  if (external || download) {
    const target = to.startsWith('https://') ? { target: '_blank', rel: 'noreferrer' } : {};
    return (
      <a href={to} download={download || undefined} {...target} className={classes}>
        {children}
      </a>
    );
  }
  return (
    <Link to={to} className={classes}>
      {children}
    </Link>
  );
}
