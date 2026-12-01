// The settings popup (a native <dialog>). Add new settings as extra <section>s;
// tag their text with data-i18n (see i18n.ts).

import { gemSvg } from './gems';
import { LANGUAGES, applyLanguage, isLanguage, t, type Language } from './i18n';
import {
  GEM_STYLES,
  AUTO_THEMES,
  THEME_CHOICES,
  TIME_LIMITS,
  applyTheme,
  isGemStyle,
  isThemeSetting,
  isTimeLimit,
  loadSettings,
  saveSettings,
  type GemStyleId,
  type Settings,
  type TimeLimit,
} from './settings';

const PREVIEW_TYPES = [0, 1, 2, 5];

const miniGems = (types: readonly number[], style: GemStyleId): string =>
  types.map((type) => `<span class="mini-gem" data-type="${type}">${gemSvg(type, style)}</span>`).join('');

/**
 * A theme card's preview. Auto (issue #42) shows its two themes side by side: the
 * day half on the left, the night half on the right, each with its own tokens.
 */
export function themePreview(id: string, style: GemStyleId): string {
  if (id !== 'auto') return `<span class="theme-preview">${miniGems(PREVIEW_TYPES, style)}</span>`;
  return `<span class="theme-preview auto-preview">
          <span class="auto-half" data-theme="${AUTO_THEMES.light}">${miniGems([PREVIEW_TYPES[0], PREVIEW_TYPES[2]], style)}</span>
          <span class="auto-half" data-theme="${AUTO_THEMES.dark}">${miniGems([PREVIEW_TYPES[1], PREVIEW_TYPES[3]], style)}</span>
        </span>`;
}

export interface SettingsHooks {
  /** The dialog opened (true) or closed (false). */
  onOpenChange?: (open: boolean) => void;
  onTimeLimitChange?: (minutes: TimeLimit) => void;
  /** The page has already been translated when this runs. */
  onLanguageChange?: (language: Language) => void;
  onGemStyleChange?: (style: GemStyleId) => void;
  /** Diagonal matches turned on or off (issue #30). */
  onDiagonalChange?: (on: boolean) => void;
}

const DIAGONAL_OPTIONS = [
  { value: 'off', labelKey: 'diagonalOff' },
  { value: 'on', labelKey: 'diagonalOn' },
] as const;

/** Wires up the settings dialog and returns the live settings object. */
export function initSettings(hooks: SettingsHooks = {}): Readonly<Settings> {
  const settings: Settings = loadSettings();
  applyTheme(settings.theme);
  const lang = settings.language;

  const dialog = document.querySelector<HTMLDialogElement>('#settings')!;
  const openBtn = document.querySelector<HTMLButtonElement>('#open-settings')!;
  const themeGrid = dialog.querySelector<HTMLDivElement>('#theme-options')!;
  const gemStyleGroup = dialog.querySelector<HTMLDivElement>('#gem-style-options')!;
  const timeGroup = dialog.querySelector<HTMLDivElement>('#time-options')!;
  const languageGroup = dialog.querySelector<HTMLDivElement>('#language-options')!;
  const diagonalGroup = dialog.querySelector<HTMLDivElement>('#diagonal-options')!;

  // The Auto card has no theme of its own: its frame follows the active theme.
  themeGrid.innerHTML = THEME_CHOICES.map(
    (th) => `
      <label class="theme-option${th.id === 'auto' ? ' theme-option-auto' : ''}"${th.id === 'auto' ? '' : ` data-theme="${th.id}"`}>
        <input type="radio" name="theme" value="${th.id}" ${th.id === settings.theme ? 'checked' : ''} />
        ${themePreview(th.id, settings.gemStyle)}
        <span class="theme-name" data-i18n="${th.labelKey}">${t(lang, th.labelKey)}</span>
      </label>`,
  ).join('');

  gemStyleGroup.innerHTML = GEM_STYLES.map(
    (g) => `
      <label class="pill-option">
        <input type="radio" name="gem-style" value="${g.id}" ${g.id === settings.gemStyle ? 'checked' : ''} />
        <span data-i18n="${g.labelKey}">${t(lang, g.labelKey)}</span>
      </label>`,
  ).join('');

  timeGroup.innerHTML = TIME_LIMITS.map(
    ({ minutes }) => `
      <label class="pill-option">
        <input type="radio" name="time-limit" value="${minutes}" ${minutes === settings.timeLimit ? 'checked' : ''} />
        <span data-i18n="minutes" data-i18n-n="${minutes}">${t(lang, 'minutes', { n: minutes })}</span>
      </label>`,
  ).join('');

  diagonalGroup.innerHTML = DIAGONAL_OPTIONS.map(
    (o) => `
      <label class="pill-option">
        <input type="radio" name="diagonal" value="${o.value}" ${(o.value === 'on') === settings.diagonal ? 'checked' : ''} />
        <span data-i18n="${o.labelKey}">${t(lang, o.labelKey)}</span>
      </label>`,
  ).join('');

  // Each language is named in itself (and tagged with its lang), so it never changes.
  languageGroup.innerHTML = LANGUAGES.map(
    (l) => `
      <label class="pill-option">
        <input type="radio" name="language" value="${l.id}" ${l.id === settings.language ? 'checked' : ''} />
        <span lang="${l.id}">${l.label}</span>
      </label>`,
  ).join('');

  applyLanguage(settings.language);

  themeGrid.addEventListener('change', (e) => {
    const value = (e.target as HTMLInputElement).value;
    if (!isThemeSetting(value)) return;
    settings.theme = value;
    applyTheme(value);
    saveSettings(settings);
  });

  gemStyleGroup.addEventListener('change', (e) => {
    const value = (e.target as HTMLInputElement).value;
    if (!isGemStyle(value)) return;
    settings.gemStyle = value;
    saveSettings(settings);
    // The theme previews show gems in the chosen style too.
    themeGrid.querySelectorAll<HTMLElement>('.mini-gem').forEach((el) => {
      el.innerHTML = gemSvg(Number(el.dataset.type), value);
    });
    hooks.onGemStyleChange?.(value);
  });

  timeGroup.addEventListener('change', (e) => {
    const value = Number((e.target as HTMLInputElement).value);
    if (!isTimeLimit(value)) return;
    settings.timeLimit = value;
    saveSettings(settings);
    hooks.onTimeLimitChange?.(value);
  });

  diagonalGroup.addEventListener('change', (e) => {
    const value = (e.target as HTMLInputElement).value;
    if (value !== 'on' && value !== 'off') return;
    settings.diagonal = value === 'on';
    saveSettings(settings);
    hooks.onDiagonalChange?.(settings.diagonal);
  });

  languageGroup.addEventListener('change', (e) => {
    const value = (e.target as HTMLInputElement).value;
    if (!isLanguage(value)) return;
    settings.language = value;
    applyLanguage(value);
    saveSettings(settings);
    hooks.onLanguageChange?.(value);
  });

  openBtn.addEventListener('click', () => {
    dialog.showModal();
    hooks.onOpenChange?.(true);
    themeGrid.querySelector<HTMLInputElement>('input:checked')?.focus();
  });

  // Fires for the buttons, Escape and backdrop clicks alike.
  dialog.addEventListener('close', () => hooks.onOpenChange?.(false));

  // Clicking the dimmed backdrop (outside the panel) closes the dialog.
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });

  return settings;
}
