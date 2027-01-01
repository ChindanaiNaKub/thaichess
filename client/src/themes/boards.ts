import { PIECE_THEMES, type PieceThemeConfig } from './pieces';

export type BoardThemeId =
  | 'classic-wood'
  | 'dark-wood'
  | 'bamboo'
  | 'jade'
  | 'sage-mist'
  | 'lavender-veil'
  | 'porcelain-blue'
  | 'slate'
  | 'midnight-ink'
  | 'forest-night'
  | 'obsidian-gold'
  | 'ivory'
  | 'champagne'
  | 'porcelain'
  | 'rosewood'
  | 'golden-temple'
  | 'lotus-blush'
  | 'silk-jade'
  | 'custom';

export type BoardThemeCategory = 'classic' | 'thai' | 'soft' | 'dark' | 'elegant';
export const BOARD_THEME_CATEGORIES: BoardThemeCategory[] = ['classic', 'thai', 'soft', 'dark', 'elegant'];
type BoardMaterial = 'wood' | 'jade' | 'ivory' | 'slate' | 'silk';

interface RGB {
  r: number;
  g: number;
  b: number;
}

interface HSL {
  h: number;
  s: number;
  l: number;
}

interface RawBoardTheme {
  id: BoardThemeId;
  label: string;
  description: string;
  category: BoardThemeCategory;
  material: BoardMaterial;
  baseColor: string;
  gridColor: string;
  accent: string;
}

export interface BoardThemeValidation {
  gridContrast: number;
  coordinateContrast: number;
  weakestPieceContrast: number;
}

export interface BoardThemeConfig extends RawBoardTheme {
  surfaceBackground: string;
  frameBackground: string;
  coordinateColor: string;
  hoverBackground: string;
  selectedBackground: string;
  selectedRing: string;
  lastMoveBackground: string;
  premoveBackground: string;
  premoveRing: string;
  legalDot: string;
  legalCapture: string;
  checkOverlay: string;
  legacyPreviewLight: string;
  legacyPreviewDark: string;
  validation: BoardThemeValidation;
}

const MIN_GRID_CONTRAST = 1.18;
const MAX_GRID_CONTRAST = 2.45;
const MIN_COORDINATE_CONTRAST = 4.5;
const MIN_PIECE_CONTRAST = 2.35;

