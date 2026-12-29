import type { PartialDate } from '@/types/content';

/** "2025-04" becomes "Apr 2025" in the given language. A year on its own is returned unchanged. */
export function formatMonth(date: PartialDate, language = 'en'): string {
  if (!date.includes('-')) return date;
  return new Intl.DateTimeFormat(language, { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(`${date}-01T00:00:00Z`),
  );
}

/** English period for the resume documents. Page components use useFormat instead. */
export function formatPeriod(start: PartialDate, end: PartialDate | null): string {
  if (start === end) return formatMonth(start);
  return `${formatMonth(start)} to ${end ? formatMonth(end) : 'present'}`;
}

/** Months since year 0. A year on its own means its first or last month. */
export function monthIndex(date: PartialDate, edge: 'start' | 'end' = 'start'): number {
  const [year, month = edge === 'start' ? 1 : 12] = date.split('-').map(Number);
  return year * 12 + (month - 1);
}

/** The month index today, for roles without an end date. */
export function currentMonthIndex(now = new Date()): number {
  return now.getFullYear() * 12 + now.getMonth();
}

/** "Doctor Nega Education Center" becomes "DN". Used where there is no official logo. */
export function initials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase();
}

export const slugify = (value: string) =>
  value
    .toLowerCase()
    .replaceAll('+', 'p')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
