import { forms } from './forms.ts';
import { pages } from './pages.ts';
import { seo } from './seo.ts';
import { ui } from './ui.ts';

/** All interface text. Portfolio content is not here: it comes from the API or src/data. */
const text = { ...ui, pages, forms, seo };

type Paths<T, Prefix extends string = ''> = {
  [K in keyof T & string]: T[K] extends string ? `${Prefix}${K}` : Paths<T[K], `${Prefix}${K}.`>;
}[keyof T & string];

/** Every key that leads to a string, such as "nav.home". A mistyped key does not compile. */
export type TextKey = Paths<typeof text>;

/** Looks up a text and fills in its {{placeholders}}. */
export function t(key: TextKey, values: Record<string, string | number | undefined> = {}): string {
  const found = key.split('.').reduce<unknown>((level, part) => (level as Record<string, unknown>)[part], text);
  return (found as string).replace(/{{(\w+)}}/g, (_, name: string) => String(values[name] ?? ''));
}
