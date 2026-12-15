import { useEffect, useSyncExternalStore } from 'react';

import {
  type Theme,
  chooseTheme,
  currentTheme,
  followSystemTheme,
  subscribeTheme,
  syncThemeColor,
} from './theme';

// The pre-built page is light; the inline theme script may already have switched it.
const serverTheme = (): Theme => 'light';

/** "Dark" / "Light" in the middle of the poster corners. */
export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribeTheme, currentTheme, serverTheme);
  const next: Theme = theme === 'dark' ? 'light' : 'dark';

  useEffect(() => {
    syncThemeColor();
    return followSystemTheme();
  }, []);

  return (
    <button
      type="button"
      className="landing-theme"
      aria-label={`Switch to ${next} mode`}
      onClick={() => chooseTheme(next)}
    >
      {next === 'dark' ? 'Dark' : 'Light'}
    </button>
  );
}
