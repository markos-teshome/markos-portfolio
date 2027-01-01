import { cn } from '@/utils/cn';

interface Props {
  label: string;
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
}

/** On a phone the choices are one row that moves sideways, cut at the edge so that it shows there are more. */
export function FilterButtons({ label, options, value, onChange }: Props) {
  return (
    <div role="group" aria-label={label} className="-mx-5 flex gap-2 overflow-x-auto px-5 py-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:p-0">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className={cn(
            'min-h-11 shrink-0 rounded-xl border px-4 text-[0.9375rem] font-medium transition-colors duration-200',
            option.value === value
              ? 'border-transparent bg-brand-solid text-on-brand'
              : 'border-line text-muted hover:border-brand hover:text-ink',
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
