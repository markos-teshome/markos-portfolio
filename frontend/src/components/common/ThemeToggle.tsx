import { Moon, Sun } from 'lucide-react';
import { useTheme } from '@/context/theme-context';
import { t } from '@/text';
import { cn } from '@/utils/cn';

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const label = t(theme === 'dark' ? 'theme.toLight' : 'theme.toDark');
  const icon = 'col-start-1 row-start-1 size-5 transition-[transform,opacity] duration-300';
  return (
    <button
      type="button"
      onClick={(event) => toggleTheme(event.currentTarget)}
      aria-label={label}
      title={label}
      className="grid size-11 place-items-center rounded-[10px] text-muted transition-colors hover:bg-brand-faint hover:text-ink"
    >
      <Sun aria-hidden className={cn(icon, theme !== 'dark' && '-rotate-90 scale-50 opacity-0')} />
      <Moon aria-hidden className={cn(icon, theme === 'dark' && 'rotate-90 scale-50 opacity-0')} />
    </button>
  );
}
