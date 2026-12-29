import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import toast from 'react-hot-toast';
import { FailedState, LoadingState } from '@/components/ui/States';
import { defaultLanguage, isLanguage, LANGUAGE_KEY, type Language } from '@/config/languages';
import { i18n } from '@/i18n';
import { loadContent, loadDictionary } from '@/services/content';
import type { PortfolioContent } from '@/types/content';
import { PortfolioContext } from './portfolio-context';

function readSaved(): Language {
  try {
    const saved = localStorage.getItem(LANGUAGE_KEY);
    return isLanguage(saved) ? saved : defaultLanguage;
  } catch {
    return defaultLanguage;
  }
}

interface Loaded {
  language: Language;
  content: PortfolioContent;
  english: PortfolioContent;
}

/** Loads interface text and content together, so the page never mixes two languages. */
async function load(language: Language): Promise<Loaded> {
  const [dictionary, content, english] = await Promise.all([
    loadDictionary(language),
    loadContent(language),
    loadContent(defaultLanguage),
  ]);
  if (dictionary) i18n.addResourceBundle(language, 'translation', dictionary);
  await i18n.changeLanguage(language);
  document.documentElement.lang = language;
  return { language, content, english };
}

/** Provides content and language. Handles the first load, failure and language changes. */
export function PortfolioProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<Loaded | 'loading' | 'failed'>('loading');
  const latest = useRef(0);

  const apply = useCallback((language: Language, onFail: () => void) => {
    const request = ++latest.current;
    load(language).then(
      (loaded) => request === latest.current && setState(loaded),
      () => request === latest.current && onFail(),
    );
  }, []);

  const start = useCallback(() => {
    apply(readSaved(), () => setState('failed'));
  }, [apply]);

  useEffect(start, [start]);

  const setLanguage = useCallback(
    (language: Language) => {
      apply(language, () => toast.error(i18n.t('language.failed')));
      try {
        localStorage.setItem(LANGUAGE_KEY, language);
      } catch {
        // Storage can be blocked; the choice then lasts for this visit only.
      }
    },
    [apply],
  );

  if (state === 'loading') return <LoadingState />;
  if (state === 'failed') {
    return (
      <FailedState
        onRetry={() => {
          setState('loading');
          start();
        }}
      />
    );
  }
  return <PortfolioContext value={{ ...state, setLanguage }}>{children}</PortfolioContext>;
}
