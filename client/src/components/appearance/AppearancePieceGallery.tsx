import { useTranslation } from '../../lib/i18n';
import type { BoardThemeConfig } from '../../themes/boards';
import type { PieceThemeConfig, PieceThemeId } from '../../themes/pieces';
import AppearancePieceLineup from './AppearancePieceLineup';
import AppearanceThemeCard from './AppearanceThemeCard';
import { localizePieceThemeDescription, localizePieceThemeLabel } from '../../lib/themeLabels';

export type PieceFilter = 'all' | 'vector' | 'sprite';

interface AppearancePieceGalleryProps {
  themes: readonly PieceThemeConfig[];
  boardTheme: BoardThemeConfig;
  activeThemeId: PieceThemeId;
  filter: PieceFilter;
  corePieceShapeLabel: string;
  onFilterChange: (filter: PieceFilter) => void;
  onSelect: (themeId: PieceThemeId) => void;
  onHover: (themeId: PieceThemeId | null) => void;
}

export default function AppearancePieceGallery({
  themes,
  boardTheme,
  activeThemeId,
  filter,
  corePieceShapeLabel,
  onFilterChange,
  onSelect,
  onHover,
}: AppearancePieceGalleryProps) {
  const { t } = useTranslation();

  const options: Array<{ id: PieceFilter; label: string }> = [
    { id: 'all', label: t('appearance.pieces_filter_all') },
    { id: 'vector', label: t('appearance.pieces_filter_vector') },
    { id: 'sprite', label: t('appearance.pieces_filter_sprite') },
  ];

  return (
    <div className="mt-5 space-y-4" onMouseLeave={() => onHover(null)}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label={t('appearance.pieces_tab')}>
          {options.map((option) => (
            <button
              key={option.id}
              type="button"
              aria-pressed={filter === option.id}
              onClick={() => onFilterChange(option.id)}
              className={`inline-flex min-h-11 items-center rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${filter === option.id ? 'bg-primary/15 text-primary-light ring-1 ring-primary/40' : 'border border-border bg-surface text-text-dim hover:text-text-bright'}`}
            >
              {option.label}
            </button>
          ))}
        </div>
        <p className="text-micro text-text-dim">
          {corePieceShapeLabel} · {t('appearance.preview_hint')}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {themes.map((theme) => (
          <AppearanceThemeCard
            key={theme.id}
            isActive={theme.id === activeThemeId}
            label={localizePieceThemeLabel(theme, t)}
            description={localizePieceThemeDescription(theme, t)}
            activeLabel={t('appearance.active_badge')}
            onSelect={() => onSelect(theme.id)}
            onHover={() => onHover(theme.id)}
          >
            <AppearancePieceLineup boardTheme={boardTheme} pieceThemeId={theme.id} />
          </AppearanceThemeCard>
        ))}
      </div>
    </div>
  );
}
