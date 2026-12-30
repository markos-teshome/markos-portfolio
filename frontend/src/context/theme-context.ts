import { createContext, use } from 'react';

export type Theme = 'light' | 'dark';
export const THEME_KEY = 'mt-theme';

export const ThemeContext = createContext<{ theme: Theme; toggleTheme: (from?: Element) => void }>({
  theme: 'light',
  toggleTheme: () => undefined,
});

export const useTheme = () => use(ThemeContext);
