import { createContext, use } from 'react';
import type { PortfolioContent } from '@/types/content';

export const PortfolioContext = createContext<PortfolioContent | null>(null);

/** All published content. */
export function usePortfolio(): PortfolioContent {
  const content = use(PortfolioContext);
  if (!content) throw new Error('This component must be inside PortfolioProvider');
  return content;
}