const RAW_BOARD_THEMES: RawBoardTheme[] = [
  {
    id: 'classic-wood',
    label: 'Classic Wood',
    description: 'Light brown timber with a calm carved grid.',
    category: 'classic',
    material: 'wood',
    baseColor: '#d0b285',
    gridColor: '#8c6b42',
    accent: '#8d7046',
  },
  {
    id: 'dark-wood',
    label: 'Dark Wood',
    description: 'Deep brown lacquer with soft gold square lines.',
    category: 'classic',
    material: 'wood',
    baseColor: '#b28b5a',
    gridColor: '#d6bb85',
    accent: '#b58d51',
  },
  {
    id: 'bamboo',
    label: 'Bamboo',
    description: 'Pale bamboo strip with olive grain lines for a garden feel.',
    category: 'classic',
    material: 'wood',
    baseColor: '#cfc59a',
    gridColor: '#817c46',
    accent: '#85823f',
  },
  {
    id: 'golden-temple',
    label: 'Golden Temple',
    description: 'Warm temple gold with deep bronze structure.',
    category: 'thai',
    material: 'silk',
    baseColor: '#d8bd80',
    gridColor: '#97762f',
    accent: '#c29a3a',
  },
  {
    id: 'lotus-blush',
    label: 'Lotus Blush',
    description: 'Soft lotus petal pink stitched with muted dusk lines.',
    category: 'thai',
    material: 'silk',
    baseColor: '#d9b9b7',
    gridColor: '#9a6b70',
    accent: '#b76a74',
  },
  {
    id: 'silk-jade',
    label: 'Silk Jade',
    description: 'Thai silk green with a deep emerald weave.',
    category: 'thai',
    material: 'silk',
    baseColor: '#a8bfa4',
    gridColor: '#5e7c5f',
    accent: '#2f6b4f',
  },
  {
    id: 'jade',
    label: 'Jade',
    description: 'Muted green lacquer with understated structure.',
    category: 'soft',
    material: 'jade',
    baseColor: '#a5b99a',
    gridColor: '#687c62',
    accent: '#6d8668',
  },
  {
    id: 'sage-mist',
    label: 'Sage Mist',
    description: 'Grey-green herbal calm with light airy lines.',
    category: 'soft',
    material: 'jade',
    baseColor: '#b6c2ac',
    gridColor: '#7a8770',
    accent: '#6e8368',
  },
  {
    id: 'lavender-veil',
    label: 'Lavender Veil',
    description: 'Dusty violet haze with soft muted structure.',
    category: 'soft',
    material: 'jade',
    baseColor: '#c3b8d1',
    gridColor: '#7b6f8e',
    accent: '#8a76a5',
  },
  {
    id: 'porcelain-blue',
    label: 'Porcelain Blue',
    description: 'Cool glazed blue-white with slate blue lines.',
    category: 'soft',
    material: 'ivory',
    baseColor: '#b7c6d0',
    gridColor: '#6c8393',
    accent: '#5f86a0',
  },
  {
    id: 'slate',
    label: 'Slate',
    description: 'Dark grey stone with soft high-clarity grid lines.',
    category: 'dark',
    material: 'slate',
    baseColor: '#959ca3',
    gridColor: '#d0d6dd',
    accent: '#7a848d',
  },
  {
    id: 'midnight-ink',
    label: 'Midnight Ink',
    description: 'Inky night blue with pale moonlight grid lines.',
    category: 'dark',
    material: 'slate',
    baseColor: '#7f8896',
    gridColor: '#d4dae4',
    accent: '#7183a0',
  },
  {
    id: 'forest-night',
    label: 'Forest Night',
    description: 'Deep mossy green with soft silver lines.',
    category: 'dark',
    material: 'slate',
    baseColor: '#71897a',
    gridColor: '#d0e0d4',
    accent: '#587a67',
  },
  {
    id: 'obsidian-gold',
    label: 'Obsidian Gold',
    description: 'Charcoal stone traced with restrained gold lines.',
    category: 'dark',
    material: 'slate',
    baseColor: '#8a8479',
    gridColor: '#e4d7b2',
    accent: '#b79c5e',
  },
  {
    id: 'ivory',
    label: 'Ivory',
    description: 'Warm cream board with refined brown guide lines.',
    category: 'elegant',
    material: 'ivory',
    baseColor: '#e8dcc2',
    gridColor: '#a98758',
    accent: '#b39464',
  },
  {
    id: 'champagne',
    label: 'Champagne',
    description: 'Pale gold champagne with soft bronze detailing.',
    category: 'elegant',
    material: 'ivory',
    baseColor: '#e2d2b5',
    gridColor: '#9b8055',
    accent: '#b59a63',
  },
  {
    id: 'porcelain',
    label: 'Porcelain',
    description: 'Cool white ceramic with delicate grey-green lines.',
    category: 'elegant',
    material: 'ivory',
    baseColor: '#dfe3e0',
    gridColor: '#7f918c',
    accent: '#6f8f95',
  },
  {
    id: 'rosewood',
    label: 'Rosewood',
    description: 'Rich red-brown hardwood with deep carved lines.',
    category: 'elegant',
    material: 'wood',
    baseColor: '#b38164',
    gridColor: '#6f4634',
    accent: '#7a4d38',
  },
];

export type CustomBoardColors = Pick<RawBoardTheme, 'baseColor' | 'gridColor' | 'accent'>;

export const DEFAULT_CUSTOM_BOARD_COLORS: CustomBoardColors = {
  baseColor: '#d0b285',
  gridColor: '#8c6b42',
  accent: '#8d7046',
};

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function parseHex(hex: string): RGB {
  const normalized = hex.replace('#', '').trim();
  const value = normalized.length === 3
    ? normalized.split('').map((part) => `${part}${part}`).join('')
    : normalized;

  if (!/^[0-9a-f]{6}$/i.test(value)) {
    throw new Error(`Unsupported color format: ${hex}`);
  }

  return {
    r: Number.parseInt(value.slice(0, 2), 16),
    g: Number.parseInt(value.slice(2, 4), 16),
    b: Number.parseInt(value.slice(4, 6), 16),
  };
}

function toHex({ r, g, b }: RGB) {
  return `#${[r, g, b]
    .map((channel) => clamp(Math.round(channel), 0, 255).toString(16).padStart(2, '0'))
    .join('')}`;
}

