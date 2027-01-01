import type { Board, PieceColor, Position } from '@shared/types';
import { useTranslation } from '../lib/i18n';
import { getPieceColorKey, getPieceNameKey } from '../lib/pieceLabels';
import { boardToOcrFen, getOcrSquareName } from '../lib/makrukOcr';
import PieceSVG from './PieceSVG';

const ROWS_TOP_TO_BOTTOM = [7, 6, 5, 4, 3, 2, 1, 0];
const COLS = [0, 1, 2, 3, 4, 5, 6, 7];

interface BoardImageImportReviewProps {
  board: Board;
  uncertainFlags: boolean[][];
  uncertainCount: number;
  turn: PieceColor;
  onTurnChange: (turn: PieceColor) => void;
  onFlip: () => void;
  onSquareClick: (position: Position) => void;
  onBack: () => void;
  onApply: () => void;
}

export default function BoardImageImportReview({
  board,
  uncertainFlags,
  uncertainCount,
  turn,
  onTurnChange,
  onFlip,
  onSquareClick,
  onBack,
  onApply,
}: BoardImageImportReviewProps) {
  const { t } = useTranslation();

  return (
    <div className="space-y-3">
      <p className="text-sm text-text-dim">
        {uncertainCount > 0
          ? t('analysis.editor.import_image_uncertain', { count: uncertainCount })
          : t('analysis.editor.import_image_clear')}
      </p>
      <p className="text-xs text-text-dim">{t('analysis.editor.import_image_cycle_hint')}</p>
      <div className="mx-auto grid w-full max-w-[420px] grid-cols-8 overflow-hidden rounded-control border border-border">
        {ROWS_TOP_TO_BOTTOM.flatMap(row => COLS.map(col => {
          const piece = board[row][col];
          const square = getOcrSquareName(row, col);
          const pieceLabel = piece
            ? `${t(getPieceColorKey(piece.color))} ${t(getPieceNameKey(piece.type))}`
            : t('analysis.editor.import_image_empty');
          const isLightSquare = (row + col) % 2 === 0;
          return (
            <button
              key={square}
              type="button"
              aria-label={t('analysis.editor.import_image_square', { square, piece: pieceLabel })}
              onClick={() => onSquareClick({ row, col })}
              style={{ backgroundColor: isLightSquare ? '#e9d7b5' : '#b58863' }}
              className={`flex aspect-square items-center justify-center ${
                uncertainFlags[row][col] ? 'ring-2 ring-inset ring-[#f59e0b]' : ''
              }`}
            >
              {piece && <PieceSVG type={piece.type} color={piece.color} size={30} />}
            </button>
          );
        }))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-2">
          <button type="button" onClick={onFlip} className="ui-btn-secondary px-3 py-2 text-sm">
            {t('analysis.editor.flip_board')}
          </button>
          <button
            type="button"
            onClick={() => onTurnChange('white')}
            className={`px-3 py-2 rounded text-sm ${turn === 'white' ? 'bg-primary text-on-action' : 'bg-surface-hover text-text'}`}
          >
            {t('analysis.editor.turn_to_move', { color: t('common.white') })}
          </button>
          <button
            type="button"
            onClick={() => onTurnChange('black')}
            className={`px-3 py-2 rounded text-sm ${turn === 'black' ? 'bg-primary text-on-action' : 'bg-surface-hover text-text'}`}
          >
            {t('analysis.editor.turn_to_move', { color: t('common.black') })}
          </button>
        </div>
      </div>
      <div className="rounded-control border border-border bg-surface-alt px-3 py-2 font-mono text-xs text-text-dim break-all">
        {boardToOcrFen(board, turn)}
      </div>
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" onClick={onBack} className="ui-btn-secondary px-3 py-2 text-sm">
          {t('analysis.editor.import_image_back')}
        </button>
        <button type="button" onClick={onApply} className="ui-btn-primary px-4 py-2 text-sm">
          {t('analysis.editor.import_image_apply')}
        </button>
      </div>
    </div>
  );
}
