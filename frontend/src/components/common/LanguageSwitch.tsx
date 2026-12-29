import { useTranslation } from 'react-i18next';
import { languages } from '@/config/languages';
import { useLanguage } from '@/context/portfolio-context';
import { cn } from '@/utils/cn';

export function LanguageSwitch({ className }: { className?: string }) {
  const { t } = useTranslation();
  const { language, setLanguage } = useLanguage();
  return (
    <div role="group" aria-label={t('language.label')} className={cn('flex rounded-[10px] border border-line p-0.5', className)}>
      {languages.map(({ code, name, short }) => (
        <button
          key={code}
          type="button"
          lang={code}
          aria-label={`${short}, ${name}`}
          aria-pressed={code === language}
          onClick={() => setLanguage(code)}
          className={cn(
            'min-h-9 min-w-10 rounded-lg px-2 text-sm font-medium transition-colors',
            code === language ? 'bg-brand-faint text-brand-text' : 'text-muted hover:text-ink',
          )}
        >
          {short}
        </button>
      ))}
    </div>
  );
}
