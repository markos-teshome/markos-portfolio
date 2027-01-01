import { useEffect, useRef } from 'react';

const TILT = 2; // Degrees, at the very edge.

/**
 * Follows a mouse over an element with the custom properties --mx and --my, for `.lit` and `.edge`. With `tilt`,
 * also --rx and --ry. Does nothing for touch or with reduced motion.
 */
export function usePointerLight<T extends HTMLElement>(tilt = false) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element || !window.matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) return;
    let frame = 0;
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const box = element.getBoundingClientRect();
        const [x, y] = [event.clientX - box.left, event.clientY - box.top];
        element.style.setProperty('--mx', `${x}px`);
        element.style.setProperty('--my', `${y}px`);
        element.dataset.lit = '';
        if (!tilt) return;
        const turn = (part: number) => Math.max(-1, Math.min(1, part * 2 - 1)) * TILT;
        element.style.setProperty('--ry', `${turn(x / box.width)}deg`);
        element.style.setProperty('--rx', `${-turn(y / box.height)}deg`);
      });
    };
    const onLeave = () => {
      cancelAnimationFrame(frame);
      delete element.dataset.lit;
      for (const name of ['--rx', '--ry']) element.style.removeProperty(name);
    };
    element.addEventListener('pointermove', onMove);
    element.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(frame);
      element.removeEventListener('pointermove', onMove);
      element.removeEventListener('pointerleave', onLeave);
    };
  }, [tilt]);
  return ref;
}
