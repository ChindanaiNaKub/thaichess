import type { PieceColor, PieceType } from '@shared/types';
import PieceSVG from '../PieceSVG';
import type { BoardThemeConfig } from '../../themes/boards';
import type { PieceThemeId } from '../../themes/pieces';

type PreviewPiece = { type: PieceType; color: PieceColor } | null;

const EMPTY: PreviewPiece = null;

function createPreviewPosition(): PreviewPiece[][] {
  const row = (entries: PreviewPiece[]): PreviewPiece[] => {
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
    row([
      { type: 'P', color: 'white' },
      { type: 'P', color: 'white' },
      { type: 'P', color: 'white' },
      { type: 'P', color: 'white' },
      EMPTY,
      { type: 'P', color: 'white' },
      { type: 'P', color: 'white' },
      { type: 'P', color: 'white' },
    ]),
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

export default function AppearancePreviewBoard({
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
  const coordinateClass = isHero
    ? 'board-coordinate top-0 left-1 text-[0.6rem] sm:text-[0.68rem]'
    : 'board-coordinate top-0 left-0.5 text-[0.5rem]';
  const fileCoordinateClass = isHero
    ? 'board-coordinate bottom-0 right-1 text-[0.6rem] sm:text-[0.68rem]'
    : 'board-coordinate bottom-0 right-0.5 text-[0.5rem]';

  return (
    <div
      className={`w-full border border-border bg-surface/20 shadow-[0_18px_36px_rgba(0,0,0,0.22)] ${isHero ? 'rounded-panel p-2.5' : 'mx-auto max-w-[14rem] rounded-card p-1.5'}`}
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
              key={`${row}-${col}`}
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