function rgbToHsl({ r, g, b }: RGB): HSL {
  const nr = r / 255;
  const ng = g / 255;
  const nb = b / 255;
  const max = Math.max(nr, ng, nb);
  const min = Math.min(nr, ng, nb);
  const delta = max - min;
  const l = (max + min) / 2;

  if (delta === 0) {
    return { h: 0, s: 0, l };
  }

  const s = delta / (1 - Math.abs(2 * l - 1));
  let h = 0;

  switch (max) {
    case nr:
      h = ((ng - nb) / delta) % 6;
      break;
    case ng:
      h = (nb - nr) / delta + 2;
      break;
    default:
      h = (nr - ng) / delta + 4;
      break;
  }

  return {
    h: (h * 60 + 360) % 360,
    s,
    l,
  };
}

function hslToRgb({ h, s, l }: HSL): RGB {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const hp = h / 60;
  const x = c * (1 - Math.abs((hp % 2) - 1));

  let r1 = 0;
  let g1 = 0;
  let b1 = 0;

  if (hp >= 0 && hp < 1) {
    r1 = c;
    g1 = x;
  } else if (hp < 2) {
    r1 = x;
    g1 = c;
  } else if (hp < 3) {
    g1 = c;
    b1 = x;
  } else if (hp < 4) {
    g1 = x;
    b1 = c;
  } else if (hp < 5) {
    r1 = x;
    b1 = c;
  } else {
    r1 = c;
    b1 = x;
  }

  const m = l - c / 2;

  return {
    r: (r1 + m) * 255,
    g: (g1 + m) * 255,
    b: (b1 + m) * 255,
  };
}

function adjustLightness(hex: string, amount: number) {
  const hsl = rgbToHsl(parseHex(hex));
  return toHex(hslToRgb({ ...hsl, l: clamp(hsl.l + amount, 0, 1) }));
}

function capSaturation(hex: string, maxSaturation: number) {
  const hsl = rgbToHsl(parseHex(hex));
  return toHex(hslToRgb({ ...hsl, s: Math.min(hsl.s, maxSaturation) }));
}

function mix(colorA: string, colorB: string, amount: number) {
  const a = parseHex(colorA);
  const b = parseHex(colorB);
  const ratio = clamp(amount, 0, 1);

  return toHex({
    r: a.r + (b.r - a.r) * ratio,
    g: a.g + (b.g - a.g) * ratio,
    b: a.b + (b.b - a.b) * ratio,
  });
}

