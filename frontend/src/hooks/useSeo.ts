import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { usePortfolio } from '@/context/portfolio-context';
import { siteUrl } from '@/services/config';
import type { Dictionary } from '@/locales/en';
import { pageMeta, type PageKey, type RouteMeta } from '@/utils/seo';

function upsert(selector: string, create: () => HTMLElement, attribute: string, value: string) {
  let element = document.head.querySelector<HTMLElement>(selector);
  if (!element) {
    element = create();
    document.head.append(element);
  }
  element.setAttribute(attribute, value);
}

function setMeta(key: 'name' | 'property', id: string, content: string) {
  const create = () => {
    const meta = document.createElement('meta');
    meta.setAttribute(key, id);
    return meta;
  };
  upsert(`meta[${key}="${id}"]`, create, 'content', content);
}

/** Keeps the document head in step with client-side navigation. */
export function useSeo(meta: Omit<RouteMeta, 'path'> & { path?: string }, noindex = false) {
  const { title, description, path } = meta;
  useEffect(() => {
    document.title = title;
    setMeta('name', 'description', description);
    setMeta('property', 'og:title', title);
    setMeta('property', 'og:description', description);
    if (siteUrl && path) {
      const url = siteUrl + path;
      setMeta('property', 'og:url', url);
      const create = () => Object.assign(document.createElement('link'), { rel: 'canonical' });
      upsert('link[rel="canonical"]', create, 'href', url);
    }
    if (!noindex) return;
    setMeta('name', 'robots', 'noindex');
    return () => document.head.querySelector('meta[name="robots"]')?.remove();
  }, [title, description, path, noindex]);
}

/** Title and description of a fixed page, in the visitor's language. */
export function usePageSeo(key: PageKey) {
  const { t } = useTranslation();
  const { profile } = usePortfolio();
  useSeo(pageMeta(t('seo', { returnObjects: true }) as Dictionary['seo'], key, profile.fullName));
}
