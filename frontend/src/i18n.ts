import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { defaultLanguage } from '@/config/languages';
import { en, type Dictionary } from '@/locales/en';

declare module 'i18next' {
  interface CustomTypeOptions {
    resources: { translation: Dictionary };
  }
}

void i18n.use(initReactI18next).init({
  lng: defaultLanguage,
  fallbackLng: defaultLanguage,
  resources: { en: { translation: en } },
  interpolation: { escapeValue: false }, // React already escapes.
  initAsync: false,
});

export { i18n };
