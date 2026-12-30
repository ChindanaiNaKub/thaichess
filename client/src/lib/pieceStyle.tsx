import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { readLocalStorage, removeLocalStorage, writeLocalStorage } from './safeStorage';
import {
  BOARD_THEMES,
  DEFAULT_BOARD_THEME_ID,
  DEFAULT_CUSTOM_BOARD_COLORS,
  buildCustomBoardTheme,
  getBoardThemeById,
  sanitizeHexColor,
  type BoardThemeConfig,
  type BoardThemeId,
  type CustomBoardColors,
} from '../themes/boards';
import {
  CORE_PIECE_SHAPE_LABEL,
  DEFAULT_CUSTOM_PIECE_COLORS,
  DEFAULT_PIECE_THEME_ID,
  PIECE_THEMES,
  buildCustomPieceTheme,
  getPieceThemeById,
  type CustomPieceColors,
  type PieceThemeConfig,
  type PieceThemeId,
} from '../themes/pieces';
import {
  DEFAULT_CUSTOM_SURFACE_COLOR,
  DEFAULT_SITE_THEME_ID,
  SITE_THEMES,
  applySiteTheme,
  normalizeSiteThemeId,
  recommendBoardThemeId,
  type SiteThemeConfig,
  type SiteThemeId,
} from '../themes/siteTheme';
import {
  DEFAULT_BACKDROP_EFFECT,
  DEFAULT_BACKDROP_IMAGE_OPACITY,
  normalizeBackdropEffect,
  normalizeBackdropImageOpacity,
  type BackdropEffectId,
} from '../themes/siteBackdrop';

type BoardAppearanceContextValue = {
  boardThemeId: BoardThemeId;
  setBoardThemeId: (themeId: BoardThemeId) => void;
  boardTheme: BoardThemeConfig;
  boardThemes: readonly BoardThemeConfig[];
  customBoardColors: CustomBoardColors;
  setCustomBoardColors: (colors: Partial<CustomBoardColors>) => void;
  pieceThemeId: PieceThemeId;
  setPieceThemeId: (themeId: PieceThemeId) => void;
  pieceTheme: PieceThemeConfig;
  pieceThemes: readonly PieceThemeConfig[];
  customPieceColors: CustomPieceColors;
  setCustomPieceColors: (colors: Partial<CustomPieceColors>) => void;
  showCoordinates: boolean;
  setShowCoordinates: (show: boolean) => void;
  pieceScale: number;
  setPieceScale: (scale: number) => void;
  pieceAnimation: boolean;
  setPieceAnimation: (enabled: boolean) => void;
  soundEnabled: boolean;
  setSoundEnabled: (enabled: boolean) => void;
  soundVolume: number;
  setSoundVolume: (volume: number) => void;
  resetAppearance: () => void;
  corePieceShapeLabel: string;
  siteThemeId: SiteThemeId;
  setSiteThemeId: (themeId: SiteThemeId) => void;
  siteThemes: readonly SiteThemeConfig[];
  customSiteColor: string;
  setCustomSiteColor: (color: string) => void;
  backdropEffect: BackdropEffectId;
  setBackdropEffect: (effect: BackdropEffectId) => void;
  backdropImage: string | null;
  setBackdropImage: (image: string | null) => void;
  backdropImageOpacity: number;
  setBackdropImageOpacity: (opacity: number) => void;
};

const PIECE_STORAGE_KEY = 'thaichess-piece-theme';
const LEGACY_PIECE_STORAGE_KEY = 'thaichess-piece-style';
const BOARD_STORAGE_KEY = 'thaichess-board-theme';
const CUSTOM_BOARD_STORAGE_KEY = 'thaichess-board-custom';
const CUSTOM_PIECE_STORAGE_KEY = 'thaichess-piece-custom';
const COORDINATES_STORAGE_KEY = 'thaichess-board-coordinates';
const PIECE_SCALE_STORAGE_KEY = 'thaichess-piece-scale';
const PIECE_ANIMATION_STORAGE_KEY = 'thaichess-piece-animation';
const SOUND_ENABLED_STORAGE_KEY = 'thaichess-sound-enabled';
const SOUND_VOLUME_STORAGE_KEY = 'thaichess-sound-volume';

export const MIN_PIECE_SCALE = 80;
export const MAX_PIECE_SCALE = 120;

