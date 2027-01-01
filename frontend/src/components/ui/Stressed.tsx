import { headlineParts } from '@/utils/headline';

/** A headline whose words between asterisks are set in the italic serif. */
export function Stressed({ text }: { text: string }) {
  return headlineParts(text).map((part) => (part.stressed ? <em key={part.text}>{part.text}</em> : part.text));
}
