// Themes: Neon and Pastel (issue #24 removed Dark), plus Midnight, Daylight and
// Auto (issue #42). Auto is a setting, not a theme: it resolves to Midnight or
// Daylight from the system's colour scheme, so it has no token block of its own.
import { describe, expect, it, vi } from 'vitest';
import css from './style.css?raw';
import html from '../index.html?raw';
import { themePreview } from './settings-ui';
import { LANGUAGES, MESSAGES } from './i18n';
import { AUTO_THEMES, DEFAULT_SETTINGS, THEMES, THEME_CHOICES, isThemeSetting, parseSettings, resolveTheme } from './settings';

const tokenBlock = (theme: string): string =>
  css.match(new RegExp(`\\[data-theme='${theme}'\\]\\s*\\{([^}]*)\\}`))?.[1] ?? '';
const tokenNames = (block: string): string[] => [...block.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]).sort();
const tokenValue = (block: string, name: string): string =>
  block.match(new RegExp(`${name}:\\s*([^;]+);`))?.[1].trim() ?? '';

describe('themes', () => {
  it('offers Neon, Pastel, Midnight and Daylight, then Auto as a choice', () => {
    expect(THEMES.map((th) => th.id)).toEqual(['neon', 'pastel', 'midnight', 'daylight']);
    expect(THEME_CHOICES.map((th) => th.id)).toEqual(['neon', 'pastel', 'midnight', 'daylight', 'auto']);
  });

  it('has a token block for every theme and none for removed ones (or for auto)', () => {
    const blocks = [...css.matchAll(/\[data-theme='([\w-]+)'\]\s*\{/g)].map((m) => m[1]);
    expect(blocks.sort()).toEqual(THEMES.map((th) => th.id).sort());
  });

  it('defines exactly the tokens Neon defines in every theme', () => {
    const neon = tokenNames(tokenBlock('neon'));
    expect(neon.length).toBeGreaterThan(40);
    for (const { id } of THEMES) expect(tokenNames(tokenBlock(id)), id).toEqual(neon);
  });

  it('declares each theme as dark or light for the browser', () => {
    const scheme = (id: string) => tokenBlock(id).match(/color-scheme:\s*(\w+)/)?.[1];
    expect(scheme('midnight')).toBe('dark');
    expect(scheme('daylight')).toBe('light');
  });

  it('uses the agreed Midnight and Daylight colours', () => {
    const gems = (id: string) => Array.from({ length: 7 }, (_, i) => tokenValue(tokenBlock(id), `--gem-${i}`));
    expect(gems('midnight')).toEqual(['#d77a9e', '#6aaed6', '#6fbf7f', '#d9b95c', '#d98c5f', '#9d86d9', '#d4646f']);
    expect(gems('daylight')).toEqual(['#d6338a', '#1f8ad6', '#22a356', '#f0b400', '#f06d1a', '#7d4fd6', '#e0303f']);
    expect(tokenValue(tokenBlock('midnight'), '--bg')).toBe('#10141f');
    expect(tokenValue(tokenBlock('midnight'), '--text')).toBe('#cdd5e4');
    expect(tokenValue(tokenBlock('midnight'), '--glow')).toBe('0.12');
    expect(tokenValue(tokenBlock('daylight'), '--bg')).toBe('#eef1f6');
    expect(tokenValue(tokenBlock('daylight'), '--text')).toBe('#1d2333');
    expect(tokenValue(tokenBlock('daylight'), '--glow')).toBe('0');
  });

  it("gives each theme's browser colour (theme-color) as its page background", () => {
    for (const th of THEMES) expect(th.color, th.id).toBe(tokenValue(tokenBlock(th.id), '--bg'));
  });

  it('outlines Daylight gems in a darker edge, and only Daylight', () => {
    expect(css).toMatch(/\.gem-body\s*\{[^}]*stroke:\s*color-mix\(in srgb, var\(--c\), var\(--gem-outline\) var\(--gem-outline-mix\)\)/);
    for (const { id } of THEMES) {
      if (id !== 'daylight') expect(tokenValue(tokenBlock(id), '--gem-outline-mix'), id).toBe('0%');
    }
    expect(parseFloat(tokenValue(tokenBlock('daylight'), '--gem-outline-mix'))).toBeGreaterThan(0);
  });

  it('lays the five theme cards out three to a row', () => {
    const grid = css.match(/\.theme-grid\s*\{([^}]*)\}/)?.[1] ?? '';
    expect(grid).toMatch(/grid-template-columns:\s*repeat\(3,/);
  });

  it('drops to two theme cards a row on very narrow phones', () => {
    const narrow = css.match(/@media \(max-width: 380px\) \{([\s\S]*?)\n\}/)?.[1] ?? '';
    expect(narrow).toMatch(/\.theme-grid\s*\{\s*grid-template-columns:\s*repeat\(2,/);
  });

  it('names every theme choice in every language', () => {
    for (const { id } of LANGUAGES) {
      for (const th of THEME_CHOICES) expect(MESSAGES[id][th.labelKey], `${id} ${th.id}`).toBeTruthy();
    }
    expect(MESSAGES['zh-CN'].themeAuto).not.toBe(MESSAGES.en.themeAuto);
  });

  it('drops the Dark label from every language', () => {
    for (const messages of Object.values(MESSAGES)) {
      expect(messages).not.toHaveProperty('themeDark');
    }
  });

  it('previews Auto as half Daylight, half Midnight', () => {
    expect(AUTO_THEMES).toEqual({ dark: 'midnight', light: 'daylight' });
    const halves = themePreview('auto', 'shapes').split('class="auto-half"').slice(1);
    expect(halves.map((h) => h.match(/^ data-theme="(\w+)"/)?.[1])).toEqual(['daylight', 'midnight']);
    for (const half of halves) expect(half.match(/class="mini-gem"/g)).toHaveLength(2);
    // Theme cards preview four gems on their own tokens; the label carries data-theme.
    expect(themePreview('neon', 'animals').match(/class="mini-gem"/g)).toHaveLength(4);
    expect(themePreview('neon', 'animals')).not.toContain('data-theme');
  });

  it('ships a theme-color meta for the status bar', () => {
    expect(html).toMatch(/<meta name="theme-color" content="#[0-9a-f]{6}"/i);
  });
});

describe('theme setting', () => {
  it('defaults to Auto', () => {
    expect(DEFAULT_SETTINGS.theme).toBe('auto');
    expect(parseSettings(null).theme).toBe('auto');
  });

  it('keeps every saved theme choice, including auto', () => {
    for (const { id } of THEME_CHOICES) expect(parseSettings(JSON.stringify({ theme: id })).theme).toBe(id);
  });

  it('moves players with a removed or invalid theme to Auto and keeps their other settings', () => {
    expect(parseSettings('{"theme":"dark","timeLimit":10,"language":"zh-CN","gemStyle":"animals"}', 'en')).toEqual({
      theme: 'auto',
      timeLimit: 10,
      language: 'zh-CN',
      gemStyle: 'animals',
      diagonal: false,
    });
    for (const theme of ['minimal', 'rainbow', 42, null, 'Auto']) {
      expect(parseSettings(JSON.stringify({ theme })).theme, String(theme)).toBe('auto');
    }
  });

  it('accepts only theme ids and auto as settings', () => {
    expect(isThemeSetting('auto')).toBe(true);
    expect(isThemeSetting('daylight')).toBe(true);
    expect(isThemeSetting('dark')).toBe(false);
    expect(isThemeSetting(undefined)).toBe(false);
  });

  it('resolves Auto from the system scheme and leaves other themes alone', () => {
    expect(resolveTheme('auto', true)).toBe('midnight');
    expect(resolveTheme('auto', false)).toBe('daylight');
    for (const { id } of THEMES) {
      expect(resolveTheme(id, true)).toBe(id);
      expect(resolveTheme(id, false)).toBe(id);
    }
  });
});

describe('applyTheme', () => {
  it('follows live system scheme changes only while the setting is Auto', async () => {
    vi.resetModules();
    const listeners: (() => void)[] = [];
    const mql = { matches: true, addEventListener: (_: string, fn: () => void) => listeners.push(fn) };
    const meta = { content: '', setAttribute: (_: string, v: string) => (meta.content = v) };
    const root = { dataset: {} as Record<string, string> };
    vi.stubGlobal('matchMedia', (q: string) => (q === '(prefers-color-scheme: dark)' ? mql : { matches: false }));
    vi.stubGlobal('document', { documentElement: root, querySelector: () => meta });
    try {
      const { applyTheme } = await import('./settings');
      const color = (id: string) => THEMES.find((th) => th.id === id)!.color;

      applyTheme('auto');
      expect(root.dataset.theme).toBe('midnight');
      expect(meta.content).toBe(color('midnight'));

      mql.matches = false;
      listeners.forEach((fn) => fn());
      expect(root.dataset.theme).toBe('daylight');
      expect(meta.content).toBe(color('daylight'));

      applyTheme('neon');
      mql.matches = true;
      listeners.forEach((fn) => fn());
      expect(root.dataset.theme).toBe('neon');
      expect(meta.content).toBe(color('neon'));

      applyTheme('auto');
      expect(root.dataset.theme).toBe('midnight');
      expect(listeners).toHaveLength(1);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
