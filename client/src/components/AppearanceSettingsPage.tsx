import { useEffect, useMemo, useState } from 'react';
import type { PieceColor, PieceType } from '@shared/types';
import Header from './Header';
import PieceSVG from './PieceSVG';
import { MAX_PIECE_SCALE, MIN_PIECE_SCALE, useBoardAppearance } from '../lib/pieceStyle';
import { useTranslation } from '../lib/i18n';
import {
  BOARD_THEME_CATEGORIES,
  type BoardThemeCategory,
  type BoardThemeConfig,
} from '../themes/boards';
import type { CustomBoardColors } from '../themes/boards';
import type { CustomPieceColors, PieceThemeId } from '../themes/pieces';

type SettingsTab = 'boards' | 'pieces' | 'customize';
type PieceFilter = 'all' | 'vector' | 'sprite';

type PreviewPiece = { type: PieceType; color: PieceColor } | null;

const EMPTY: PreviewPiece = null;

const PIECE_LINEUP: PieceType[] = ['K', 'M', 'S', 'R', 'N', 'P', 'PM'];

function createPreviewPosition(): PreviewPiece[][] {
  const row = (entries: Array<PreviewPiece>): PreviewPiece[] => {
    const filled = [...entries, ...Array.from({ length: 8 - entries.length }, () => EMPTY)];
    return filled;
  };
  const backRank = (order: PieceType[], color: PieceColor): PreviewPiece[] =>
    order.map((type) => ({ type, color }));
  const pawns = (color: PieceColor): PreviewPiece[] =>
    Array.from({ length: 8 }, () => ({ type: 'P' as PieceType, color }));

  return [
    row(backRank(['R', 'N', 'S', 'M', 'K', 'S', 'N', 'R'], 'black')),
    row([]),
    row(pawns('black')),
    row([EMPTY, EMPTY, EMPTY, EMPTY, { type: 'PM', color: 'white' }]),
    row([]),
    row([{ type: 'P', color: 'white' }, { type: 'P', color: 'white' }, { type: 'P', color: 'white' }, { type: 'P', color: 'white' }, EMPTY, { type: 'P', color: 'white' }, { type: 'P', color: 'white' }, { type: 'P', color: 'white' }]),
    row([]),
    row(backRank(['R', 'N', 'S', 'K', 'M', 'S', 'N', 'R'], 'white')),
  ];
}

const PREVIEW_POSITION = createPreviewPosition();
const PREVIEW_SELECTED = { row: 7, col: 4 };
const PREVIEW_LAST_MOVE = [
  { row: 4, col: 4 },
  { row: 3, col: 4 },
];
const PREVIEW_LEGAL_DOTS = [
  { row: 6, col: 3 },
  { row: 6, col: 4 },
  { row: 6, col: 5 },
];
const CARD_PIECES: Record<string, PreviewPiece> = {
  '0-1': { type: 'S', color: 'black' },
  '0-2': { type: 'K', color: 'black' },
  '1-2': { type: 'P', color: 'black' },
  '2-1': { type: 'P', color: 'white' },
  '3-1': { type: 'K', color: 'white' },
  '3-2': { type: 'S', color: 'white' },
};

function isSameSquare(a: { row: number; col: number }, b: { row: number; col: number }) {
  return a.row === b.row && a.col === b.col;
}

