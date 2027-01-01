import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { THEME_KEY, ThemeContext, type Theme } from './theme-context';

function readSaved(): Theme | null {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === 'light' || saved === 'dark' ? saved : null;
  } catch {
    return null;
  }
}

function setRootTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', theme === 'light' ? '#f8fafc' : '#070a12');
}

function applyTheme(theme: Theme) {
  const root = document.documentElement;
  if (root.dataset.theme === theme) return;
  root.classList.add('theme-transition');
  setRootTheme(theme);
  window.setTimeout(() => root.classList.remove('theme-transition'), 260);
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  // index.html has already set data-theme from the saved or system preference.
  const [theme, setTheme] = useState<Theme>(() =>
    document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light',
  );

  useEffect(() => applyTheme(theme), [theme]);

  // Follow the system until the visitor makes a choice.
  useEffect(() => {
    const query = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (event: MediaQueryListEvent) => {
      if (!readSaved()) setTheme(event.matches ? 'dark' : 'light');
    };
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  /** The new theme opens in a circle from the button that was pressed, where the browser can do that. */
  const toggleTheme = useCallback(
    (from?: Element) => {
      const next = theme === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem(THEME_KEY, next);
      } catch {
        // Storage can be blocked; the choice then lasts for this visit only.
      }
      const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!from || still || !document.startViewTransition) return setTheme(next);

      const root = document.documentElement;
      const box = from.getBoundingClientRect();
      const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
      root.style.setProperty('--x', `${x}px`);
      root.style.setProperty('--y', `${y}px`);
      root.style.setProperty('--reach', `${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))}px`);
      root.classList.add('theme-reveal');
      document
        .startViewTransition(() => {
          setRootTheme(next);
          flushSync(() => setTheme(next));
        })
        .finished.finally(() => root.classList.remove('theme-reveal'));
    },
    [theme],
  );

  return <ThemeContext value={{ theme, toggleTheme }}>{children}</ThemeContext>;
}
