import type { PointerEvent } from 'react';
import { NeuralField } from '@/components/art/NeuralField';
import { useOffscreenPause } from '@/hooks/useOffscreenPause';
import { t } from '@/text';
import type { Profile } from '@/types/content';
import { hasAsset, HERO_PORTRAIT } from '@/utils/assets';
import { Logo } from './Logo';

const MAX_TILT = 2.4; // Degrees.

/** Leans the photo slightly towards a mouse. Touch, paused and reduced motion leave it still. */
function lean(event: PointerEvent<HTMLDivElement>) {
  const area = event.currentTarget;
  if (event.pointerType !== 'mouse' || area.closest('[data-still]')) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const box = area.getBoundingClientRect();
  const at = (offset: number, size: number) => Math.max(-1, Math.min(1, (offset / size) * 2 - 1)) * MAX_TILT;
  area.style.setProperty('--ry', `${at(event.clientX - box.left, box.width).toFixed(2)}deg`);
  area.style.setProperty('--rx', `${(-at(event.clientY - box.top, box.height)).toFixed(2)}deg`);
}

function settle(event: PointerEvent<HTMLDivElement>) {
  event.currentTarget.style.removeProperty('--rx');
  event.currentTarget.style.removeProperty('--ry');
}

/** The whole square photo, chosen in the dashboard, in front of soft light and a quiet network. */
export function Portrait({ profile }: { profile: Profile }) {
  const ref = useOffscreenPause<HTMLDivElement>();
  const own = profile.portrait && hasAsset(profile.portrait.src) ? profile.portrait : null;
  return (
    <div ref={ref} className="relative mx-auto w-full max-w-[28rem] lg:max-w-none">
      <div aria-hidden className="portrait-light" />
      <NeuralField />
      <div className="portrait-in relative" onPointerMove={lean} onPointerLeave={settle}>
        <div className="portrait-frame">
          {own || hasAsset(HERO_PORTRAIT) ? (
            <img
              src={own?.src ?? HERO_PORTRAIT}
              alt={own?.alt ?? t('pages.hero.portraitAlt', { name: profile.fullName })}
              width={960}
              height={960}
              fetchPriority="high"
              className="block aspect-square h-auto w-full object-cover"
            />
          ) : (
            <div className="grid aspect-square place-items-center bg-surface">
              <Logo className="w-36" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
