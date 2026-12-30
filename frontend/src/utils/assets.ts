import files from 'virtual:public-assets';
import { apiBaseUrl, localMediaPrefix, useApi } from '@/services/config';

const available = new Set(files);
const localMedia = localMediaPrefix(useApi, apiBaseUrl);

/** The hero photo while no published picture is chosen in the dashboard. */
export const HERO_PORTRAIT = '/images/markos-engineer.webp';
/** The formal photo, for the About page and documents. */
export const FORMAL_PORTRAIT = '/images/profile.webp';

/** True when the file exists in public/. Remote URLs are assumed to exist. */
export function hasAsset(path: string): boolean {
  return path.startsWith('https://') || (localMedia !== null && path.startsWith(localMedia)) || available.has(path);
}
