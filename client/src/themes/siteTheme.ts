import type { BoardThemeId } from './boards';

export type SiteThemeTone = 'light' | 'dark';

export type SiteThemeId =
  | 'cloth'
  | 'paper'
  | 'mint'
  | 'sky'
  | 'lavender'
  | 'sakura'
  | 'sand'
  | 'sage'
  | 'custom';

export type SiteThemeSelection = {
  id: SiteThemeId;
  customColor: string;
};

export type SiteThemePalette = {
  surface: string;
  surfaceAlt: string;
  surfaceSunken: string;
  surfaceHover: string;
  text: string;
  textBright: string;
  textDim: string;
  accent: string;
  accentHover: string;
  accentText: string;
  primary: string;
  primaryLight: string;
  onAction: string;
  gold: string;
  goldSoft: string;
  danger: string;
  success: string;
  border: string;
  borderStrong: string;
};

export type SiteThemeConfig = {
  id: SiteThemeId;
  labelKey: string;
  tone: SiteThemeTone;
  swatch: string;
};

export const DEFAULT_SITE_THEME_ID: SiteThemeId = 'cloth';
export const DEFAULT_CUSTOM_SURFACE_COLOR = '#f6eedd';

export const SITE_THEMES: readonly SiteThemeConfig[] = [
  { id: 'paper', labelKey: 'appearance.site_theme_paper', tone: 'light', swatch: '#f4ebd8' },
  { id: 'mint', labelKey: 'appearance.site_theme_mint', tone: 'light', swatch: '#dff1e6' },
  { id: 'sky', labelKey: 'appearance.site_theme_sky', tone: 'light', swatch: '#e0edfb' },
  { id: 'lavender', labelKey: 'appearance.site_theme_lavender', tone: 'light', swatch: '#e9e3fb' },
  { id: 'sakura', labelKey: 'appearance.site_theme_sakura', tone: 'light', swatch: '#fbe4ec' },
  { id: 'sand', labelKey: 'appearance.site_theme_sand', tone: 'light', swatch: '#f3e4cb' },
  { id: 'sage', labelKey: 'appearance.site_theme_sage', tone: 'light', swatch: '#e6eedc' },
  { id: 'cloth', labelKey: 'appearance.site_theme_cloth', tone: 'dark', swatch: '#3a332c' },
];

type Rgb = { r: number; g: number; b: number };

const WHITE: Rgb = { r: 255, g: 255, b: 255 };
/** Text ink on a light page: warm, never neutral grey. */
const INK: Rgb = { r: 34, g: 26, b: 18 };
/** Line ink for borders and wells: the hue shadows and hairlines are mixed from. */
const LINE_INK: Rgb = { r: 62, g: 48, b: 32 };

/**
 * Light site themes keep the same single accent family as the cloth theme:
 * amber for every chrome accent (action, eyebrow, state), with deep amber,
 * not green, carrying solid buttons. Green and red stay semantic.
 *
 * The fill amber is deeper than the dark theme's so cream button text clears
 * 4.5:1, and hover darkens the fill instead of washing it out (a lighter amber
 * under cream text drops below the floor).
 */
const LIGHT_ACCENTS = {
  accent: '#9c5d0d',
  accentHover: '#874f0a',
  accentText: '#8a5510',
  primary: '#8a5510',
  primaryLight: '#6b4009',
  onAction: '#fff8ec',
  gold: '#8c6a1f',
  danger: '#a8231c',
  success: '#1c6f38',
};

const SITE_THEME_CSS_VARS = [
  '--color-surface',
  '--color-surface-alt',
  '--color-surface-sunken',
  '--color-surface-hover',
  '--color-text',
  '--color-text-bright',
  '--color-text-dim',
  '--color-accent',
  '--color-accent-hover',
  '--color-accent-text',
  '--color-primary',
  '--color-primary-light',
  '--color-on-action',
  '--color-danger',
  '--color-success',
  '--color-border',
  '--color-border-strong',
  '--color-gold',
  '--color-gold-soft',
  '--surface-base',
  '--accent-action',
  '--accent-gold',
  '--accent-gold-soft',
] as const;

