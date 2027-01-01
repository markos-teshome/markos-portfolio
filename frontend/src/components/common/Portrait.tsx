import { usePointerLight } from '@/hooks/usePointerLight';
import { t } from '@/text';
import type { Profile } from '@/types/content';
import { hasAsset, PORTRAIT } from '@/utils/assets';
import { cn } from '@/utils/cn';
import { Logo } from './Logo';

interface Props {
  profile: Profile;
  className?: string;
  /** Adds what I do now, in two lines under the photo. */
  details?: boolean;
}

/** The whole photo, chosen in the dashboard, unchanged, on a card that answers the pointer. */
export function Portrait({ profile, details, className }: Props) {
  const card = usePointerLight<HTMLElement>(true);
  const own = profile.portrait && hasAsset(profile.portrait.src) ? profile.portrait : null;
  const facts = [
    [t('pages.hero.focus'), profile.focus],
    [t('pages.hero.exploring'), profile.exploring],
  ].filter(([, value]) => value);
  return (
    <div className={cn('portrait-in', className)}>
      <figure ref={card} data-portrait className="portrait edge bg-surface">
        <div className="lit overflow-hidden rounded-[inherit]">
          <div className="grid aspect-square place-items-end bg-(--portrait-mat)">
            {own || hasAsset(PORTRAIT) ? (
              <img
                src={own?.src ?? PORTRAIT}
                alt={own?.alt ?? t('pages.hero.portraitAlt', { name: profile.fullName })}
                fetchPriority="high"
                className="block h-auto max-h-full w-full object-contain object-bottom"
              />
            ) : (
              <Logo className="m-auto w-28 text-on-brand" />
            )}
          </div>
          {details && facts.length > 0 && (
            <figcaption className="px-5 py-3.5">
              <dl className="space-y-1">
                {facts.map(([label, value]) => (
                  <div key={label} className="grid grid-cols-[4.5rem_minmax(0,1fr)] items-baseline gap-1.5">
                    <dt className="font-mono text-xs text-accent-text">{label}</dt>
                    <dd className="text-[0.8125rem] font-medium leading-snug sm:text-sm">{value}</dd>
                  </div>
                ))}
              </dl>
            </figcaption>
          )}
        </div>
      </figure>
    </div>
  );
}
