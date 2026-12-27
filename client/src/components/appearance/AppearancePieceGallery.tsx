import { useTranslation } from '../../lib/i18n';
import type { BoardThemeConfig } from '../../themes/boards';
import type { PieceThemeConfig, PieceThemeId } from '../../themes/pieces';
import AppearancePieceLineup from './AppearancePieceLineup';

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
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${filter === option.id ? 'bg-primary/15 text-primary-light ring-1 ring-primary/40' : 'border border-surface-hover bg-surface text-text-dim hover:text-text-bright'}`}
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
                <AppearancePieceLineup boardTheme={boardTheme} pieceThemeId={theme.id} />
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
  );
}
