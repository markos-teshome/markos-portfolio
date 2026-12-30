import { t } from '@/text';
import type { PartialDate } from '@/types/content';
import { formatMonth as month } from '@/utils/format';

const listFormat = new Intl.ListFormat('en');

/** Dates, periods and lists as they are written on the pages. */
export const useFormat = () => ({
  month,
  period: (start: PartialDate, end: PartialDate | null) =>
    start === end ? month(start) : t('period', { start: month(start), end: end ? month(end) : t('present') }),
  list: (items: string[]) => listFormat.format(items),
});
