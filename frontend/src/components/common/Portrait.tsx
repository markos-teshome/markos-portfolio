import { useTranslation } from 'react-i18next';
import { useLanguage } from '@/context/portfolio-context';
import type { Profile } from '@/types/content';
import { hasAsset, PORTRAIT } from '@/utils/assets';
import { Logo } from './Logo';

/**
 * The portrait as a framed print: the photo, uncropped, on a caption bar with the
 * name in the other script, over an offset woven panel.
 */
export function Portrait({ profile }: { profile: Profile }) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const own = profile.portrait && hasAsset(profile.portrait.src) ? profile.portrait : null;
  return (
    <div className="relative order-first w-full max-w-[15rem] pb-4 pr-4 sm:max-w-[20rem] lg:order-none lg:mx-auto lg:max-w-[28rem] lg:pb-6 lg:pr-6">
      <div
        aria-hidden
        className="absolute bottom-0 left-4 right-0 top-4 overflow-hidden rounded-[28px] bg-linear-to-br from-(--panel-from) to-(--panel-to) lg:left-6 lg:top-6"
      >
        <div className="tibeb tibeb-panel absolute inset-0 text-white opacity-25" />
      </div>
      <figure className="portrait-in relative overflow-hidden rounded-[24px] border border-line bg-surface shadow-lift">
        {own || hasAsset(PORTRAIT) ? (
          <img
            src={own?.src ?? PORTRAIT}
            alt={own?.alt ?? t('pages.hero.portraitAlt', { name: profile.fullName })}
            width={250}
            height={250}
            fetchPriority="high"
            className="block aspect-square h-auto w-full object-contain"
          />
        ) : (
          <div className="grid aspect-square place-items-center">
            <Logo className="w-36" />
          </div>
        )}
        <figcaption className="flex items-center justify-between gap-3 border-t border-line px-4 py-2.5 lg:px-5 lg:py-3.5">
          <span lang={language === 'am' ? 'en' : 'am'} className="font-display font-semibold leading-snug lg:text-lg">
            {profile.nativeName}
          </span>
          <span aria-hidden className="flex gap-1.5">
            <span className="size-2 rotate-45 bg-brand" />
            <span className="size-2 rotate-45 bg-indigo" />
            <span className="size-2 rotate-45 bg-accent" />
          </span>
        </figcaption>
      </figure>
    </div>
  );
}
