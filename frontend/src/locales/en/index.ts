import { forms } from './forms.ts';
import { pages } from './pages.ts';
import { seo } from './seo.ts';
import { ui } from './ui.ts';

export const en = { ...ui, pages, forms, seo };

/** Every other language must provide the same keys; TypeScript reports any that are missing. */
export type Dictionary = typeof en;