const SITE_THEME_STORAGE_KEY = 'thaichess-site-theme';

type StoredSiteTheme = {
  id?: unknown;
  customColor?: unknown;
  backdropEffect?: unknown;
  backdropImage?: unknown;
  backdropImageOpacity?: unknown;
};

const BoardAppearanceContext = createContext<BoardAppearanceContextValue | null>(null);
const FALLBACK_APPEARANCE: BoardAppearanceContextValue = {
  boardThemeId: DEFAULT_BOARD_THEME_ID,
  setBoardThemeId: () => {},
  boardTheme: getBoardThemeById(DEFAULT_BOARD_THEME_ID),
  boardThemes: BOARD_THEMES,
  customBoardColors: DEFAULT_CUSTOM_BOARD_COLORS,
  setCustomBoardColors: () => {},
  pieceThemeId: DEFAULT_PIECE_THEME_ID,
  setPieceThemeId: () => {},
  pieceTheme: getPieceThemeById(DEFAULT_PIECE_THEME_ID),
  pieceThemes: PIECE_THEMES,
  customPieceColors: DEFAULT_CUSTOM_PIECE_COLORS,
  setCustomPieceColors: () => {},
  showCoordinates: true,
  setShowCoordinates: () => {},
  pieceScale: 100,
  setPieceScale: () => {},
  pieceAnimation: true,
  setPieceAnimation: () => {},
  soundEnabled: true,
  setSoundEnabled: () => {},
  soundVolume: 1,
  setSoundVolume: () => {},
  resetAppearance: () => {},
  corePieceShapeLabel: CORE_PIECE_SHAPE_LABEL,
  siteThemeId: DEFAULT_SITE_THEME_ID,
  setSiteThemeId: () => {},
  siteThemes: SITE_THEMES,
  customSiteColor: DEFAULT_CUSTOM_SURFACE_COLOR,
  setCustomSiteColor: () => {},
  backdropEffect: DEFAULT_BACKDROP_EFFECT,
  setBackdropEffect: () => {},
  backdropImage: null,
  setBackdropImage: () => {},
  backdropImageOpacity: DEFAULT_BACKDROP_IMAGE_OPACITY,
  setBackdropImageOpacity: () => {},
};

function readStorage(key: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return readLocalStorage(key);
  } catch {
    return null;
  }
}

function readStoredJson<T>(key: string): Partial<T> | null {
  const raw = readStorage(key);
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Partial<T>) : null;
  } catch {
    return null;
  }
}

function clampScale(value: number): number {
  if (!Number.isFinite(value)) return 100;
  return Math.min(MAX_PIECE_SCALE, Math.max(MIN_PIECE_SCALE, Math.round(value)));
}

function normalizeLegacyPieceTheme(saved: string | null): PieceThemeId {
  switch (saved) {
    case 'classic':
    case 'traditional':
    case 'classic-ivory-ink':
      return 'classic-ivory-ink';
    case 'obsidian':
    case 'obsidian-pearl':
      return 'obsidian-pearl';
    case 'western':
    case 'ivory':
    case 'gold-ebony':
      return 'gold-ebony';
    case 'glyph':
    case 'jade-bone':
      return 'jade-bone';
    case 'crimson-sand':
      return 'crimson-sand';
    default:
      return DEFAULT_PIECE_THEME_ID;
  }
}

function isKnownPieceTheme(id: string): boolean {
  return id === 'custom' || PIECE_THEMES.some((theme) => theme.id === id);
}

function getInitialPieceTheme(): PieceThemeId {
  const saved = readStorage(PIECE_STORAGE_KEY);
  if (saved && isKnownPieceTheme(saved)) return saved as PieceThemeId;

  return normalizeLegacyPieceTheme(readStorage(LEGACY_PIECE_STORAGE_KEY));
}

function normalizeLegacyBoardTheme(saved: string | null): BoardThemeId {
  switch (saved) {
    case 'rosewood':
      return 'dark-wood';
    case 'jade-grove':
      return 'jade';
    case 'riverstone':
    case 'midnight-blue':
    case 'monsoon':
      return 'slate';
    case 'silk-orchid':
      return 'ivory';
    case 'sandstone':
      return 'classic-wood';
    case 'custom':
      return 'custom';
    default: {
      const match = BOARD_THEMES.find((theme) => theme.id === saved);
      return match ? match.id : DEFAULT_BOARD_THEME_ID;
    }
  }
}

