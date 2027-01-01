import { useTranslation } from '../../lib/i18n';
import type { BoardThemeConfig } from '../../themes/boards';
import type { PieceThemeId } from '../../themes/pieces';
import AppearancePreviewBoard from './AppearancePreviewBoard';
import AppearanceThemeCard from './AppearanceThemeCard';
import { localizeBoardThemeDescription, localizeBoardThemeLabel } from '../../lib/themeLabels';

interface AppearanceBoardGalleryProps {
  themes: readonly BoardThemeConfig[];
  activeThemeId: string;
  pieceThemeId: PieceThemeId;
  pieceScale: number;
  onSelect: (themeId: BoardThemeConfig['id']) => void;
  onHover: (themeId: BoardThemeConfig['id'] | null) => void;
}

export default function AppearanceBoardGallery({
  themes,
  activeThemeId,
  pieceThemeId,
  pieceScale,
  onSelect,
  onHover,
}: AppearanceBoardGalleryProps) {
  const { t } = useTranslation();

  return (
    <div className="mt-5" onMouseLeave={() => onHover(null)}>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {themes.map((theme) => (
          <AppearanceThemeCard
            key={theme.id}
            isActive={theme.id === activeThemeId}
            label={localizeBoardThemeLabel(theme, t)}
            description={localizeBoardThemeDescription(theme, t)}
            activeLabel={t('appearance.active_badge')}
            onSelect={() => onSelect(theme.id)}
            onHover={() => onHover(theme.id)}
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
