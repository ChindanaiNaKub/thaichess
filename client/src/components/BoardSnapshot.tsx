import type { Board as BoardType, Move, PieceColor } from '@shared/types';
import { getBoardFileLabel, getBoardRankLabel } from '../lib/boardNotation';
import { useCurrentLanguage } from '../lib/i18n';
import { useBoardAppearance } from '../lib/pieceStyle';
import PieceSVG from './PieceSVG';

interface BoardSnapshotProps {
  board: BoardType;
  playerColor: PieceColor;
  lastMove: Move | null;
  className?: string;
  size?: number;
}

export default function BoardSnapshot({
  board,
  playerColor,
  lastMove,
  className,
  size,
}: BoardSnapshotProps) {
  const { boardTheme, showCoordinates = true, pieceScale = 100 } = useBoardAppearance();
  const lang = useCurrentLanguage();
  const flipped = playerColor === 'black';
  const squares = [];

  for (let displayRow = 0; displayRow < 8; displayRow += 1) {
    for (let displayCol = 0; displayCol < 8; displayCol += 1) {
      const row = flipped ? displayRow : 7 - displayRow;
      const col = flipped ? 7 - displayCol : displayCol;
      const piece = board[row][col];
      const isLastMoveSquare = Boolean(
        lastMove
        && ((lastMove.from.row === row && lastMove.from.col === col)
          || (lastMove.to.row === row && lastMove.to.col === col)),
      );

      squares.push(
        <div
          key={`${row}-${col}`}
          className="relative"
          style={{
            boxShadow: `inset 0 0 0 1px ${boardTheme.gridColor}`,
            background: isLastMoveSquare ? boardTheme.lastMoveBackground : 'transparent',
          }}
        >
          {showCoordinates && displayCol === 0 && (
            <span
              className="board-coordinate board-coordinate-rank top-0.5 left-1"
              data-testid={`board-snapshot-rank-label-${row}`}
              aria-hidden="true"
              style={{ color: boardTheme.coordinateColor }}
            >
              {getBoardRankLabel(row)}
            </span>
          )}
          {showCoordinates && displayRow === 7 && (
            <span
              className="board-coordinate board-coordinate-file bottom-0.5 right-1"
              data-testid={`board-snapshot-file-label-${col}`}
              aria-hidden="true"
              style={{ color: boardTheme.coordinateColor }}
            >
              {getBoardFileLabel(col, lang)}
            </span>
          )}
          {piece && (
            <div
              className="absolute flex items-center justify-center drop-shadow-[0_6px_12px_rgba(0,0,0,0.18)]"
              style={{ inset: `${(11 + (100 - pieceScale) * 0.3).toFixed(2)}%` }}
            >
              <PieceSVG type={piece.type} color={piece.color} className="h-full w-full" />
            </div>
          )}
        </div>,
      );
    }
  }

  return (
    <div
      aria-hidden="true"
      className={`relative aspect-square overflow-hidden rounded-board bg-[#14100d] shadow-[0_10px_28px_rgba(0,0,0,0.16)] ${className ?? ''}`}
      style={size ? { width: `${size}px`, height: `${size}px` } : undefined}
    >
      <div
        className="relative grid h-full w-full grid-cols-8 overflow-hidden rounded-board"
        style={{
          background: boardTheme.surfaceBackground,
          boxShadow: `inset 0 0 0 1px ${boardTheme.gridColor}`,
        }}
      >
        {squares}
      </div>
    </div>
  );
}
