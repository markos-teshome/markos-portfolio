import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';

/** Copies text and says what happened. When copying is blocked, the message shows the text instead. */
export function useCopy() {
  const { t } = useTranslation();
  return async (text: string, success: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(success);
    } catch {
      toast.error(t('actions.copyFailed', { text }), { duration: 12_000 });
    }
  };
}
