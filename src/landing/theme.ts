// Light or dark landing page. The page opens in the system's mode; a choice made with the
// toggle is saved on the device and wins from then on. The class `dark` on <html> is the
// single source of truth: CSS, the toggle and the gradient all read it.

export type Theme = 'light' | 'dark';

const KEY = 'fontry-theme';
// Matches the CSS colour fade. The ink blend waits for it, see `unink` in landing.css.
const FADE_MS = 950;
const THEME_COLOR: Record<Theme, string> = { light: '#ffffff', dark: '#07060b' };

/**
 * Runs inline before the first paint, so a dark system never sees a white flash.
 * Plain ES5 in a string: it is hashed into the CSP at build time.
 */
export const THEME_SCRIPT = `try{var s=localStorage.getItem('${KEY}'),d=s?s==='dark':matchMedia('(prefers-color-scheme: dark)').matches;if(d)document.documentElement.classList.add('dark')}catch(e){}`;

const listeners = new Set<() => void>();
let inkTimer = 0;

export function currentTheme(): Theme {
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}

export function subscribeTheme(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Points the browser bar colour at the theme. */
export function syncThemeColor(theme: Theme = currentTheme()) {
  for (const meta of document.querySelectorAll('meta[name="theme-color"]')) {
    meta.setAttribute('content', THEME_COLOR[theme]);
  }
}

function applyTheme(theme: Theme) {
  const root = document.documentElement;
  if (theme === currentTheme()) return;
  root.classList.toggle('dark', theme === 'dark');
  // White text under a multiply blend would vanish mid-fade, so the blend comes back only
  // once the page is fully light again.
  window.clearTimeout(inkTimer);
  if (theme === 'light') {
    root.classList.add('unink');
    inkTimer = window.setTimeout(() => root.classList.remove('unink'), FADE_MS);
  }
  syncThemeColor(theme);
  for (const listener of listeners) listener();
}

/** The toggle: applies the theme and remembers it on this device. */
export function chooseTheme(theme: Theme) {
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    // Storage can be blocked; the choice then lasts for this visit only.
  }
  applyTheme(theme);
}

function onSystemChange(event: MediaQueryListEvent) {
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(KEY);
  } catch {
    saved = null;
  }
  if (!saved) applyTheme(event.matches ? 'dark' : 'light');
}

/** Follows the system setting live, unless the visitor picked a theme with the toggle. */
export function followSystemTheme() {
  const query = matchMedia('(prefers-color-scheme: dark)');
  query.addEventListener('change', onSystemChange);
  return () => query.removeEventListener('change', onSystemChange);
}
