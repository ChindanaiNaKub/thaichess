import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  BOARD_THEMES,
  DEFAULT_BOARD_THEME_ID,
  getBoardThemeById,
  type BoardThemeConfig,
  type BoardThemeId,
} from '../themes/boards';
import {
  CORE_PIECE_SHAPE_LABEL,
  DEFAULT_PIECE_THEME_ID,
  PIECE_THEMES,
  getPieceThemeById,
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
  pieceThemeId: PieceThemeId;
  setPieceThemeId: (themeId: PieceThemeId) => void;
  pieceTheme: PieceThemeConfig;
  pieceThemes: readonly PieceThemeConfig[];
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
  pieceThemeId: DEFAULT_PIECE_THEME_ID,
  setPieceThemeId: () => {},
  pieceTheme: getPieceThemeById(DEFAULT_PIECE_THEME_ID),
  pieceThemes: PIECE_THEMES,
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
  if (typeof window === 'undefined') return fallback;

  const raw = window.localStorage.getItem(SITE_THEME_STORAGE_KEY);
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

function getInitialPieceTheme(): PieceThemeId {
  if (typeof window === 'undefined') return DEFAULT_PIECE_THEME_ID;

  const saved = window.localStorage.getItem(PIECE_STORAGE_KEY);
  if (saved) return getPieceThemeById(saved).id;

  return normalizeLegacyPieceTheme(window.localStorage.getItem(LEGACY_PIECE_STORAGE_KEY));
}

function normalizeLegacyBoardTheme(saved: string | null): BoardThemeId {
  switch (saved) {
    case 'classic-wood':
      return 'classic-wood';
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
    case 'dark-wood':
    case 'jade':
    case 'ivory':
    case 'slate':
      return saved;
    default:
      return DEFAULT_BOARD_THEME_ID;
  }
}

function getInitialBoardTheme(): BoardThemeId {
  if (typeof window === 'undefined') return DEFAULT_BOARD_THEME_ID;
  return getBoardThemeById(normalizeLegacyBoardTheme(window.localStorage.getItem(BOARD_STORAGE_KEY))).id;
}

export function AppearanceProvider({ children }: { children: React.ReactNode }) {
  const [pieceThemeId, setPieceThemeId] = useState<PieceThemeId>(getInitialPieceTheme);
  const [boardThemeId, setBoardThemeId] = useState<BoardThemeId>(getInitialBoardTheme);
  const [siteThemeId, setSiteThemeIdState] = useState<SiteThemeId>(() => getInitialSiteSettings().id);
  const [customSiteColor, setCustomSiteColorState] = useState<string>(() => getInitialSiteSettings().customColor);
  const [backdropEffect, setBackdropEffectState] = useState<BackdropEffectId>(() => getInitialSiteSettings().backdropEffect);
  const [backdropImage, setBackdropImageState] = useState<string | null>(() => getInitialSiteSettings().backdropImage);
  const [backdropImageOpacity, setBackdropImageOpacityState] = useState<number>(() => getInitialSiteSettings().backdropImageOpacity);

  useEffect(() => {
    window.localStorage.setItem(PIECE_STORAGE_KEY, pieceThemeId);
    window.localStorage.removeItem(LEGACY_PIECE_STORAGE_KEY);
  }, [pieceThemeId]);

  useEffect(() => {
    window.localStorage.setItem(BOARD_STORAGE_KEY, boardThemeId);
  }, [boardThemeId]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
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

  const value = useMemo<BoardAppearanceContextValue>(() => {
    const boardTheme = getBoardThemeById(boardThemeId);
    const pieceTheme = getPieceThemeById(pieceThemeId);

    return {
      boardThemeId,
      setBoardThemeId,
      boardTheme,
      boardThemes: BOARD_THEMES,
      pieceThemeId,
      setPieceThemeId,
      pieceTheme,
      pieceThemes: PIECE_THEMES,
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
  }, [
    boardThemeId,
    pieceThemeId,
    siteThemeId,
    customSiteColor,
    backdropEffect,
    backdropImage,
    backdropImageOpacity,
    setSiteThemeId,
    setCustomSiteColor,
    setBackdropEffect,
    setBackdropImage,
    setBackdropImageOpacity,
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
