import { useEffect, useRef, useState } from 'react';

const DURATION = 1100;

/**
 * Counts up to the number inside a text such as "3.85" or "12,000+", once, when it comes into view.
 * Texts such as "2nd" and visitors who prefer reduced motion get the final text at once.
 */
export function useCountUp(text: string) {
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(text);

  useEffect(() => {
    const match = /^([\d,]+(?:\.(\d+))?)(\D?)$/.exec(text);
    const element = ref.current;
    if (!match || !element || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const target = Number(match[1].replaceAll(',', ''));
    const decimals = match[2]?.length ?? 0;
    let frame = 0;

    const run = (start: number) => {
      const tick = (now: number) => {
        const progress = Math.min(1, (now - start) / DURATION);
        const value = target * (1 - (1 - progress) ** 4);
        setShown(
          progress === 1
            ? text
            : value.toLocaleString('en', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + match[3],
        );
        if (progress < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    };
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      run(performance.now());
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [text]);

  return { ref, shown };
}
