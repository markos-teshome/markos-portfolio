import type { PortfolioContent } from '@/types/content';
import { useApi } from './config';

let pending: Promise<PortfolioContent> | null = null;

async function request(): Promise<PortfolioContent> {
  if (useApi) return (await import('./api')).fetchContent();
  const { default: content } = await import('virtual:portfolio-content');
  if (!content) throw new Error('No local content in this build');
  return content;
}

/**
 * The single entry point for portfolio content, from local files or the API.
 * The result is kept for the visit; a failed request can be tried again.
 */
export function loadContent(): Promise<PortfolioContent> {
  pending ??= request().catch((error: unknown) => {
    pending = null;
    throw error;
  });
  return pending;
}
