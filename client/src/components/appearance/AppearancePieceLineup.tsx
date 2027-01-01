import type { PieceType } from '@shared/types';
import PieceSVG from '../PieceSVG';
import type { BoardThemeConfig } from '../../themes/boards';
import type { PieceThemeId } from '../../themes/pieces';

const PIECE_LINEUP: PieceType[] = ['K', 'M', 'S', 'R', 'N', 'P', 'PM'];

export default function AppearancePieceLineup({
  boardTheme,
  pieceThemeId,
}: {
  boardTheme: BoardThemeConfig;
  pieceThemeId: PieceThemeId;
}) {
  return (
    <div
      className="grid grid-cols-7 overflow-hidden rounded-card p-1.5"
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
