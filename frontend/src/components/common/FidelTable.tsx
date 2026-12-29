import { useTranslation } from 'react-i18next';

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

export function FidelTable() {
  const { t } = useTranslation();
  return (
    <figure>
      <ol aria-label={t('pages.research.fidelLabel')} className="grid grid-cols-7 gap-1 sm:gap-2">
        {FORMS.map(([letter, sound], i) => (
          <li
            key={letter}
            className={
              i === 0
                ? 'rounded-lg bg-(--panel-tile) py-3 text-center text-white sm:rounded-xl sm:py-5'
                : 'rounded-lg bg-band-cell py-3 text-center sm:rounded-xl sm:py-5'
            }
          >
            <span lang="am" className="block font-display text-[1.75rem] font-semibold leading-tight sm:text-5xl">
              {letter}
            </span>
            <span className={i === 0 ? 'mt-1.5 block font-mono text-sm' : 'mt-1.5 block font-mono text-sm text-muted'}>
              {sound}
            </span>
          </li>
        ))}
      </ol>
      <figcaption className="mt-4 text-[0.9375rem] text-muted">{t('pages.research.fidelCaption')}</figcaption>
    </figure>
  );
}
