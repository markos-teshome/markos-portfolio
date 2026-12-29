/** Local structured content is the default. The API is used only when asked for by name. */
export const useApi: boolean = import.meta.env.VITE_CONTENT_SOURCE === 'api';
export const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000/api/v1/';
export const siteUrl = (import.meta.env.VITE_SITE_URL ?? '').replace(/\/+$/, '');