function channelToLinear(channel: number) {
  const value = channel / 255;
  return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

function relativeLuminance(hex: string) {
  const { r, g, b } = parseHex(hex);
  return 0.2126 * channelToLinear(r) + 0.7152 * channelToLinear(g) + 0.0722 * channelToLinear(b);
}

function contrastRatio(colorA: string, colorB: string) {
  const lighter = Math.max(relativeLuminance(colorA), relativeLuminance(colorB));
  const darker = Math.min(relativeLuminance(colorA), relativeLuminance(colorB));
  return (lighter + 0.05) / (darker + 0.05);
}

function buildSurfaceBackground(base: string, material: BoardMaterial) {
  switch (material) {
    case 'wood':
      return [
        `linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.05) 12%, transparent 24%, rgba(123,92,54,0.07) 38%, transparent 52%, rgba(255,255,255,0.04) 68%, transparent 100%)`,
        `linear-gradient(180deg, rgba(255,255,255,0.12), transparent 16%, transparent 82%, rgba(77,52,24,0.08))`,
        base,
      ].join(', ');
    case 'jade':
      return [
        `radial-gradient(circle at 18% 16%, rgba(255,255,255,0.12), transparent 34%)`,
        `linear-gradient(180deg, rgba(255,255,255,0.07), transparent 20%, rgba(34,57,38,0.08) 100%)`,
        base,
      ].join(', ');
    case 'ivory':
      return [
        `radial-gradient(circle at 22% 18%, rgba(255,255,255,0.16), transparent 38%)`,
        `linear-gradient(180deg, rgba(255,255,255,0.12), transparent 24%, rgba(120,93,58,0.05) 100%)`,
        base,
      ].join(', ');
    case 'slate':
      return [
        `linear-gradient(180deg, rgba(255,255,255,0.08), transparent 20%, rgba(34,39,44,0.08) 100%)`,
        `radial-gradient(circle at 82% 12%, rgba(255,255,255,0.07), transparent 26%)`,
        base,
      ].join(', ');
    case 'silk':
      return [
        `repeating-linear-gradient(115deg, rgba(255,255,255,0.07) 0px, rgba(255,255,255,0.07) 2px, transparent 2px, transparent 9px)`,
        `radial-gradient(circle at 20% 15%, rgba(255,255,255,0.14), transparent 42%)`,
        `linear-gradient(180deg, rgba(255,255,255,0.08), transparent 22%, rgba(38,28,20,0.07) 100%)`,
        base,
      ].join(', ');
    default:
      return base;
  }
}

function buildFrameBackground(base: string, accent: string, material: BoardMaterial) {
  const top = mix(accent, '#f3deaf', material === 'ivory' ? 0.16 : 0.08);
  const mid = mix(base, '#433126', material === 'slate' ? 0.48 : 0.4);
  const bottom = mix(base, '#18130f', material === 'slate' ? 0.62 : 0.58);
  return `linear-gradient(180deg, ${top}, ${mid} 48%, ${bottom})`;
}

function getCoordinateColor(base: string, grid: string) {
  const dark = mix(grid, '#0d0a06', 0.96);
  const light = mix(grid, '#fffaf2', 0.96);
  const darkContrast = contrastRatio(base, dark);
  const lightContrast = contrastRatio(base, light);

  return darkContrast >= lightContrast ? dark : light;
}

const PIECE_SIDES = ['white', 'black'] as const;

interface PieceVisibility {
  contrast: number;
  sampleLuminance: number;
}

function pieceThemeSamples(theme: PieceThemeConfig, side: (typeof PIECE_SIDES)[number]): string[] {
  const palette = theme.colors?.[side];
  if (palette) {
    return [palette.fillTop, palette.fillBase, palette.fillBottom, palette.stroke];
  }

  const swatch = theme.swatch?.[side];
  return swatch ? [swatch.ink, swatch.body, swatch.glow] : [];
}

function getPieceVisibility(base: string): PieceVisibility {
  return PIECE_THEMES.reduce<PieceVisibility>((report, theme) => {
    const weakestForTheme = PIECE_SIDES.reduce<PieceVisibility>((themeWeakest, side) => {
      const samples = pieceThemeSamples(theme, side);
      if (samples.length === 0) return themeWeakest;

      const bestSample = samples.reduce<{ contrast: number; sampleLuminance: number }>((best, sample) => {
        const contrast = contrastRatio(sample, base);
        return contrast > best.contrast
          ? { contrast, sampleLuminance: relativeLuminance(sample) }
          : best;
      }, { contrast: Number.NEGATIVE_INFINITY, sampleLuminance: 0 });

      return bestSample.contrast < themeWeakest.contrast ? bestSample : themeWeakest;
    }, { contrast: Number.POSITIVE_INFINITY, sampleLuminance: 0 });

    return weakestForTheme.contrast < report.contrast ? weakestForTheme : report;
  }, { contrast: Number.POSITIVE_INFINITY, sampleLuminance: 0 });
}

function tuneBoardSurface(rawBase: string, rawGrid: string) {
  let base = capSaturation(rawBase, 0.26);
  let grid = capSaturation(rawGrid, 0.28);

  for (let step = 0; step < 48; step += 1) {
    const visibility = getPieceVisibility(base);
    const weakestPieceContrast = visibility.contrast;
    const gridContrast = contrastRatio(base, grid);

    if (
      weakestPieceContrast >= MIN_PIECE_CONTRAST &&
      gridContrast >= MIN_GRID_CONTRAST &&
      gridContrast <= MAX_GRID_CONTRAST
    ) {
      return {
        base,
        grid,
        validation: {
          gridContrast,
          weakestPieceContrast,
        },
      };
    }

    if (weakestPieceContrast < MIN_PIECE_CONTRAST) {
      // Move the board away from the piece tone that is blending into it.
      base = visibility.sampleLuminance > relativeLuminance(base)
        ? adjustLightness(base, -0.018)
        : adjustLightness(base, 0.02);
    }

    if (gridContrast < MIN_GRID_CONTRAST) {
      grid = relativeLuminance(base) > 0.52
        ? adjustLightness(grid, -0.055)
        : adjustLightness(grid, 0.06);
    } else if (gridContrast > MAX_GRID_CONTRAST) {
      grid = mix(grid, base, 0.16);
    }
  }

  const weakestPieceContrast = getPieceVisibility(base).contrast;
  const gridContrast = contrastRatio(base, grid);

  if (
    weakestPieceContrast < MIN_PIECE_CONTRAST ||
    gridContrast < MIN_GRID_CONTRAST ||
    gridContrast > MAX_GRID_CONTRAST
  ) {
    throw new Error(`Board theme failed Makruk surface validation (${base} / ${grid}).`);
  }

  return {
    base,
    grid,
    validation: {
      gridContrast,
      weakestPieceContrast,
    },
  };
}

function buildBoardTheme(theme: RawBoardTheme): BoardThemeConfig {
  const tuned = tuneBoardSurface(theme.baseColor, theme.gridColor);
  const hoverBackground = `linear-gradient(180deg, rgba(255,255,255,0.1), transparent 45%), ${mix(tuned.base, '#fff6df', 0.12)}`;
  const selectedBackground = `linear-gradient(180deg, rgba(255,255,255,0.16), transparent 45%), ${mix(tuned.base, '#e8b020', 0.52)}`;
  const lastMoveBackground = `linear-gradient(180deg, rgba(255,255,255,0.1), transparent 42%), ${mix(tuned.base, '#e0b03a', 0.58)}`;
  const premoveBackground = `linear-gradient(180deg, rgba(255,255,255,0.08), transparent 42%), ${mix(tuned.base, '#93a276', 0.28)}`;
  const legalColor = relativeLuminance(tuned.base) > 0.52 ? 'rgba(28, 20, 12, 0.68)' : 'rgba(255, 244, 220, 0.78)';
  const coordinateColor = getCoordinateColor(tuned.base, tuned.grid);
  const coordinateContrast = contrastRatio(tuned.base, coordinateColor);

  if (coordinateContrast < MIN_COORDINATE_CONTRAST) {
    throw new Error(`Board theme failed coordinate contrast validation (${tuned.base} / ${coordinateColor}).`);
  }

  return {
    id: theme.id,
    label: theme.label,
    description: theme.description,
    category: theme.category,
    material: theme.material,
    baseColor: tuned.base,
    gridColor: tuned.grid,
    accent: theme.accent,
    surfaceBackground: buildSurfaceBackground(tuned.base, theme.material),
    frameBackground: buildFrameBackground(tuned.base, theme.accent, theme.material),
    coordinateColor,
    hoverBackground,
    selectedBackground,
    selectedRing: mix(theme.accent, '#f4e4b6', 0.34),
    lastMoveBackground,
    premoveBackground,
    premoveRing: mix(theme.accent, '#dbe2bf', 0.3),
    legalDot: legalColor,
    legalCapture: legalColor,
    checkOverlay: 'radial-gradient(ellipse at center, rgba(174, 60, 47, 0.7) 0%, rgba(122, 33, 25, 0.3) 58%, transparent 84%)',
    legacyPreviewLight: mix(tuned.base, '#fff2d7', 0.34),
    legacyPreviewDark: mix(tuned.base, relativeLuminance(tuned.base) > 0.56 ? '#6f5337' : '#4d5560', 0.28),
    validation: {
      ...tuned.validation,
      coordinateContrast,
    },
  };
}

export const BOARD_THEMES: BoardThemeConfig[] = RAW_BOARD_THEMES.map(buildBoardTheme);

export const DEFAULT_BOARD_THEME_ID: BoardThemeId = 'classic-wood';

const HEX_PATTERN = /^#[0-9a-f]{6}$/i;

export function sanitizeHexColor(value: string | null | undefined, fallback: string): string {
  if (!value) return fallback;
  const trimmed = value.trim();
  if (HEX_PATTERN.test(trimmed)) return trimmed.toLowerCase();
  if (/^#[0-9a-f]{3}$/i.test(trimmed)) {
    return `#${trimmed.slice(1).split('').map((part) => `${part}${part}`).join('')}`.toLowerCase();
  }
  return fallback;
}

export function buildCustomBoardTheme(colors: CustomBoardColors): BoardThemeConfig {
  const baseColor = sanitizeHexColor(colors.baseColor, DEFAULT_CUSTOM_BOARD_COLORS.baseColor);
  const gridColor = sanitizeHexColor(colors.gridColor, DEFAULT_CUSTOM_BOARD_COLORS.gridColor);
  const accent = sanitizeHexColor(colors.accent, DEFAULT_CUSTOM_BOARD_COLORS.accent);

  return buildBoardTheme({
    id: 'custom',
    label: 'Custom',
    description: 'Your own board colors.',
    category: 'classic',
    material: 'wood',
    baseColor,
    gridColor,
    accent,
  });
}

export function getBoardThemeById(id: string | null | undefined): BoardThemeConfig {
  if (id === 'custom') {
    return buildCustomBoardTheme(DEFAULT_CUSTOM_BOARD_COLORS);
  }
  return BOARD_THEMES.find((theme) => theme.id === id) ?? BOARD_THEMES[0];
}
