import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link } from 'react-router';
import { cn } from '@/utils/cn';

type Variant = 'primary' | 'secondary';

const base =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border px-6 py-2.5 text-base font-semibold leading-tight transition-[color,background-color,border-color,box-shadow,transform] duration-200 active:scale-[0.98] [&_svg]:size-[1.125rem] [&_svg]:shrink-0 [&_svg]:transition-transform [&_svg]:duration-200';

const variants: Record<Variant, string> = {
  primary: 'border-white/10 bg-brand-solid text-on-brand shadow-[0_10px_30px_-12px_var(--brand)] hover:bg-brand-solid-hover',
  secondary: 'border-line-strong/50 bg-surface/50 text-ink hover:border-brand hover:text-brand-text',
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
