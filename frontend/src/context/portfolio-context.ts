import { createContext, use } from 'react';
import type { Language } from '@/config/languages';
import type { PortfolioContent } from '@/types/content';

interface PortfolioState {
  /** Content in the visitor's language. */
  content: PortfolioContent;
  /** English content, for the resume documents, which are not translated. */
  english: PortfolioContent;
  language: Language;
  setLanguage: (language: Language) => void;
}

export const PortfolioContext = createContext<PortfolioState | null>(null);

function usePortfolioState(): PortfolioState {
  const state = use(PortfolioContext);
  if (!state) throw new Error('This component must be inside PortfolioProvider');
  return state;
}

export const usePortfolio = () => usePortfolioState().content;
export const useEnglishPortfolio = () => usePortfolioState().english;
export function useLanguage() {
  const { language, setLanguage } = usePortfolioState();
  return { language, setLanguage };
}
