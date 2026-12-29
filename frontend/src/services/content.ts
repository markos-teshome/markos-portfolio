import type { Language } from '@/config/languages';
import type { Dictionary } from '@/locales/en';
import type { PortfolioContent } from '@/types/content';
import { useApi } from './config';

const dictionaries: Record<Exclude<Language, 'en'>, () => Promise<Dictionary>> = {
  am: async () => (await import('@/locales/am')).am,
};

/** Interface text. English is always in the main bundle; other languages load on demand. */
export async function loadDictionary(language: Language): Promise<Dictionary | null> {
  return language === 'en' ? null : dictionaries[language]();
}

const local: Record<Language, () => Promise<{ default: PortfolioContent | null }>> = {
  en: () => import('virtual:portfolio-content/en'),
  am: () => import('virtual:portfolio-content/am'),
};

const cache = new Map<Language, Promise<PortfolioContent>>();

async function request(language: Language): Promise<PortfolioContent> {
  if (useApi) return (await import('./api')).fetchContent(language);
  const { default: content } = await local[language]();
  if (!content) throw new Error('No local content in this build');
  return content;
}

/**
 * The single entry point for portfolio content, from local files or the API.
 * Results are kept for the visit; a failed request can be tried again.
 */
export function loadContent(language: Language): Promise<PortfolioContent> {
  let pending = cache.get(language);
  if (!pending) {
    pending = request(language);
    cache.set(language, pending);
    pending.catch(() => cache.delete(language));
  }
  return pending;
}
