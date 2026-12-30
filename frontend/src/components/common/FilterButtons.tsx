import { cn } from '@/utils/cn';

interface Props {
  label: string;
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
}

export function FilterButtons({ label, options, value, onChange }: Props) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className={cn(
            'min-h-11 rounded-lg px-4 text-[0.9375rem] font-medium transition-colors duration-200',
            option.value === value
              ? 'bg-brand-solid text-white'
              : 'bg-bg-alt text-muted hover:bg-brand-faint hover:text-brand-text',
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
