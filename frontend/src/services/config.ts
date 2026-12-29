/** Local structured content is the default. The API is used only when asked for by name. */
export const useApi: boolean = import.meta.env.VITE_CONTENT_SOURCE === 'api';
export const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000/api/v1/';

/**
 * Media must use https. The one exception is a Django server on this computer, and only when the
 * site itself was built to use that server.
 */
export function localMediaPrefix(api: boolean, baseUrl: string): string | null {
  if (!api || !URL.canParse(baseUrl)) return null;
  const { protocol, hostname, origin } = new URL(baseUrl);
  return protocol === 'http:' && ['127.0.0.1', 'localhost'].includes(hostname) ? `${origin}/media/` : null;
}

export const siteUrl = (import.meta.env.VITE_SITE_URL ?? '').replace(/\/+$/, '');
