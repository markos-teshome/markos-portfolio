import { t } from '@/text';

/** The seven vowel forms of one Ethiopic consonant. */
const FORMS = [
  ['ለ', 'lä'],
  ['ሉ', 'lu'],
  ['ሊ', 'li'],
  ['ላ', 'la'],
  ['ሌ', 'le'],
  ['ል', 'lə'],
  ['ሎ', 'lo'],
];

/** Why Amharic is a research question, in one row of letters. */
export function FidelTable() {
  return (
    <figure className="grid items-center gap-x-16 gap-y-7 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <ol aria-label={t('pages.research.fidelLabel')} className="grid grid-cols-7 text-center">
        {FORMS.map(([letter, sound], i) => (
          <li key={letter} className={i === 0 ? 'text-brand-text' : ''}>
            <span lang="am" className="block text-[clamp(2rem,1rem+4.4vw,5rem)] font-semibold leading-tight">
              {letter}
            </span>
            <span className={i === 0 ? 'mt-1 block font-mono text-sm' : 'mt-1 block font-mono text-sm text-muted'}>{sound}</span>
          </li>
        ))}
      </ol>
      <figcaption className="text-muted">{t('pages.research.fidelCaption')}</figcaption>
    </figure>
  );
}
