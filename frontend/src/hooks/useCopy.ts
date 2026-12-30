import toast from 'react-hot-toast';
import { t } from '@/text';

/** Copies text and says what happened. When copying is blocked, the message shows the text instead. */
export function useCopy() {
  return async (text: string, success: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(success);
    } catch {
      toast.error(t('actions.copyFailed', { text }), { duration: 12_000 });
    }
  };
}
