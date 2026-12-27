import { useTranslation } from '../../lib/i18n';
import type { BoardThemeCategory, BoardThemeConfig } from '../../themes/boards';
import type { PieceThemeId } from '../../themes/pieces';
import AppearancePreviewBoard from './AppearancePreviewBoard';

export type BoardFilter = 'all' | BoardThemeCategory;

interface AppearanceBoardGalleryProps {
  themes: readonly BoardThemeConfig[];
  categories: BoardThemeCategory[];
  filter: BoardFilter;
  activeThemeId: string;
  pieceThemeId: PieceThemeId;
  pieceScale: number;
  onFilterChange: (filter: BoardFilter) => void;
  onSelect: (themeId: BoardThemeConfig['id']) => void;
  onHover: (themeId: BoardThemeConfig['id'] | null) => void;
}

export default function AppearanceBoardGallery({
  themes,
  categories,
  filter,
  activeThemeId,
  pieceThemeId,
  pieceScale,
  onFilterChange,
  onSelect,
  onHover,
}: AppearanceBoardGalleryProps) {
  const { t } = useTranslation();

  return (
    <div className="mt-5 space-y-4" onMouseLeave={() => onHover(null)}>
      <div className="flex flex-wrap gap-2" role="group" aria-label={t('appearance.boards_tab')}>
        <button
          type="button"
          aria-pressed={filter === 'all'}
          onClick={() => onFilterChange('all')}
          className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${filter === 'all' ? 'bg-primary/15 text-primary-light ring-1 ring-primary/40' : 'border border-surface-hover bg-surface text-text-dim hover:text-text-bright'}`}
        >
          {t('appearance.filter_all')}
        </button>
        {categories.map((category) => (
          <button
            key={category}
            type="button"
            aria-pressed={filter === category}
            onClick={() => onFilterChange(category)}
            className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${filter === category ? 'bg-primary/15 text-primary-light ring-1 ring-primary/40' : 'border border-surface-hover bg-surface text-text-dim hover:text-text-bright'}`}
          >
            {t(`appearance.category_${category}`)}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {themes.map((theme) => {
          const isActive = theme.id === activeThemeId;

          return (
            <button
              type="button"
              key={theme.id}
              aria-pressed={isActive}
              onClick={() => onSelect(theme.id)}
              onMouseEnter={() => onHover(theme.id)}
              className={`group rounded-2xl border p-3 text-left transition-[border-color,box-shadow,background-color] duration-200 ${isActive ? 'border-primary/45 bg-primary/10 shadow-[0_14px_28px_rgba(85,148,63,0.18)]' : 'border-surface-hover bg-surface hover:border-primary/30 hover:bg-surface-hover'}`}
            >
              <div className="mb-3">
                <AppearancePreviewBoard
                  boardTheme={theme}
                  pieceThemeId={pieceThemeId}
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
  );
}