function getInitialBoardTheme(): BoardThemeId {
  return normalizeLegacyBoardTheme(readStorage(BOARD_STORAGE_KEY));
}

function getInitialCustomBoardColors(): CustomBoardColors {
  const saved = readStoredJson<CustomBoardColors>(CUSTOM_BOARD_STORAGE_KEY);
  return {
    baseColor: sanitizeHexColor(saved?.baseColor, DEFAULT_CUSTOM_BOARD_COLORS.baseColor),
    gridColor: sanitizeHexColor(saved?.gridColor, DEFAULT_CUSTOM_BOARD_COLORS.gridColor),
    accent: sanitizeHexColor(saved?.accent, DEFAULT_CUSTOM_BOARD_COLORS.accent),
  };
}

function getInitialCustomPieceColors(): CustomPieceColors {
  const saved = readStoredJson<CustomPieceColors>(CUSTOM_PIECE_STORAGE_KEY);
  return {
    light: sanitizeHexColor(saved?.light, DEFAULT_CUSTOM_PIECE_COLORS.light),
    dark: sanitizeHexColor(saved?.dark, DEFAULT_CUSTOM_PIECE_COLORS.dark),
  };
}

function getInitialShowCoordinates(): boolean {
  return readStorage(COORDINATES_STORAGE_KEY) !== 'false';
}

function getInitialPieceScale(): number {
  const saved = readStorage(PIECE_SCALE_STORAGE_KEY);
  if (!saved) return 100;
  return clampScale(Number(saved));
}

function getInitialPieceAnimation(): boolean {
  return readStorage(PIECE_ANIMATION_STORAGE_KEY) !== 'false';
}

function getInitialSoundEnabled(): boolean {
  return readStorage(SOUND_ENABLED_STORAGE_KEY) !== 'false';
}

function clampVolume(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.min(1, Math.max(0, value));
}

function getInitialSoundVolume(): number {
  const saved = readStorage(SOUND_VOLUME_STORAGE_KEY);
  if (!saved) return 1;
  return clampVolume(Number(saved));
}

type SiteSettings = {
  id: SiteThemeId;
  customColor: string;
  backdropEffect: BackdropEffectId;
  backdropImage: string | null;
  backdropImageOpacity: number;
};

function getInitialSiteSettings(): SiteSettings {
  const fallback: SiteSettings = {
    id: DEFAULT_SITE_THEME_ID,
    customColor: DEFAULT_CUSTOM_SURFACE_COLOR,
    backdropEffect: DEFAULT_BACKDROP_EFFECT,
    backdropImage: null,
    backdropImageOpacity: DEFAULT_BACKDROP_IMAGE_OPACITY,
  };
  const raw = readStorage(SITE_THEME_STORAGE_KEY);
  if (!raw) return fallback;

  try {
    const parsed = JSON.parse(raw) as StoredSiteTheme | string;
    if (typeof parsed === 'string') {
      return { ...fallback, id: normalizeSiteThemeId(parsed) };
    }
    return {
      id: normalizeSiteThemeId(parsed?.id),
      customColor: typeof parsed?.customColor === 'string' && parsed.customColor.trim()
        ? parsed.customColor
        : DEFAULT_CUSTOM_SURFACE_COLOR,
      backdropEffect: normalizeBackdropEffect(parsed?.backdropEffect),
      backdropImage: typeof parsed?.backdropImage === 'string' && parsed.backdropImage.trim()
        ? parsed.backdropImage
        : null,
      backdropImageOpacity: normalizeBackdropImageOpacity(parsed?.backdropImageOpacity),
    };
  } catch {
    return { ...fallback, id: normalizeSiteThemeId(raw) };
  }
}