function parseHexColor(value: string): Rgb | null {
  const stripped = value.trim().replace(/^#/, '');
  const hex = stripped.length === 3
    ? stripped.split('').map((channel) => channel + channel).join('')
    : stripped;

  if (!/^[0-9a-f]{6}$/i.test(hex)) return null;

  return {
    r: parseInt(hex.slice(0, 2), 16),
    g: parseInt(hex.slice(2, 4), 16),
    b: parseInt(hex.slice(4, 6), 16),
  };
}

function toHex({ r, g, b }: Rgb): string {
  const channel = (value: number) => Math.max(0, Math.min(255, Math.round(value))).toString(16).padStart(2, '0');
  return `#${channel(r)}${channel(g)}${channel(b)}`;
}

function mix(from: Rgb, to: Rgb, amount: number): Rgb {
  return {
    r: from.r + (to.r - from.r) * amount,
    g: from.g + (to.g - from.g) * amount,
    b: from.b + (to.b - from.b) * amount,
  };
}

function withAlpha(hex: string, alpha: number): string {
  const rgb = parseHexColor(hex);
  if (!rgb) return hex;
  return `rgba(${Math.round(rgb.r)}, ${Math.round(rgb.g)}, ${Math.round(rgb.b)}, ${alpha})`;
}

function rgbToHsl({ r, g, b }: Rgb): { h: number; s: number; l: number } {
  const red = r / 255;
  const green = g / 255;
  const blue = b / 255;
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const delta = max - min;

  if (delta === 0) return { h: 0, s: 0, l: (max + min) / 2 };

  let hue: number;
  if (max === red) hue = ((green - blue) / delta) % 6;
  else if (max === green) hue = (blue - red) / delta + 2;
  else hue = (red - green) / delta + 4;

  return {
    h: (hue * 60 + 360) % 360,
    s: delta / (1 - Math.abs(max + min - 1)),
    l: (max + min) / 2,
  };
}

function hslToRgb(h: number, s: number, l: number): Rgb {
  const chroma = (1 - Math.abs(2 * l - 1)) * s;
  const segment = ((h % 360) + 360) % 360 / 60;
  const x = chroma * (1 - Math.abs((segment % 2) - 1));
  const match = l - chroma / 2;

  let rgb: [number, number, number];
  if (segment < 1) rgb = [chroma, x, 0];
  else if (segment < 2) rgb = [x, chroma, 0];
  else if (segment < 3) rgb = [0, chroma, x];
  else if (segment < 4) rgb = [0, x, chroma];
  else if (segment < 5) rgb = [x, 0, chroma];
  else rgb = [chroma, 0, x];

  return {
    r: (rgb[0] + match) * 255,
    g: (rgb[1] + match) * 255,
    b: (rgb[2] + match) * 255,
  };
}

/**
 * Any picked color becomes the page surface: it keeps its hue and saturation
 * but is lifted to a light background so dark text always stays readable.
 */
export function normalizeCustomSurfaceColor(value: string): string {
  const picked = parseHexColor(value) ?? parseHexColor(DEFAULT_CUSTOM_SURFACE_COLOR)!;
  const { h, s, l } = rgbToHsl(picked);
  const surfaceSaturation = Math.min(s, 0.85) * 0.92;
  const surfaceLightness = Math.min(Math.max(l, 0.86), 0.94);
  return toHex(hslToRgb(h, surfaceSaturation, surfaceLightness));
}

/**
 * Light themes follow the Radix surface ladder: the picked colour is the page
 * canvas, cards lift to near-white paper, wells sink a step below the canvas,
 * and hairlines are mixed from the same line ink so every edge shares one hue.
 * Contrast floors: border ≥ 1.5:1 on the canvas and ≥ 1.75:1 on cards,
 * body text ≥ 10:1 on cards, dim text ≥ 5:1 on the canvas.
 */
export function buildLightPalette(surfaceHex: string): SiteThemePalette {
  const base = parseHexColor(surfaceHex) ?? parseHexColor(DEFAULT_CUSTOM_SURFACE_COLOR)!;

  return {
    surface: toHex(base),
    surfaceAlt: toHex(mix(base, WHITE, 0.78)),
    surfaceSunken: toHex(mix(base, LINE_INK, 0.05)),
    surfaceHover: toHex(mix(base, LINE_INK, 0.11)),
    text: toHex(mix(base, INK, 0.84)),
    textBright: toHex(mix(base, INK, 0.92)),
    textDim: toHex(mix(base, INK, 0.68)),
    accent: LIGHT_ACCENTS.accent,
    accentHover: LIGHT_ACCENTS.accentHover,
    accentText: LIGHT_ACCENTS.accentText,
    primary: LIGHT_ACCENTS.primary,
    primaryLight: LIGHT_ACCENTS.primaryLight,
    onAction: LIGHT_ACCENTS.onAction,
    gold: LIGHT_ACCENTS.gold,
    goldSoft: withAlpha(LIGHT_ACCENTS.gold, 0.55),
    danger: LIGHT_ACCENTS.danger,
    success: LIGHT_ACCENTS.success,
    border: toHex(mix(base, LINE_INK, 0.24)),
    borderStrong: toHex(mix(base, LINE_INK, 0.4)),
  };
}

const SITE_BOARD_PAIRS: Record<Exclude<SiteThemeId, 'custom'>, BoardThemeId> = {
  cloth: 'classic-wood',
  paper: 'ivory',
  mint: 'jade',
  sky: 'slate',
  lavender: 'slate',
  sakura: 'ivory',
  sand: 'classic-wood',
  sage: 'jade',
};

/**
 * Board tone that sits comfortably on the chosen page surface, so a cool page
 * background is never paired with a warm timber board.
 */
export function recommendBoardThemeId(selection: SiteThemeSelection): BoardThemeId {
  if (selection.id !== 'custom') return SITE_BOARD_PAIRS[selection.id];

  const picked = parseHexColor(selection.customColor) ?? parseHexColor(DEFAULT_CUSTOM_SURFACE_COLOR)!;
  const { h, s } = rgbToHsl(picked);

  if (s < 0.12) return 'ivory';
  if (h >= 75 && h < 165) return 'jade';
  if (h >= 165 && h < 300) return 'slate';
  if (h >= 300 || h < 30) return 'ivory';
  return 'classic-wood';
}

export function getSiteThemeById(id: string): SiteThemeConfig | undefined {
  return SITE_THEMES.find((theme) => theme.id === id);
}

export function normalizeSiteThemeId(value: unknown): SiteThemeId {
  if (typeof value === 'string' && (value === 'custom' || getSiteThemeById(value))) {
    return value as SiteThemeId;
  }
  return DEFAULT_SITE_THEME_ID;
}

export function getSiteThemePalette(selection: SiteThemeSelection): SiteThemePalette | null {
  if (selection.id === 'cloth') return null;
  if (selection.id === 'custom') return buildLightPalette(normalizeCustomSurfaceColor(selection.customColor));

  const preset = getSiteThemeById(selection.id);
  if (!preset || preset.tone === 'dark') return null;
  return buildLightPalette(preset.swatch);
}

export function getSiteThemeTone(selection: SiteThemeSelection): SiteThemeTone {
  if (selection.id === 'cloth') return 'dark';
  if (selection.id === 'custom') return 'light';
  return getSiteThemeById(selection.id)?.tone ?? 'dark';
}

export function applySiteTheme(
  selection: SiteThemeSelection,
  root: HTMLElement = document.documentElement,
): void {
  const palette = getSiteThemePalette(selection);
  root.dataset.siteTheme = selection.id;
  root.dataset.siteTone = getSiteThemeTone(selection);

  if (!palette) {
    for (const name of SITE_THEME_CSS_VARS) root.style.removeProperty(name);
    return;
  }

  root.style.setProperty('--color-surface', palette.surface);
  root.style.setProperty('--color-surface-alt', palette.surfaceAlt);
  root.style.setProperty('--color-surface-sunken', palette.surfaceSunken);
  root.style.setProperty('--color-surface-hover', palette.surfaceHover);
  root.style.setProperty('--color-text', palette.text);
  root.style.setProperty('--color-text-bright', palette.textBright);
  root.style.setProperty('--color-text-dim', palette.textDim);
  root.style.setProperty('--color-accent', palette.accent);
  root.style.setProperty('--color-accent-hover', palette.accentHover);
  root.style.setProperty('--color-accent-text', palette.accentText);
  root.style.setProperty('--color-primary', palette.primary);
  root.style.setProperty('--color-primary-light', palette.primaryLight);
  root.style.setProperty('--color-on-action', palette.onAction);
  root.style.setProperty('--color-danger', palette.danger);
  root.style.setProperty('--color-success', palette.success);
  root.style.setProperty('--color-border', palette.border);
  root.style.setProperty('--color-border-strong', palette.borderStrong);
  root.style.setProperty('--color-gold', palette.gold);
  root.style.setProperty('--color-gold-soft', palette.goldSoft);
  root.style.setProperty('--surface-base', palette.surface);
  root.style.setProperty('--accent-action', palette.accent);
  root.style.setProperty('--accent-gold', palette.gold);
  root.style.setProperty('--accent-gold-soft', palette.goldSoft);
}
