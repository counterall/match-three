// Player settings: pure parsing/validation here, DOM wiring in settings-ui.ts.

import { DEFAULT_LANGUAGE, detectLanguage, isLanguage, type Language, type MessageKey } from './i18n';

/**
 * The themes, each a token block in style.css. `color` is its page background
 * (--bg), used as the browser/status-bar colour (<meta name="theme-color">); the
 * head script in index.html repeats these pairs for first paint.
 */
export const THEMES = [
  { id: 'neon', labelKey: 'themeNeon', color: '#07041a' },
  { id: 'pastel', labelKey: 'themePastel', color: '#fbf5ff' },
  { id: 'midnight', labelKey: 'themeMidnight', color: '#10141f' },
  { id: 'daylight', labelKey: 'themeDaylight', color: '#eef1f6' },
] as const satisfies readonly { id: string; labelKey: MessageKey; color: string }[];

export type ThemeId = (typeof THEMES)[number]['id'];

/**
 * What the Theme setting can hold: a theme, or Auto (issue #42), which follows the
 * system's light/dark mode. Auto is kept out of THEMES since it has no tokens.
 */
export const THEME_CHOICES = [...THEMES, { id: 'auto', labelKey: 'themeAuto' }] as const;

export type ThemeSetting = (typeof THEME_CHOICES)[number]['id'];

/** The themes Auto picks for a dark and a light system scheme. */
export const AUTO_THEMES = { dark: 'midnight', light: 'daylight' } as const satisfies Record<string, ThemeId>;

/** Round length options, in minutes (labelled with the 'minutes' message). */
export const TIME_LIMITS = [{ minutes: 3 }, { minutes: 5 }, { minutes: 10 }] as const;

export type TimeLimit = (typeof TIME_LIMITS)[number]['minutes'];

/** How gems are drawn: the geometric shapes, or animal faces (see animals.ts). */
export const GEM_STYLES = [
  { id: 'shapes', labelKey: 'gemStyleShapes' },
  { id: 'animals', labelKey: 'gemStyleAnimals' },
] as const satisfies readonly { id: string; labelKey: MessageKey }[];

export type GemStyleId = (typeof GEM_STYLES)[number]['id'];

export interface Settings {
  theme: ThemeSetting;
  /** Round length in minutes. */
  timeLimit: TimeLimit;
  language: Language;
  gemStyle: GemStyleId;
  /** Diagonal matches (issue #30): 3+ along a diagonal also match. */
  diagonal: boolean;
}

export const SETTINGS_KEY = 'neon-cascade:settings';

export const DEFAULT_SETTINGS: Settings = { theme: 'auto', timeLimit: 3, language: DEFAULT_LANGUAGE, gemStyle: 'shapes', diagonal: false };

export function isThemeId(value: unknown): value is ThemeId {
  return THEMES.some((t) => t.id === value);
}

export function isThemeSetting(value: unknown): value is ThemeSetting {
  return THEME_CHOICES.some((t) => t.id === value);
}

/** The theme to show for a setting; Auto follows the system scheme. */
export function resolveTheme(setting: ThemeSetting, prefersDark: boolean): ThemeId {
  if (setting !== 'auto') return setting;
  return prefersDark ? AUTO_THEMES.dark : AUTO_THEMES.light;
}

export function isGemStyle(value: unknown): value is GemStyleId {
  return GEM_STYLES.some((g) => g.id === value);
}

export function isTimeLimit(value: unknown): value is TimeLimit {
  return TIME_LIMITS.some((t) => t.minutes === value);
}

/**
 * Parses stored settings, falling back to defaults for anything missing or invalid.
 * `fallbackLanguage` (normally the browser's language) is used when none is saved.
 */
export function parseSettings(raw: string | null, fallbackLanguage: Language = DEFAULT_SETTINGS.language): Settings {
  let data: unknown;
  try {
    data = raw ? JSON.parse(raw) : {};
  } catch {
    data = {};
  }
  const obj = (typeof data === 'object' && data !== null ? data : {}) as Record<string, unknown>;
  return {
    theme: isThemeSetting(obj.theme) ? obj.theme : DEFAULT_SETTINGS.theme,
    timeLimit: isTimeLimit(obj.timeLimit) ? obj.timeLimit : DEFAULT_SETTINGS.timeLimit,
    language: isLanguage(obj.language) ? obj.language : fallbackLanguage,
    gemStyle: isGemStyle(obj.gemStyle) ? obj.gemStyle : DEFAULT_SETTINGS.gemStyle,
    diagonal: typeof obj.diagonal === 'boolean' ? obj.diagonal : DEFAULT_SETTINGS.diagonal,
  };
}

function browserLanguage(): Language {
  return detectLanguage(navigator.languages?.length ? navigator.languages : [navigator.language ?? '']);
}

export function loadSettings(): Settings {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(SETTINGS_KEY);
  } catch {
    /* storage unavailable; use defaults */
  }
  return parseSettings(raw, browserLanguage());
}

export function saveSettings(settings: Settings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    /* storage unavailable; settings just won't persist */
  }
}

const DARK_QUERY = '(prefers-color-scheme: dark)';
let themeSetting: ThemeSetting = DEFAULT_SETTINGS.theme;
let darkQuery: MediaQueryList | null | undefined;

function systemDarkQuery(): MediaQueryList | null {
  if (darkQuery === undefined) {
    darkQuery = typeof matchMedia === 'function' ? matchMedia(DARK_QUERY) : null;
    // One listener for the page's lifetime; it only acts while the setting is Auto,
    // and only swaps the theme tokens, so the board, score and clock are untouched.
    const onChange = () => {
      if (themeSetting === 'auto') showTheme(resolveTheme(themeSetting, darkQuery!.matches));
    };
    if (typeof darkQuery?.addEventListener === 'function') darkQuery.addEventListener('change', onChange);
    else darkQuery?.addListener?.(onChange); // Safari before 14

  }
  return darkQuery;
}

function showTheme(theme: ThemeId): void {
  document.documentElement.dataset.theme = theme;
  const color = THEMES.find((th) => th.id === theme)!.color;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', color);
}

/** Shows the theme for a setting, and keeps following the system scheme while it is Auto. */
export function applyTheme(setting: ThemeSetting): void {
  themeSetting = setting;
  showTheme(resolveTheme(setting, systemDarkQuery()?.matches ?? false));
}