export function AppearanceProvider({ children }: { children: React.ReactNode }) {
  const [pieceThemeId, setPieceThemeId] = useState<PieceThemeId>(getInitialPieceTheme);
  const [boardThemeId, setBoardThemeId] = useState<BoardThemeId>(getInitialBoardTheme);
  const [customBoardColors, setCustomBoardColorsState] = useState<CustomBoardColors>(getInitialCustomBoardColors);
  const [customPieceColors, setCustomPieceColorsState] = useState<CustomPieceColors>(getInitialCustomPieceColors);
  const [showCoordinates, setShowCoordinates] = useState<boolean>(getInitialShowCoordinates);
  const [pieceScale, setPieceScaleState] = useState<number>(getInitialPieceScale);
  const [pieceAnimation, setPieceAnimation] = useState<boolean>(getInitialPieceAnimation);
  const [soundEnabled, setSoundEnabledState] = useState<boolean>(getInitialSoundEnabled);
  const [soundVolume, setSoundVolumeState] = useState<number>(getInitialSoundVolume);
  const [siteThemeId, setSiteThemeIdState] = useState<SiteThemeId>(() => getInitialSiteSettings().id);
  const [customSiteColor, setCustomSiteColorState] = useState<string>(() => getInitialSiteSettings().customColor);
  const [backdropEffect, setBackdropEffectState] = useState<BackdropEffectId>(() => getInitialSiteSettings().backdropEffect);
  const [backdropImage, setBackdropImageState] = useState<string | null>(() => getInitialSiteSettings().backdropImage);
  const [backdropImageOpacity, setBackdropImageOpacityState] = useState<number>(() => getInitialSiteSettings().backdropImageOpacity);

  useEffect(() => {
    writeLocalStorage(PIECE_STORAGE_KEY, pieceThemeId);
    removeLocalStorage(LEGACY_PIECE_STORAGE_KEY);
  }, [pieceThemeId]);

  useEffect(() => {
    writeLocalStorage(BOARD_STORAGE_KEY, boardThemeId);
  }, [boardThemeId]);

  useEffect(() => {
    writeLocalStorage(CUSTOM_BOARD_STORAGE_KEY, JSON.stringify(customBoardColors));
  }, [customBoardColors]);

  useEffect(() => {
    writeLocalStorage(CUSTOM_PIECE_STORAGE_KEY, JSON.stringify(customPieceColors));
  }, [customPieceColors]);

  useEffect(() => {
    writeLocalStorage(COORDINATES_STORAGE_KEY, String(showCoordinates));
  }, [showCoordinates]);

  useEffect(() => {
    writeLocalStorage(PIECE_SCALE_STORAGE_KEY, String(pieceScale));
  }, [pieceScale]);

  useEffect(() => {
    writeLocalStorage(PIECE_ANIMATION_STORAGE_KEY, String(pieceAnimation));
  }, [pieceAnimation]);

  useEffect(() => {
    writeLocalStorage(SOUND_ENABLED_STORAGE_KEY, String(soundEnabled));
  }, [soundEnabled]);

  useEffect(() => {
    writeLocalStorage(SOUND_VOLUME_STORAGE_KEY, String(soundVolume));
  }, [soundVolume]);

  useEffect(() => {
    try {
      writeLocalStorage(
        SITE_THEME_STORAGE_KEY,
        JSON.stringify({ id: siteThemeId, customColor: customSiteColor, backdropEffect, backdropImage, backdropImageOpacity }),
      );
    } catch {
      // A large background image can exceed the storage quota; the theme still
      // applies for this session, only the persisted copy is skipped.
    }
  }, [siteThemeId, customSiteColor, backdropEffect, backdropImage, backdropImageOpacity]);

  useEffect(() => {
    applySiteTheme({ id: siteThemeId, customColor: customSiteColor });
  }, [siteThemeId, customSiteColor]);

  const setCustomBoardColors = (colors: Partial<CustomBoardColors>) => {
    setCustomBoardColorsState((current) => ({
      baseColor: colors.baseColor !== undefined
        ? sanitizeHexColor(colors.baseColor, current.baseColor)
        : current.baseColor,
      gridColor: colors.gridColor !== undefined
        ? sanitizeHexColor(colors.gridColor, current.gridColor)
        : current.gridColor,
      accent: colors.accent !== undefined
        ? sanitizeHexColor(colors.accent, current.accent)
        : current.accent,
    }));
  };

  const setCustomPieceColors = (colors: Partial<CustomPieceColors>) => {
    setCustomPieceColorsState((current) => ({
      light: colors.light !== undefined
        ? sanitizeHexColor(colors.light, current.light)
        : current.light,
      dark: colors.dark !== undefined
        ? sanitizeHexColor(colors.dark, current.dark)
        : current.dark,
    }));
  };

  const setPieceScale = (scale: number) => setPieceScaleState(clampScale(scale));
  const setSoundEnabled = (enabled: boolean) => setSoundEnabledState(enabled);
  const setSoundVolume = (volume: number) => setSoundVolumeState(clampVolume(volume));

  const setSiteThemeId = useCallback((themeId: SiteThemeId) => {
    const nextId = normalizeSiteThemeId(themeId);
    setSiteThemeIdState(nextId);
    setBoardThemeId(recommendBoardThemeId({ id: nextId, customColor: customSiteColor }));
  }, [customSiteColor]);

  const setBackdropEffect = useCallback((effect: BackdropEffectId) => {
    setBackdropEffectState(normalizeBackdropEffect(effect));
  }, []);

  const setBackdropImage = useCallback((image: string | null) => {
    setBackdropImageState(image && image.trim() ? image : null);
  }, []);

  const setBackdropImageOpacity = useCallback((opacity: number) => {
    setBackdropImageOpacityState(normalizeBackdropImageOpacity(opacity));
  }, []);

  const setCustomSiteColor = useCallback((color: string) => {
    setCustomSiteColorState(color);
    setSiteThemeIdState('custom');
    setBoardThemeId(recommendBoardThemeId({ id: 'custom', customColor: color }));
  }, []);

  const resetAppearance = () => {
    setBoardThemeId(DEFAULT_BOARD_THEME_ID);
    setPieceThemeId(DEFAULT_PIECE_THEME_ID);
    setCustomBoardColorsState(DEFAULT_CUSTOM_BOARD_COLORS);
    setCustomPieceColorsState(DEFAULT_CUSTOM_PIECE_COLORS);
    setShowCoordinates(true);
    setPieceScaleState(100);
    setPieceAnimation(true);
    setSoundEnabledState(true);
    setSoundVolumeState(1);
  };

  const value = useMemo<BoardAppearanceContextValue>(() => {
    let boardTheme = getBoardThemeById(boardThemeId);
    if (boardThemeId === 'custom') {
      try {
        boardTheme = buildCustomBoardTheme(customBoardColors);
      } catch {
        boardTheme = getBoardThemeById(DEFAULT_BOARD_THEME_ID);
      }
    }

    const pieceTheme = pieceThemeId === 'custom'
      ? buildCustomPieceTheme(customPieceColors)
      : getPieceThemeById(pieceThemeId);

    return {
      boardThemeId,
      setBoardThemeId,
      boardTheme,
      boardThemes: BOARD_THEMES,
      customBoardColors,
      setCustomBoardColors,
      pieceThemeId,
      setPieceThemeId,
      pieceTheme,
      pieceThemes: PIECE_THEMES,
      customPieceColors,
      setCustomPieceColors,
      showCoordinates,
      setShowCoordinates,
      pieceScale,
      setPieceScale,
      pieceAnimation,
      setPieceAnimation,
      soundEnabled,
      setSoundEnabled,
      soundVolume,
      setSoundVolume,
      resetAppearance,
      corePieceShapeLabel: CORE_PIECE_SHAPE_LABEL,
      siteThemeId,
      setSiteThemeId,
      siteThemes: SITE_THEMES,
      customSiteColor,
      setCustomSiteColor,
      backdropEffect,
      setBackdropEffect,
      backdropImage,
      setBackdropImage,
      backdropImageOpacity,
      setBackdropImageOpacity,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    boardThemeId,
    customBoardColors,
    pieceThemeId,
    customPieceColors,
    showCoordinates,
    pieceScale,
    pieceAnimation,
    soundEnabled,
    soundVolume,
    siteThemeId,
    customSiteColor,
    backdropEffect,
    backdropImage,
    backdropImageOpacity,
  ]);

  return (
    <BoardAppearanceContext.Provider value={value}>
      {children}
    </BoardAppearanceContext.Provider>
  );
}

export const PieceStyleProvider = AppearanceProvider;

export function useBoardAppearance() {
  const context = useContext(BoardAppearanceContext);
  if (!context) {
    return FALLBACK_APPEARANCE;
  }
  return context;
}

// Backward-compatible alias for older imports and test mocks.
export const usePieceStyle = useBoardAppearance;
