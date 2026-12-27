import { createContext, useContext, useEffect, useMemo, useState } from 'react';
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
  resetAppearance: () => void;
  corePieceShapeLabel: string;
};

const PIECE_STORAGE_KEY = 'thaichess-piece-theme';
const LEGACY_PIECE_STORAGE_KEY = 'thaichess-piece-style';
const BOARD_STORAGE_KEY = 'thaichess-board-theme';
const CUSTOM_BOARD_STORAGE_KEY = 'thaichess-board-custom';
const CUSTOM_PIECE_STORAGE_KEY = 'thaichess-piece-custom';
const COORDINATES_STORAGE_KEY = 'thaichess-board-coordinates';
const PIECE_SCALE_STORAGE_KEY = 'thaichess-piece-scale';

export const MIN_PIECE_SCALE = 80;
export const MAX_PIECE_SCALE = 120;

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
  resetAppearance: () => {},
  corePieceShapeLabel: CORE_PIECE_SHAPE_LABEL,
};

function readStorage(key: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(key);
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

export function AppearanceProvider({ children }: { children: React.ReactNode }) {
  const [pieceThemeId, setPieceThemeId] = useState<PieceThemeId>(getInitialPieceTheme);
  const [boardThemeId, setBoardThemeId] = useState<BoardThemeId>(getInitialBoardTheme);
  const [customBoardColors, setCustomBoardColorsState] = useState<CustomBoardColors>(getInitialCustomBoardColors);
  const [customPieceColors, setCustomPieceColorsState] = useState<CustomPieceColors>(getInitialCustomPieceColors);
  const [showCoordinates, setShowCoordinates] = useState<boolean>(getInitialShowCoordinates);
  const [pieceScale, setPieceScaleState] = useState<number>(getInitialPieceScale);

  useEffect(() => {
    window.localStorage.setItem(PIECE_STORAGE_KEY, pieceThemeId);
    window.localStorage.removeItem(LEGACY_PIECE_STORAGE_KEY);
  }, [pieceThemeId]);

  useEffect(() => {
    window.localStorage.setItem(BOARD_STORAGE_KEY, boardThemeId);
  }, [boardThemeId]);

  useEffect(() => {
    window.localStorage.setItem(CUSTOM_BOARD_STORAGE_KEY, JSON.stringify(customBoardColors));
  }, [customBoardColors]);

  useEffect(() => {
    window.localStorage.setItem(CUSTOM_PIECE_STORAGE_KEY, JSON.stringify(customPieceColors));
  }, [customPieceColors]);

  useEffect(() => {
    window.localStorage.setItem(COORDINATES_STORAGE_KEY, String(showCoordinates));
  }, [showCoordinates]);

  useEffect(() => {
    window.localStorage.setItem(PIECE_SCALE_STORAGE_KEY, String(pieceScale));
  }, [pieceScale]);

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

  const resetAppearance = () => {
    setBoardThemeId(DEFAULT_BOARD_THEME_ID);
    setPieceThemeId(DEFAULT_PIECE_THEME_ID);
    setCustomBoardColorsState(DEFAULT_CUSTOM_BOARD_COLORS);
    setCustomPieceColorsState(DEFAULT_CUSTOM_PIECE_COLORS);
    setShowCoordinates(true);
    setPieceScaleState(100);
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
      resetAppearance,
      corePieceShapeLabel: CORE_PIECE_SHAPE_LABEL,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [boardThemeId, customBoardColors, pieceThemeId, customPieceColors, showCoordinates, pieceScale]);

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
