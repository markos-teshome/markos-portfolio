import axios from 'axios';
import type { Language } from '@/config/languages';
import type { PortfolioContent } from '@/types/content';
import { ContactError, type ContactValues } from './contact';
import { apiBaseUrl } from './config';
import { prepareContent } from './prepare';

/**
 * Client for the Django REST Framework API in backend/. This module is imported
 * dynamically, so neither it nor axios is downloaded in local mode.
 */
const client = axios.create({
  baseURL: apiBaseUrl,
  timeout: 10_000,
  headers: { Accept: 'application/json' },
});

const endpoints: Record<keyof PortfolioContent, string> = {
  settings: 'settings/',
  profile: 'profile/',
  contact: 'contact-information/',
  highlights: 'highlights/',
  categories: 'project-categories/',
  projects: 'projects/',
  experience: 'experience/',
  education: 'education/',
  technologyGroups: 'technology-groups/',
  technologies: 'technologies/',
  awards: 'awards/',
  certifications: 'certifications/',
  leadership: 'leadership/',
  services: 'services/',
  resumes: 'resumes/',
  socialLinks: 'social-links/',
  research: 'research/',
};

/** Django REST Framework wraps lists as { results } when pagination is on. */
const unwrap = (data: unknown) =>
  data && typeof data === 'object' && Array.isArray((data as { results?: unknown }).results)
    ? (data as { results: unknown[] }).results
    : data;

/** Loads every section in one language. Fails as a whole, so a page is never half empty. */
export async function fetchContent(language: Language): Promise<PortfolioContent> {
  const entries = await Promise.all(
    Object.entries(endpoints).map(async ([key, path]) => {
      const { data } = await client.get<unknown>(path, { params: { lang: language } });
      return [key, unwrap(data)] as const;
    }),
  );
  return prepareContent(Object.fromEntries(entries) as unknown as PortfolioContent);
}

/** Resolves only when the server confirms that the message is stored. */
export async function postContact(values: ContactValues): Promise<void> {
  try {
    const { status } = await client.post('contact/', values);
    if (status !== 201) throw new ContactError('failed');
  } catch (error) {
    if (!axios.isAxiosError(error)) throw error;
    // Without a response, the message may or may not have arrived. The server ignores a repeat.
    if (!error.response) throw new ContactError('unconfirmed');
    const { status } = error.response;
    throw new ContactError(status === 429 ? 'rateLimited' : status === 400 || status === 413 ? 'rejected' : 'failed');
  }
}
