/**
 * To add a language: add an entry here, create src/locales/<code>/index.ts and
 * content.ts, and register both in src/services/content.ts.
 */
export const languages = [
  { code: 'en', name: 'English', short: 'EN' },
  { code: 'am', name: 'አማርኛ', short: 'አማ' },
] as const;

export type Language = (typeof languages)[number]['code'];
export const defaultLanguage: Language = 'en';
export const LANGUAGE_KEY = 'mt-language';

export const isLanguage = (value: unknown): value is Language =>
  languages.some((language) => language.code === value);
