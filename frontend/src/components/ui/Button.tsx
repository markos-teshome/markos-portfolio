import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link } from 'react-router';
import { cn } from '@/utils/cn';

type Variant = 'primary' | 'secondary' | 'inverse';

const base =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-[10px] border px-5 py-2.5 text-base font-medium leading-tight transition-colors duration-150 [&_svg]:size-[1.125rem] [&_svg]:shrink-0';

const variants: Record<Variant, string> = {
  primary: 'border-transparent bg-brand-solid text-white hover:bg-brand-solid-hover',
  secondary: 'border-line-strong/70 bg-surface text-ink hover:border-ink',
  // For use on the solid blue contact panel.
  inverse: 'border-transparent bg-white text-(--on-panel) hover:bg-(--on-panel-hover) focus-visible:outline-white',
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
