import { createContext, useCallback, useEffect, useMemo, useState } from 'react';

export const ThemeContext = createContext(null);

const KEY = 'theme';
const MODES = ['light', 'dark', 'system'];

const readSaved = () => {
  try {
    const value = localStorage.getItem(KEY);
    return MODES.includes(value) ? value : 'system';
  } catch {
    return 'system';
  }
};

const systemIsDark = () => window.matchMedia('(prefers-color-scheme: dark)').matches;

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(readSaved); // what the person chose
  const [systemDark, setSystemDark] = useState(systemIsDark);

  // What is actually shown
  const resolvedTheme = theme === 'system' ? (systemDark ? 'dark' : 'light') : theme;

  // Follow the device setting while "System" is selected
  useEffect(() => {
    const query = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e) => setSystemDark(e.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  // Apply the theme to the page
  useEffect(() => {
    document.documentElement.classList.toggle('dark', resolvedTheme === 'dark');
  }, [resolvedTheme]);

  // Keep other open tabs in sync
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === KEY) setThemeState(MODES.includes(e.newValue) ? e.newValue : 'system');
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const setTheme = useCallback((next) => {
    if (!MODES.includes(next)) return;
    setThemeState(next);
    try {
      localStorage.setItem(KEY, next);
    } catch {
      // Storage can be blocked (private mode). The choice still works until the tab is closed.
    }
  }, []);

  const value = useMemo(() => ({ theme, resolvedTheme, setTheme }), [theme, resolvedTheme, setTheme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}