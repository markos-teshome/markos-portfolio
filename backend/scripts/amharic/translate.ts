/** Lays the Amharic over the English source. Used by the export and compare scripts, not by the website. */
type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Translations mirror the content, with lists of records keyed by id, slug or name. */
export type Translation<T> = T extends string
  ? string
  : T extends string[]
    ? string[]
    : T extends (infer Item)[]
      ? Record<string, Translation<Item>> | Translation<Item>[]
      : T extends object
        ? { [K in keyof T]?: Translation<T[K]> }
        : T;

const keyOf = (item: unknown): string | undefined => {
  if (!isObject(item)) return undefined;
  const key = item.slug ?? item.id ?? item.name;
  return typeof key === 'string' ? key : undefined;
};

/** Lays a translation over the English source. Anything untranslated stays in English. */
export function translate<T>(base: T, translation: Translation<T> | undefined): T {
  const merge = (value: unknown, overlay: unknown): unknown => {
    if (overlay === undefined || overlay === null || overlay === '') return value;
    if (Array.isArray(value)) {
      if (Array.isArray(overlay)) {
        // A list that no longer matches its source is out of date, so keep the source.
        if (overlay.length !== value.length) return value;
        return value.map((item, i) => merge(item, overlay[i]));
      }
      return value.map((item) => merge(item, (overlay as Record<string, Json>)[keyOf(item) ?? '']));
    }
    if (isObject(value) && isObject(overlay)) {
      return Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, merge(inner, overlay[key])]));
    }
    return overlay;
  };
  return merge(base, translation) as T;
}
