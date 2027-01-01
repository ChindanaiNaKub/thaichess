import type { Board as BoardType, GameState, Position } from '@shared/types';
import Board from './Board';
import PieceSVG from './PieceSVG';
import type { Language } from '../lib/i18n';
import type { ChessToMakrukCopy } from '../lib/chessToMakrukUiCopy';
import {
  GUIDE_PIECE_TRANSLATIONS,
  type GuideBoardChallenge,
  type GuideStepId,
  type Localized,
} from '../lib/chessToMakrukGuide';

interface ChessToMakrukAsideProps {
  stepId: GuideStepId;
  challenge?: GuideBoardChallenge;
  gameState: GameState | null;
  legalMoves: Position[];
  selectedSquare: Position | null;
  feedback: 'idle' | 'success' | 'error';
  boardSolved: boolean;
  lang: Language;
  copy: ChessToMakrukCopy;
  initialBoard: BoardType;
  onSquareClick: (pos: Position) => void;
  onPieceDrop: (from: Position, to: Position) => void;
  onReset: () => void;
}

function pick(value: Localized, lang: Language): string {
  return value[lang];
}

function PieceTranslationList({ lang }: { lang: Language }) {
  return (
    <ul className="mt-4 space-y-2.5">
      {GUIDE_PIECE_TRANSLATIONS.map((entry) => (
        <li key={entry.piece} className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-control bg-surface">
            <PieceSVG type={entry.piece} color="white" size={30} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold text-text-bright">
              {pick(entry.from, lang)} → {pick(entry.to, lang)}
            </span>
            <span className="block text-xs leading-5 text-text-dim">{pick(entry.move, lang)}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

function CheatSheet({ lang, copy }: { lang: Language; copy: ChessToMakrukCopy }) {
  return (
    <div className="ui-card p-4 sm:p-5">
      <p className="text-sm font-semibold text-text-bright">{copy.refTitle}</p>
      <p className="mt-1 text-xs leading-5 text-text-dim">{copy.refNote}</p>
      <PieceTranslationList lang={lang} />
    </div>
  );
}

export default function ChessToMakrukAside({
  stepId,
  challenge,
  gameState,
  legalMoves,
  selectedSquare,
  feedback,
  boardSolved,
  lang,
  copy,
  initialBoard,
  onSquareClick,
  onPieceDrop,
  onReset,
}: ChessToMakrukAsideProps) {
  if (challenge && gameState) {
    return (
      <div className="ui-card p-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-text-bright">{copy.boardTitle}</p>
            <p className="text-xs text-text-dim">{copy.boardWhite}</p>
          </div>
          <button
            type="button"
            onClick={onReset}
            className="text-xs font-medium text-text-dim underline-offset-4 transition-colors hover:text-text-bright hover:underline"
          >
            {copy.reset}
          </button>
        </div>

        <div className="mx-auto w-full max-w-[400px]">
          <Board
            board={gameState.board}
            playerColor="white"
            draggableColor="white"
            isMyTurn={!boardSolved}
            legalMoves={legalMoves}
            selectedSquare={selectedSquare}
            lastMove={gameState.lastMove}
            isCheck={gameState.isCheck}
            checkSquare={null}
            onSquareClick={onSquareClick}
            onPieceDrop={onPieceDrop}
            disabled={boardSolved}
            squareHighlights={
              challenge.highlight && !boardSolved
                ? [{ pos: challenge.highlight, color: 'rgba(232, 184, 84, 0.36)' }]
                : undefined
            }
          />
        </div>

        <p className="mt-4 text-center text-sm leading-6 text-text">{pick(challenge.hint, lang)}</p>

        {feedback === 'success' && (
          <div role="status" className="mt-3 rounded-control border border-emerald-400/40 bg-emerald-400/10 px-4 py-3 text-sm leading-6 text-emerald-100">
            {pick(challenge.success, lang)}
          </div>
        )}
        {feedback === 'error' && (
          <div role="alert" className="mt-3 rounded-control border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm leading-6 text-red-100">
            {pick(challenge.error, lang)}
          </div>
        )}
        {feedback === 'success' && (
          <p className="mt-2 text-center text-micro font-semibold uppercase tracking-[0.16em] text-emerald-300/80">
            {copy.boardDone}
          </p>
        )}
      </div>
    );
  }

  if (stepId === 'counting') {
    return <CheatSheet lang={lang} copy={copy} />;
  }

  return (
    <div className="space-y-4">
      <CheatSheet lang={lang} copy={copy} />
      <figure className="overflow-hidden rounded-board border border-border bg-surface-alt/60 p-3">
        <div className="mx-auto w-full max-w-[260px]">
          <Board
            board={initialBoard}
            playerColor="white"
            isMyTurn={false}
            legalMoves={[]}
            selectedSquare={null}
            lastMove={null}
            isCheck={false}
            checkSquare={null}
            onSquareClick={() => {}}
            onPieceDrop={() => {}}
            disabled
            interactive={false}
          />
        </div>
        <figcaption className="mt-2 text-center text-xs text-text-dim">{copy.introCaption}</figcaption>
      </figure>
    </div>
  );
}
