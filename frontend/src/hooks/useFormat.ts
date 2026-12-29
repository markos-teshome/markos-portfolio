import { useTranslation } from 'react-i18next';
import { useLanguage } from '@/context/portfolio-context';
import type { PartialDate } from '@/types/content';
import { formatMonth } from '@/utils/format';

/** Dates, periods and lists in the visitor's language. */
export function useFormat() {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const month = (date: PartialDate) => formatMonth(date, language);
  return {
    month,
    period: (start: PartialDate, end: PartialDate | null) =>
      start === end ? month(start) : t('period', { start: month(start), end: end ? month(end) : t('present') }),
    list: (items: string[]) => new Intl.ListFormat(language).format(items),
  };
}
