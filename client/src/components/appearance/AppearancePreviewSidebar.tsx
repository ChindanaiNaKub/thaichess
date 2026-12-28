import { useTranslation } from '../../lib/i18n';
import type { BoardThemeConfig } from '../../themes/boards';
import type { PieceThemeConfig, PieceThemeId } from '../../themes/pieces';
import AppearancePreviewBoard from './AppearancePreviewBoard';

interface AppearancePreviewSidebarProps {
  boardTheme: BoardThemeConfig;
  pieceTheme: PieceThemeConfig;
  pieceThemeId: PieceThemeId;
  showCoordinates: boolean;
  pieceScale: number;
  corePieceShapeLabel: string;
}

export default function AppearancePreviewSidebar({
  boardTheme,
  pieceTheme,
  pieceThemeId,
  showCoordinates,
  pieceScale,
  corePieceShapeLabel,
}: AppearancePreviewSidebarProps) {
  const { t } = useTranslation();

  return (
    <aside className="h-fit ui-card rounded-panel p-5 shadow-panel sm:p-6 xl:sticky xl:top-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-accent">{t('appearance.live_preview')}</p>
        <h2 className="mt-2 text-2xl font-bold text-text-bright">{t('appearance.preview_title')}</h2>
        <p className="mt-2 text-sm text-text-dim">{t('appearance.preview_subtitle')}</p>
      </div>

      <div className="mt-5">
        <AppearancePreviewBoard
          boardTheme={boardTheme}
          pieceThemeId={pieceThemeId}
          showCoordinates={showCoordinates}
          pieceScale={pieceScale}
        />
      </div>

      <div className="mt-5 grid gap-2.5">
        <div className="rounded-card border border-border bg-surface px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            <div className="text-micro font-semibold uppercase tracking-eyebrow text-text-dim">{t('appearance.preview_board')}</div>
            <div className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-full border border-border" style={{ background: boardTheme.baseColor }} />
              <span className="h-3 w-3 rounded-full border border-border" style={{ background: boardTheme.gridColor }} />
            </div>
          </div>
          <div className="mt-1 text-sm font-semibold text-text-bright">{boardTheme.label}</div>
          <div className="mt-1 text-xs text-text-dim">{boardTheme.description}</div>
        </div>
        <div className="rounded-card border border-border bg-surface px-4 py-3">
          <div className="text-micro font-semibold uppercase tracking-eyebrow text-text-dim">{t('appearance.preview_piece_theme')}</div>
          <div className="mt-1 text-sm font-semibold text-text-bright">{pieceTheme.label}</div>
          <div className="mt-1 text-xs text-text-dim">{pieceTheme.description}</div>
        </div>
        <div className="flex flex-wrap gap-2">
          <span className="rounded-full border border-primary/20 bg-primary/8 px-3 py-1 text-micro font-semibold text-text-dim">
            ✓ {t('appearance.contrast_badge')}
          </span>
          <span className="ui-chip">
            {pieceScale}% {t('appearance.piece_size').toLowerCase()}
          </span>
          <span className="ui-chip">
            {t('appearance.core_shape_label')}: {corePieceShapeLabel}
          </span>
        </div>
      </div>
    </aside>
  );
}
