import { MAX_PIECE_SCALE, MIN_PIECE_SCALE } from '../../lib/pieceStyle';
import { useTranslation } from '../../lib/i18n';
import type { BoardThemeConfig, CustomBoardColors } from '../../themes/boards';
import type { CustomPieceColors } from '../../themes/pieces';
import AppearanceColorField from './AppearanceColorField';

interface AppearanceCustomizePanelProps {
  boardThemeId: string;
  boardTheme: BoardThemeConfig;
  pieceThemeId: string;
  customBoardColors: CustomBoardColors;
  customPieceColors: CustomPieceColors;
  showCoordinates: boolean;
  pieceScale: number;
  pieceAnimation: boolean;
  soundEnabled: boolean;
  soundVolume: number;
  onBoardColorChange: (key: keyof CustomBoardColors, value: string) => void;
  onPieceColorChange: (key: keyof CustomPieceColors, value: string) => void;
  onShowCoordinatesChange: (show: boolean) => void;
  onPieceScaleChange: (scale: number) => void;
  onPieceAnimationChange: (enabled: boolean) => void;
  onSoundEnabledChange: (enabled: boolean) => void;
  onSoundVolumeChange: (volume: number) => void;
}

export default function AppearanceCustomizePanel({
  boardThemeId,
  boardTheme,
  pieceThemeId,
  customBoardColors,
  customPieceColors,
  showCoordinates,
  pieceScale,
  pieceAnimation,
  soundEnabled,
  soundVolume,
  onBoardColorChange,
  onPieceColorChange,
  onShowCoordinatesChange,
  onPieceScaleChange,
  onPieceAnimationChange,
  onSoundEnabledChange,
  onSoundVolumeChange,
}: AppearanceCustomizePanelProps) {
  const { t } = useTranslation();

  return (
    <div className="mt-5 grid gap-4 sm:grid-cols-2">
      <div className="rounded-card border border-border bg-surface p-4">
        <h2 className="text-sm font-semibold uppercase tracking-[0.16em] text-text-dim">
          {t('appearance.board_colors')}
        </h2>
        <p className="mt-1 text-xs text-text-dim">{t('appearance.customize_colors_hint')}</p>
        <div className="mt-3 space-y-2">
          <AppearanceColorField
            label={t('appearance.board_surface_color')}
            value={customBoardColors.baseColor}
            onChange={(value) => onBoardColorChange('baseColor', value)}
          />
          <AppearanceColorField
            label={t('appearance.board_grid_color')}
            value={customBoardColors.gridColor}
            onChange={(value) => onBoardColorChange('gridColor', value)}
          />
          <AppearanceColorField
            label={t('appearance.board_accent_color')}
            value={customBoardColors.accent}
            onChange={(value) => onBoardColorChange('accent', value)}
          />
        </div>
        {boardThemeId === 'custom' && (
          <div className="mt-3 rounded-card border border-border bg-surface-alt/70 px-3 py-2 text-xs text-text-dim">
            {t('appearance.grid_contrast')}: {' '}
            <span className="font-semibold text-text-bright">{boardTheme.validation.gridContrast.toFixed(2)}:1</span>
            {' · '}
            {t('appearance.piece_contrast')}: {' '}
            <span className="font-semibold text-text-bright">{boardTheme.validation.weakestPieceContrast.toFixed(2)}:1</span>
          </div>
        )}
      </div>

      <div className="rounded-card border border-border bg-surface p-4">
        <h2 className="text-sm font-semibold uppercase tracking-[0.16em] text-text-dim">
          {t('appearance.piece_colors')}
        </h2>
        {pieceThemeId === 'custom' && (
          <span className="sr-only">{t('appearance.active_badge')}</span>
        )}
        <div className="mt-3 space-y-2">
          <AppearanceColorField
            label={t('appearance.piece_light_color')}
            value={customPieceColors.light}
            onChange={(value) => onPieceColorChange('light', value)}
          />
          <AppearanceColorField
            label={t('appearance.piece_dark_color')}
            value={customPieceColors.dark}
            onChange={(value) => onPieceColorChange('dark', value)}
          />
        </div>
        <p className="mt-3 text-xs text-text-dim">{t('appearance.piece_colors_sprite_hint')}</p>
      </div>

      <div className="rounded-card border border-border bg-surface p-4 sm:col-span-2">
        <h2 className="text-sm font-semibold uppercase tracking-[0.16em] text-text-dim">
          {t('appearance.display_options')}
        </h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div className="flex items-center justify-between gap-3 rounded-card border border-border bg-surface-alt/60 px-3 py-3">
            <div>
              <div className="text-sm font-medium text-text-bright">{t('appearance.show_coordinates')}</div>
              <div className="mt-0.5 text-xs text-text-dim">{t('appearance.show_coordinates_desc')}</div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={showCoordinates}
              aria-label={t('appearance.show_coordinates')}
              onClick={() => onShowCoordinatesChange(!showCoordinates)}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${showCoordinates ? 'bg-primary' : 'bg-surface-hover'}`}
            >
              <span
                className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${showCoordinates ? 'translate-x-6' : 'translate-x-1'}`}
              />
            </button>
          </div>
          <div className="flex items-center justify-between gap-3 rounded-card border border-border bg-surface-alt/60 px-3 py-3">
            <div>
              <div className="text-sm font-medium text-text-bright">{t('appearance.piece_animation')}</div>
              <div className="mt-0.5 text-xs text-text-dim">{t('appearance.piece_animation_desc')}</div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={pieceAnimation}
              aria-label={t('appearance.piece_animation')}
              onClick={() => onPieceAnimationChange(!pieceAnimation)}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${pieceAnimation ? 'bg-primary' : 'bg-surface-hover'}`}
            >
              <span
                className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${pieceAnimation ? 'translate-x-6' : 'translate-x-1'}`}
              />
            </button>
          </div>
          <div className="flex items-center justify-between gap-3 rounded-card border border-border bg-surface-alt/60 px-3 py-3">
            <div>
              <div className="text-sm font-medium text-text-bright">{t('appearance.sound_enabled')}</div>
              <div className="mt-0.5 text-xs text-text-dim">{t('appearance.sound_enabled_desc')}</div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={soundEnabled}
              aria-label={t('appearance.sound_enabled')}
              onClick={() => onSoundEnabledChange(!soundEnabled)}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${soundEnabled ? 'bg-primary' : 'bg-surface-hover'}`}
            >
              <span
                className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${soundEnabled ? 'translate-x-6' : 'translate-x-1'}`}
              />
            </button>
          </div>
          <div className="rounded-card border border-border bg-surface-alt/60 px-3 py-3">
            <div className="flex items-center justify-between gap-3">
              <div className="text-sm font-medium text-text-bright">{t('appearance.sound_volume')}</div>
              <span className="font-mono text-xs text-text-dim">{Math.round(soundVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={Math.round(soundVolume * 100)}
              onChange={(event) => onSoundVolumeChange(Number(event.target.value) / 100)}
              aria-label={t('appearance.sound_volume')}
              className="mt-3 w-full accent-[var(--color-primary,#55943f)]"
            />
            <div className="mt-1 text-xs text-text-dim">{t('appearance.sound_volume_desc')}</div>
          </div>
          <div className="rounded-card border border-border bg-surface-alt/60 px-3 py-3">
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
              onChange={(event) => onPieceScaleChange(Number(event.target.value))}
              aria-label={t('appearance.piece_size')}
              className="mt-3 w-full accent-[var(--color-primary,#55943f)]"
            />
            <div className="mt-1 text-xs text-text-dim">{t('appearance.piece_size_desc')}</div>
          </div>
        </div>
        <p className="mt-3 text-xs text-text-dim">{t('appearance.reset_hint')}</p>
      </div>
    </div>
  );
}
