import files from 'virtual:public-assets';

const available = new Set(files);

export const PORTRAIT = '/images/profile.webp';

/** True when the file exists in public/. Remote URLs are assumed to exist. */
export function hasAsset(path: string): boolean {
  return path.startsWith('https://') || available.has(path);
}
