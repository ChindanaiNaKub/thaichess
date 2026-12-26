import type { Move, PieceColor, PieceType } from '@shared/types';
import { useTranslation } from '../lib/i18n';
import PieceSVG from './PieceSVG';

type CapturedPiecesPanelProps = {
  moves: Move[];
  topColor: PieceColor;
  topLabel: string;
  bottomColor: PieceColor;
  bottomLabel: string;
};

const DISPLAY_ORDER: PieceType[] = ['R', 'N', 'S', 'M', 'PM', 'P'];
const PIECE_VALUES: Record<PieceType, number> = {
  K: 0,
  R: 5,
  N: 3,
  S: 2.5,
  M: 2,
  PM: 2,
  P: 1,
};

function getMoveColor(index: number): PieceColor {
  return index % 2 === 0 ? 'white' : 'black';
}

function getCapturedPieces(moves: Move[], captorColor: PieceColor): PieceType[] {
  const captured: PieceType[] = [];
  for (let index = 0; index < moves.length; index++) {
    const move = moves[index];
    if (move.captured && getMoveColor(index) === captorColor) {
      captured.push(move.captured.type);
    }
  }
  return captured;
}

function getCounts(pieces: PieceType[]): Array<{ type: PieceType; count: number }> {
  const counts: Array<{ type: PieceType; count: number }> = [];
  for (const type of DISPLAY_ORDER) {
    const count = pieces.filter((piece) => piece === type).length;
    if (count > 0) {
      counts.push({ type, count });
    }
  }
  return counts;
}

function getMaterialWon(pieces: PieceType[]): number {
  return pieces.reduce((sum, piece) => sum + PIECE_VALUES[piece], 0);
}

function formatMaterial(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

function CapturedRow({
  captorColor,
  label,
  moves,
}: {
  captorColor: PieceColor;
  label: string;
  moves: Move[];
}) {
  const { t } = useTranslation();
  const capturedPieces = getCapturedPieces(moves, captorColor);
  const counts = getCounts(capturedPieces);
  const total = counts.reduce((sum, entry) => sum + entry.count, 0);
  const materialWon = getMaterialWon(capturedPieces);
  const capturedColor: PieceColor = captorColor === 'white' ? 'black' : 'white';

  return (
    <div className="rounded-lg border border-surface-hover bg-surface-alt px-3 py-2">
      <div className="mb-1.5 flex items-center justify-between text-[11px] uppercase tracking-[0.18em] text-text-dim">
        <span>{t('captured.captured_by', { name: label })}</span>
        <span>{total > 0 ? `+${formatMaterial(materialWon)}` : '0'}</span>
      </div>
      <div className="flex min-h-8 flex-wrap items-center gap-1.5">
        {counts.map(({ type, count }) => (
          <div
            key={`${captorColor}-${type}`}
            className="flex items-center gap-1 rounded-md border border-surface-hover/70 bg-surface px-1.5 py-0.5"
          >
            <PieceSVG type={type} color={capturedColor} size={16} />
            <span className="text-xs font-semibold text-text-bright">x{count}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function CapturedPiecesPanel({
  moves,
  topColor,
  topLabel,
  bottomColor,
  bottomLabel,
}: CapturedPiecesPanelProps) {
  const { t } = useTranslation();
  const topCaptured = getCapturedPieces(moves, topColor);
  const bottomCaptured = getCapturedPieces(moves, bottomColor);
  const topMaterial = getMaterialWon(topCaptured);
  const bottomMaterial = getMaterialWon(bottomCaptured);
  const materialDiff = topMaterial - bottomMaterial;

  const summary = materialDiff === 0
    ? t('captured.material_even')
    : `${materialDiff > 0 ? topLabel : bottomLabel} +${formatMaterial(Math.abs(materialDiff))}`;

  return (
    <section className="rounded-xl border border-surface-hover bg-surface/70 p-3">
      <div className="mb-1 text-xs font-semibold uppercase tracking-[0.22em] text-text-dim">
        {t('captured.material')}
      </div>
      <div className="mb-2 text-sm font-semibold text-text-bright">
        {summary}
      </div>
      <div className="space-y-2">
        <CapturedRow captorColor={topColor} label={topLabel} moves={moves} />
        <CapturedRow captorColor={bottomColor} label={bottomLabel} moves={moves} />
      </div>
    </section>
  );
}
