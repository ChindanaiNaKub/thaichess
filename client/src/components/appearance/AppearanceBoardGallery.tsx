import { useTranslation } from '../../lib/i18n';
import type { BoardThemeCategory, BoardThemeConfig } from '../../themes/boards';
import type { PieceThemeId } from '../../themes/pieces';
import AppearancePreviewBoard from './AppearancePreviewBoard';
import AppearanceThemeCard from './AppearanceThemeCard';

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
        {themes.map((theme) => (
          <AppearanceThemeCard
            key={theme.id}
            isActive={theme.id === activeThemeId}
            label={theme.label}
            description={theme.description}
            activeLabel={t('appearance.active_badge')}
            onSelect={() => onSelect(theme.id)}
            onHover={() => onHover(theme.id)}
            footer={(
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
            )}
          >
            <AppearancePreviewBoard
              boardTheme={theme}
              pieceThemeId={pieceThemeId}
              size="card"
              showCoordinates={false}
              pieceScale={pieceScale}
            />
          </AppearanceThemeCard>
        ))}
      </div>
    </div>
  );
}