function PreviewBoard({
  boardTheme,
  pieceThemeId,
  size = 'hero',
  showCoordinates = true,
  pieceScale = 100,
}: {
  boardTheme: BoardThemeConfig;
  pieceThemeId: PieceThemeId;
  size?: 'card' | 'hero';
  showCoordinates?: boolean;
  pieceScale?: number;
}) {
  const isHero = size === 'hero';
  const gridSize = isHero ? 8 : 4;
  const pieceInset = isHero
    ? `${(4.5 + (100 - pieceScale) * 0.32).toFixed(2)}%`
    : `${(7 + (100 - pieceScale) * 0.24).toFixed(2)}%`;
  const coordinateClass = size === 'hero'
    ? 'board-coordinate top-0 left-1 text-[0.6rem] sm:text-[0.68rem]'
    : 'board-coordinate top-0 left-0.5 text-[0.5rem]';
  const fileCoordinateClass = size === 'hero'
    ? 'board-coordinate bottom-0 right-1 text-[0.6rem] sm:text-[0.68rem]'
    : 'board-coordinate bottom-0 right-0.5 text-[0.5rem]';

  return (
    <div
      className={`w-full border border-surface-hover/70 bg-surface/20 shadow-[0_18px_36px_rgba(0,0,0,0.22)] ${size === 'hero' ? 'rounded-[1.5rem] p-2.5' : 'rounded-2xl p-1.5'}`}
      style={{ background: boardTheme.frameBackground }}
    >
      <div
        className={`grid overflow-hidden ${isHero ? 'rounded-[1.05rem]' : 'rounded-[0.85rem]'}`}
        style={{
          background: boardTheme.surfaceBackground,
          gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))`,
        }}
      >
        {Array.from({ length: gridSize * gridSize }, (_, index) => {
          const row = Math.floor(index / gridSize);
          const col = index % gridSize;
          const square = { row, col };
          const piece = isHero
            ? PREVIEW_POSITION[row][col]
            : CARD_PIECES[`${row}-${col}`] ?? EMPTY;
          const isSelected = isHero && isSameSquare(PREVIEW_SELECTED, square);
          const isLastMove = isHero
            && PREVIEW_LAST_MOVE.some((entry) => isSameSquare(entry, square));
          const hasLegalDot = isHero
            && PREVIEW_LEGAL_DOTS.some((entry) => isSameSquare(entry, square));

          let background = 'transparent';
          let boxShadow = `inset 0 0 0 1px ${boardTheme.gridColor}`;

          if (isSelected) {
            background = boardTheme.selectedBackground;
            boxShadow = `inset 0 0 0 1px ${boardTheme.gridColor}, inset 0 0 0 2px ${boardTheme.selectedRing}`;
          } else if (isLastMove) {
            background = boardTheme.lastMoveBackground;
          }

          return (
            <div
              key={index}
              className="relative aspect-square transition-[background-color,box-shadow] duration-200"
              style={{ background, boxShadow }}
            >
              {showCoordinates && col === 0 && (
                <span
                  className={coordinateClass}
                  aria-hidden="true"
                  style={{ color: boardTheme.coordinateColor }}
                >
                  {8 - row}
                </span>
              )}
              {showCoordinates && row === 7 && (
                <span
                  className={fileCoordinateClass}
                  aria-hidden="true"
                  style={{ color: boardTheme.coordinateColor }}
                >
                  {'abcdefgh'[col]}
                </span>
              )}
              {hasLegalDot && (
                <div
                  className="absolute rounded-full"
                  style={{
                    top: '50%',
                    left: '50%',
                    transform: 'translate(-50%, -50%)',
                    width: '26%',
                    height: '26%',
                    backgroundColor: boardTheme.legalDot,
                  }}
                />
              )}
              {piece && (
                <div
                  className="absolute flex items-center justify-center"
                  style={{ inset: pieceInset }}
                >
                  <PieceSVG
                    type={piece.type}
                    color={piece.color}
                    pieceThemeId={pieceThemeId}
                    className="h-full w-full"
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function PieceLineup({
  boardTheme,
  pieceThemeId,
}: {
  boardTheme: BoardThemeConfig;
  pieceThemeId: PieceThemeId;
}) {
  return (
    <div
      className="grid grid-cols-7 overflow-hidden rounded-xl p-1.5"
      style={{ background: boardTheme.surfaceBackground }}
    >
      {(['black', 'white'] as const).map((color) =>
        PIECE_LINEUP.map((type) => (
          <div
            key={`${color}-${type}`}
            className="relative aspect-square"
            style={{ boxShadow: `inset 0 0 0 1px ${boardTheme.gridColor}` }}
          >
            <div className="absolute inset-[10%]">
              <PieceSVG
                type={type}
                color={color}
                pieceThemeId={pieceThemeId}
                className="h-full w-full"
              />
            </div>
          </div>
        )),
      )}
    </div>
  );
}

function ColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="flex items-center justify-between gap-3 rounded-xl border border-surface-hover bg-surface px-3 py-2.5">
      <span className="text-sm font-medium text-text-bright">{label}</span>
      <span className="flex items-center gap-2">
        <span className="font-mono text-xs uppercase tracking-wide text-text-dim">{value}</span>
        <span className="relative inline-flex h-7 w-7 overflow-hidden rounded-lg border border-surface-hover shadow-inner">
          <input
            type="color"
            value={value}
            onChange={(event) => onChange(event.target.value)}
            aria-label={label}
            className="absolute -inset-2 h-[calc(100%+1rem)] w-[calc(100%+1rem)] cursor-pointer border-0 bg-transparent p-0"
          />
        </span>
      </span>
    </label>
  );
}

export default function AppearanceSettingsPage() {
  const { t } = useTranslation();
  const {
    boardTheme,
    boardThemeId,
    boardThemes,
    pieceTheme,
    pieceThemeId,
    pieceThemes,
    customBoardColors,
    setCustomBoardColors,
    customPieceColors,
    setCustomPieceColors,
    setBoardThemeId,
    setPieceThemeId,
    showCoordinates,
    setShowCoordinates,
    pieceScale,
    setPieceScale,
    resetAppearance,
    corePieceShapeLabel,
  } = useBoardAppearance();
  const [activeTab, setActiveTab] = useState<SettingsTab>('boards');
  const [boardFilter, setBoardFilter] = useState<'all' | BoardThemeCategory>('all');
  const [pieceFilter, setPieceFilter] = useState<PieceFilter>('all');
  const [hoveredBoardThemeId, setHoveredBoardThemeId] = useState<typeof boardThemeId | null>(null);
  const [hoveredPieceThemeId, setHoveredPieceThemeId] = useState<PieceThemeId | null>(null);

  useEffect(() => {
    if (activeTab !== 'customize') return;
    if (boardThemeId !== 'custom') {
      setCustomBoardColors({
        baseColor: boardTheme.baseColor,
        gridColor: boardTheme.gridColor,
        accent: boardTheme.accent,
      });
    }
    if (pieceThemeId !== 'custom' && pieceTheme.colors) {
      setCustomPieceColors({
        light: pieceTheme.colors.white.fillBase,
        dark: pieceTheme.colors.black.fillBase,
      });
    }
    // Seed once when the tab opens; later edits flow through the color inputs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  const availableCategories = useMemo(() => {
    return BOARD_THEME_CATEGORIES.filter((category) =>
      boardThemes.some((theme) => theme.category === category),
    );
  }, [boardThemes]);

  const filteredBoardThemes = useMemo(() => {
    return boardFilter === 'all'
      ? boardThemes
      : boardThemes.filter((theme) => theme.category === boardFilter);
  }, [boardFilter, boardThemes]);

  const filteredPieceThemes = useMemo(() => {
    return pieceFilter === 'all'
      ? pieceThemes
      : pieceThemes.filter((theme) => theme.rendering === pieceFilter);
  }, [pieceFilter, pieceThemes]);

  const previewBoardTheme = useMemo(() => {
    if (activeTab === 'customize') return boardTheme;
    return boardThemes.find((theme) => theme.id === hoveredBoardThemeId) ?? boardTheme;
  }, [activeTab, boardTheme, boardThemes, hoveredBoardThemeId]);

  const previewPieceThemeId = activeTab === 'customize'
    ? pieceThemeId
    : hoveredPieceThemeId ?? pieceThemeId;
  const previewPieceTheme = pieceThemes.find((theme) => theme.id === previewPieceThemeId) ?? pieceTheme;

  const applyBoardColor = (key: keyof CustomBoardColors, value: string) => {
    setCustomBoardColors({ [key]: value });
    setBoardThemeId('custom');
  };

  const applyPieceColor = (key: keyof CustomPieceColors, value: string) => {
    setCustomPieceColors({ [key]: value });
    setPieceThemeId('custom');
  };

  const resetCollectionsView = () => {
    setBoardFilter('all');
    setPieceFilter('all');
  };

  const tabs: Array<{ id: SettingsTab; label: string }> = [
    { id: 'boards', label: t('appearance.boards_tab') },
    { id: 'pieces', label: t('appearance.pieces_tab') },
    { id: 'customize', label: t('appearance.customize_tab') },
  ];

  return (
    <div className="min-h-screen bg-surface flex flex-col">
      <Header subtitle={t('appearance.title')} />

      <main id="main-content" className="flex-1 px-4 py-6 sm:px-6 sm:py-8">
        <div className="mx-auto grid w-full max-w-7xl gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
          <section className="rounded-[1.75rem] border border-surface-hover bg-surface-alt/90 p-5 shadow-[0_26px_70px_rgba(0,0,0,0.18)] sm:p-6">
            <div className="flex flex-col gap-4 border-b border-surface-hover pb-5 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-accent">{t('appearance.title')}</p>
                <h1 className="mt-2 text-3xl font-bold text-text-bright">{t('appearance.board_and_pieces')}</h1>
                <p className="mt-2 max-w-2xl text-sm text-text-dim sm:text-base">{t('appearance.subtitle')}</p>
              </div>
              <div className="flex items-center gap-2 self-start sm:self-end">
                <span className="rounded-full border border-primary/20 bg-primary/8 px-3 py-1.5 text-xs font-semibold text-text-dim">
                  {t('appearance.saved_note')}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    resetAppearance();
                    resetCollectionsView();
                  }}
                  className="rounded-full border border-surface-hover bg-surface px-3 py-1.5 text-xs font-semibold text-text-dim transition-colors hover:border-primary/40 hover:text-text-bright"
                >
                  {t('appearance.reset_defaults')}
                </button>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-2 border-b border-surface-hover pb-4" role="tablist" aria-label={t('appearance.title')}>
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${activeTab === tab.id ? 'bg-primary text-white shadow-sm' : 'border border-surface-hover bg-surface text-text-dim hover:text-text-bright'}`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {activeTab === 'boards' && (
              <div className="mt-5 space-y-4" onMouseLeave={() => setHoveredBoardThemeId(null)}>
                <div className="flex flex-wrap gap-2" role="group" aria-label={t('appearance.boards_tab')}>
                  <button
                    type="button"
                    aria-pressed={boardFilter === 'all'}
                    onClick={() => setBoardFilter('all')}
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${boardFilter === 'all' ? 'bg-primary/15 text-primary-light ring-1 ring-primary/40' : 'border border-surface-hover bg-surface text-text-dim hover:text-text-bright'}`}
                  >
                    {t('appearance.filter_all')}
                  </button>
                  {availableCategories.map((category) => (
                    <button
                      key={category}
                      type="button"
                      aria-pressed={boardFilter === category}
                      onClick={() => setBoardFilter(category)}
                      className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${boardFilter === category ? 'bg-primary/15 text-primary-light ring-1 ring-primary/40' : 'border border-surface-hover bg-surface text-text-dim hover:text-text-bright'}`}
                    >
                      {t(`appearance.category_${category}`)}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {filteredBoardThemes.map((theme) => {
                    const isActive = theme.id === boardThemeId;

                    return (
                      <button
                        type="button"
                        key={theme.id}
                        aria-pressed={isActive}
                        onClick={() => setBoardThemeId(theme.id)}
                        onMouseEnter={() => setHoveredBoardThemeId(theme.id)}
                        className={`group rounded-2xl border p-3 text-left transition-[border-color,box-shadow,background-color] duration-200 ${isActive ? 'border-primary/45 bg-primary/10 shadow-[0_14px_28px_rgba(85,148,63,0.18)]' : 'border-surface-hover bg-surface hover:border-primary/30 hover:bg-surface-hover'}`}
                      >
                        <div className="mb-3">
                          <PreviewBoard
                            boardTheme={theme}
                            pieceThemeId={previewPieceThemeId}
                            size="card"
                            showCoordinates={false}
                            pieceScale={pieceScale}
                          />
                        </div>
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="truncate text-sm font-semibold text-text-bright">{theme.label}</span>
                              {isActive && (
                                <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-primary-light">
                                  {t('appearance.active_badge')}
                                </span>
                              )}
                            </div>
                            <div className="mt-1 text-xs text-text-dim">{theme.description}</div>
                          </div>
                          <span className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[11px] font-bold ${isActive ? 'border-primary bg-primary text-white' : 'border-surface-hover bg-surface text-text-dim group-hover:border-primary/40'}`}>
                            {isActive ? '✓' : ''}
                          </span>
                        </div>
                        <div className="mt-3 flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-[0.16em] text-text-dim">
                          <span className="rounded-full border border-surface-hover bg-surface-alt/80 px-2 py-1">
                            {t(`appearance.category_${theme.category}`)}
                          </span>
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-surface-hover bg-surface-alt/80 px-2 py-1">
                            <span className="h-2.5 w-2.5 rounded-full border border-surface-hover" style={{ background: theme.baseColor }} />
                            <span className="h-2.5 w-2.5 rounded-full border border-surface-hover" style={{ background: theme.gridColor }} />
                            {t('appearance.grid_contrast')} {theme.validation.gridContrast.toFixed(2)}:1
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {activeTab === 'pieces' && (
              <div className="mt-5 space-y-4" onMouseLeave={() => setHoveredPieceThemeId(null)}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-2" role="group" aria-label={t('appearance.pieces_tab')}>
                    {([
                      { id: 'all', label: t('appearance.pieces_filter_all') },
                      { id: 'vector', label: t('appearance.pieces_filter_vector') },
                      { id: 'sprite', label: t('appearance.pieces_filter_sprite') },
                    ] as Array<{ id: PieceFilter; label: string }>).map((option) => (
                      <button
                        key={option.id}
                        type="button"
                        aria-pressed={pieceFilter === option.id}
                        onClick={() => setPieceFilter(option.id)}
                        className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${pieceFilter === option.id ? 'bg-primary/15 text-primary-light ring-1 ring-primary/40' : 'border border-surface-hover bg-surface text-text-dim hover:text-text-bright'}`}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                  <p className="text-[11px] text-text-dim">
                    {corePieceShapeLabel} · {t('appearance.preview_hint')}
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {filteredPieceThemes.map((theme) => {
                    const isActive = theme.id === pieceThemeId;

                    return (
                      <button
                        type="button"
                        key={theme.id}
                        aria-pressed={isActive}
                        onClick={() => setPieceThemeId(theme.id)}
                        onMouseEnter={() => setHoveredPieceThemeId(theme.id)}
                        className={`group rounded-2xl border p-3 text-left transition-[border-color,box-shadow,background-color] duration-200 ${isActive ? 'border-primary/45 bg-primary/10 shadow-[0_14px_28px_rgba(85,148,63,0.18)]' : 'border-surface-hover bg-surface hover:border-primary/30 hover:bg-surface-hover'}`}
                      >
                        <div className="mb-3">
                          <PieceLineup boardTheme={previewBoardTheme} pieceThemeId={theme.id} />
                        </div>
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="truncate text-sm font-semibold text-text-bright">{theme.label}</span>
                              {isActive && (
                                <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-primary-light">
                                  {t('appearance.active_badge')}
                                </span>
                              )}
                            </div>
                            <div className="mt-1 text-xs text-text-dim">{theme.description}</div>
                          </div>
                          <span className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[11px] font-bold ${isActive ? 'border-primary bg-primary text-white' : 'border-surface-hover bg-surface text-text-dim group-hover:border-primary/40'}`}>
                            {isActive ? '✓' : ''}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {activeTab === 'customize' && (
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-surface-hover bg-surface p-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-sm font-semibold uppercase tracking-[0.16em] text-text-dim">
                      {t('appearance.board_colors')}
                    </h2>
                  </div>
                  <p className="mt-1 text-xs text-text-dim">{t('appearance.customize_colors_hint')}</p>
                  <div className="mt-3 space-y-2">
                    <ColorField
                      label={t('appearance.board_surface_color')}
                      value={customBoardColors.baseColor}
                      onChange={(value) => applyBoardColor('baseColor', value)}
                    />
                    <ColorField
                      label={t('appearance.board_grid_color')}
                      value={customBoardColors.gridColor}
                      onChange={(value) => applyBoardColor('gridColor', value)}
                    />
                    <ColorField
                      label={t('appearance.board_accent_color')}
                      value={customBoardColors.accent}
                      onChange={(value) => applyBoardColor('accent', value)}
                    />
                  </div>
                  {boardThemeId === 'custom' && (
                    <div className="mt-3 rounded-xl border border-surface-hover bg-surface-alt/70 px-3 py-2 text-xs text-text-dim">
                      {t('appearance.grid_contrast')}: {' '}
                      <span className="font-semibold text-text-bright">{boardTheme.validation.gridContrast.toFixed(2)}:1</span>
                      {' · '}
                      {t('appearance.piece_contrast')}: {' '}
                      <span className="font-semibold text-text-bright">{boardTheme.validation.weakestPieceContrast.toFixed(2)}:1</span>
                    </div>
                  )}
                </div>

                <div className="rounded-2xl border border-surface-hover bg-surface p-4">
                  <h2 className="text-sm font-semibold uppercase tracking-[0.16em] text-text-dim">
                    {t('appearance.piece_colors')}
                  </h2>
                  <div className="mt-3 space-y-2">
                    <ColorField
                      label={t('appearance.piece_light_color')}
                      value={customPieceColors.light}
                      onChange={(value) => applyPieceColor('light', value)}
                    />
                    <ColorField
                      label={t('appearance.piece_dark_color')}
                      value={customPieceColors.dark}
                      onChange={(value) => applyPieceColor('dark', value)}
                    />
                  </div>
                  <p className="mt-3 text-xs text-text-dim">{t('appearance.piece_colors_sprite_hint')}</p>
                </div>

                <div className="rounded-2xl border border-surface-hover bg-surface p-4 sm:col-span-2">
                  <h2 className="text-sm font-semibold uppercase tracking-[0.16em] text-text-dim">
                    {t('appearance.display_options')}
                  </h2>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <div className="flex items-center justify-between gap-3 rounded-xl border border-surface-hover bg-surface-alt/60 px-3 py-3">
                      <div>
                        <div className="text-sm font-medium text-text-bright">{t('appearance.show_coordinates')}</div>
                        <div className="mt-0.5 text-xs text-text-dim">{t('appearance.show_coordinates_desc')}</div>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={showCoordinates}
                        aria-label={t('appearance.show_coordinates')}
                        onClick={() => setShowCoordinates(!showCoordinates)}
                        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${showCoordinates ? 'bg-primary' : 'bg-surface-hover'}`}
                      >
                        <span
                          className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${showCoordinates ? 'translate-x-6' : 'translate-x-1'}`}
                        />
                      </button>
                    </div>
                    <div className="rounded-xl border border-surface-hover bg-surface-alt/60 px-3 py-3">
                      <div className="flex items-center justify-between gap-3">
                        <div className="text-sm font-medium text-text-bright">{t('appearance.piece_size')}</div>
                        <span className="font-mono text-xs text-text-dim">{pieceScale}%</span>
                      </div>
                      <input
                        type="range"
                        min={MIN_PIECE_SCALE}
                        max={MAX_PIECE_SCALE}
                        step={2}
                        value={pieceScale}
                        onChange={(event) => setPieceScale(Number(event.target.value))}
                        aria-label={t('appearance.piece_size')}
                        className="mt-3 w-full accent-[var(--color-primary,#55943f)]"
                      />
                      <div className="mt-1 text-xs text-text-dim">{t('appearance.piece_size_desc')}</div>
                    </div>
                  </div>
                  <p className="mt-3 text-xs text-text-dim">{t('appearance.reset_hint')}</p>
                </div>
              </div>
            )}
          </section>

          <aside className="h-fit rounded-[1.75rem] border border-surface-hover bg-surface-alt/90 p-5 shadow-[0_26px_70px_rgba(0,0,0,0.18)] sm:p-6 xl:sticky xl:top-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-accent">{t('appearance.live_preview')}</p>
                <h2 className="mt-2 text-2xl font-bold text-text-bright">{t('appearance.preview_title')}</h2>
                <p className="mt-2 text-sm text-text-dim">{t('appearance.preview_subtitle')}</p>
              </div>
            </div>

            <div className="mt-5">
              <PreviewBoard
                boardTheme={previewBoardTheme}
                pieceThemeId={previewPieceThemeId}
                showCoordinates={showCoordinates}
                pieceScale={pieceScale}
              />
            </div>

            <div className="mt-5 grid gap-2.5">
              <div className="rounded-2xl border border-surface-hover bg-surface px-4 py-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-text-dim">{t('appearance.preview_board')}</div>
                  <div className="flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded-full border border-surface-hover" style={{ background: previewBoardTheme.baseColor }} />
                    <span className="h-3 w-3 rounded-full border border-surface-hover" style={{ background: previewBoardTheme.gridColor }} />
                  </div>
                </div>
                <div className="mt-1 text-sm font-semibold text-text-bright">{previewBoardTheme.label}</div>
                <div className="mt-1 text-xs text-text-dim">{previewBoardTheme.description}</div>
              </div>
              <div className="rounded-2xl border border-surface-hover bg-surface px-4 py-3">
                <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-text-dim">{t('appearance.preview_piece_theme')}</div>
                <div className="mt-1 text-sm font-semibold text-text-bright">{previewPieceTheme.label}</div>
                <div className="mt-1 text-xs text-text-dim">{previewPieceTheme.description}</div>
              </div>
              <div className="flex flex-wrap gap-2">
                <span className="rounded-full border border-primary/20 bg-primary/8 px-3 py-1 text-[11px] font-semibold text-text-dim">
                  ✓ {t('appearance.contrast_badge')}
                </span>
                <span className="rounded-full border border-surface-hover bg-surface px-3 py-1 text-[11px] font-semibold text-text-dim">
                  {pieceScale}% {t('appearance.piece_size').toLowerCase()}
                </span>
                <span className="rounded-full border border-surface-hover bg-surface px-3 py-1 text-[11px] font-semibold text-text-dim">
                  {t('appearance.core_shape_label')}: {corePieceShapeLabel}
                </span>
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
