import { useEffect, useMemo, useState } from 'react';
import Header from './Header';
import { useBoardAppearance } from '../lib/pieceStyle';
import { useTranslation } from '../lib/i18n';
import { BOARD_THEME_CATEGORIES, type CustomBoardColors } from '../themes/boards';
import type { CustomPieceColors, PieceThemeId } from '../themes/pieces';
import AppearanceBoardGallery, { type BoardFilter } from './appearance/AppearanceBoardGallery';
import AppearancePieceGallery, { type PieceFilter } from './appearance/AppearancePieceGallery';
import AppearanceCustomizePanel from './appearance/AppearanceCustomizePanel';
import AppearanceBackgroundPanel from './appearance/AppearanceBackgroundPanel';
import AppearancePreviewSidebar from './appearance/AppearancePreviewSidebar';

type SettingsTab = 'boards' | 'pieces' | 'customize' | 'background';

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
    pieceAnimation,
    setPieceAnimation,
    soundEnabled,
    setSoundEnabled,
    soundVolume,
    setSoundVolume,
    resetAppearance,
    corePieceShapeLabel,
  } = useBoardAppearance();
  const [activeTab, setActiveTab] = useState<SettingsTab>('boards');
  const [boardFilter, setBoardFilter] = useState<BoardFilter>('all');
  const [pieceFilter, setPieceFilter] = useState<PieceFilter>('all');
  const [hoveredBoardThemeId, setHoveredBoardThemeId] = useState<string | null>(null);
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

  const tabs: Array<{ id: SettingsTab; label: string }> = [
    { id: 'boards', label: t('appearance.boards_tab') },
    { id: 'pieces', label: t('appearance.pieces_tab') },
    { id: 'customize', label: t('appearance.customize_tab') },
    { id: 'background', label: t('appearance.background_tab') },
  ];

  return (
    <div className="min-h-screen bg-surface flex flex-col">
      <Header subtitle={t('appearance.title')} />

      <main id="main-content" className="flex-1 px-4 py-6 sm:px-6 sm:py-8">
        <div className="mx-auto grid w-full max-w-7xl gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
          <section className="ui-card rounded-panel p-5 shadow-panel sm:p-6">
            <div className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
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
                    setBoardFilter('all');
                    setPieceFilter('all');
                  }}
                  className="rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-text-dim transition-colors hover:border-primary/40 hover:text-text-bright"
                >
                  {t('appearance.reset_defaults')}
                </button>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-2 border-b border-border pb-4" role="tablist" aria-label={t('appearance.title')}>
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${activeTab === tab.id ? 'bg-primary text-white shadow-sm' : 'border border-border bg-surface text-text-dim hover:text-text-bright'}`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {activeTab === 'boards' && (
              <AppearanceBoardGallery
                themes={filteredBoardThemes}
                categories={availableCategories}
                filter={boardFilter}
                activeThemeId={boardThemeId}
                pieceThemeId={previewPieceThemeId}
                pieceScale={pieceScale}
                onFilterChange={setBoardFilter}
                onSelect={setBoardThemeId}
                onHover={setHoveredBoardThemeId}
              />
            )}

            {activeTab === 'pieces' && (
              <AppearancePieceGallery
                themes={filteredPieceThemes}
                boardTheme={previewBoardTheme}
                activeThemeId={pieceThemeId}
                filter={pieceFilter}
                corePieceShapeLabel={corePieceShapeLabel}
                onFilterChange={setPieceFilter}
                onSelect={setPieceThemeId}
                onHover={setHoveredPieceThemeId}
              />
            )}

            {activeTab === 'customize' && (
              <AppearanceCustomizePanel
                boardThemeId={boardThemeId}
                boardTheme={boardTheme}
                pieceThemeId={pieceThemeId}
                customBoardColors={customBoardColors}
                customPieceColors={customPieceColors}
                showCoordinates={showCoordinates}
                pieceScale={pieceScale}
                pieceAnimation={pieceAnimation}
                soundEnabled={soundEnabled}
                soundVolume={soundVolume}
                onBoardColorChange={applyBoardColor}
                onPieceColorChange={applyPieceColor}
                onShowCoordinatesChange={setShowCoordinates}
                onPieceScaleChange={setPieceScale}
                onPieceAnimationChange={setPieceAnimation}
                onSoundEnabledChange={setSoundEnabled}
                onSoundVolumeChange={setSoundVolume}
              />
            )}

            {activeTab === 'background' && <AppearanceBackgroundPanel />}
          </section>

          <AppearancePreviewSidebar
            boardTheme={previewBoardTheme}
            pieceTheme={previewPieceTheme}
            pieceThemeId={previewPieceThemeId}
            showCoordinates={showCoordinates}
            pieceScale={pieceScale}
            corePieceShapeLabel={corePieceShapeLabel}
          />
        </div>
      </main>
    </div>
  );
}
