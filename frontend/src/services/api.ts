import axios from 'axios';
import type { PortfolioContent } from '@/types/content';
import { ContactError, type ContactValues } from './contact';
import { apiBaseUrl, serverPatience } from './config';
import { isHostStatus, NotAwakeError, patiently } from './patience';
import { prepareContent } from './prepare';

/**
 * Client for the Django REST Framework API in backend/. This module is imported
 * dynamically, so neither it nor axios is downloaded in local mode.
 */
const client = axios.create({
  baseURL: apiBaseUrl,
  timeout: serverPatience ? 45_000 : 10_000,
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

/** One section. A missing answer and the waiting page of the host both mean that the server is not awake yet. */
async function load(path: string): Promise<unknown> {
  try {
    const { data } = await client.get<unknown>(path, { params: { lang: 'en' } });
    if (data === null || typeof data !== 'object') throw new NotAwakeError();
    return data;
  } catch (error) {
    if (axios.isAxiosError(error) && (!error.response || isHostStatus(error.response.status))) throw new NotAwakeError();
    throw error;
  }
}

/** Django REST Framework wraps lists as { results } when pagination is on. */
const unwrap = (data: unknown) =>
  data && typeof data === 'object' && Array.isArray((data as { results?: unknown }).results)
    ? (data as { results: unknown[] }).results
    : data;

/** Loads every section. Fails as a whole, so a page is never half empty. The site is English only. */
export async function fetchContent(): Promise<PortfolioContent> {
  const entries = await Promise.all(
    Object.entries(endpoints).map(async ([key, path]) => {
      return [key, unwrap(await patiently(() => load(path), { patience: serverPatience }))] as const;
    }),
  );
  return prepareContent(Object.fromEntries(entries) as unknown as PortfolioContent);
}

/** Resolves only when the server confirms that the message is stored. */
export async function postContact(values: ContactValues): Promise<void> {
  try {
    // Sent once, never repeated by itself. The server may have fallen asleep while the message was written.
    const { status, data } = await client.post<{ status?: string }>('contact/', values, { timeout: serverPatience || 30_000 });
    if (status !== 201 || data?.status !== 'received') throw new ContactError('unconfirmed');
  } catch (error) {
    if (!axios.isAxiosError(error)) throw error;
    // Without a response of Django itself, the message may or may not have arrived. The server ignores a repeat.
    if (!error.response || isHostStatus(error.response.status)) throw new ContactError('unconfirmed');
    const { status } = error.response;
    throw new ContactError(status === 429 ? 'rateLimited' : status === 400 || status === 413 ? 'rejected' : 'failed');
  }
}
