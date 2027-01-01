import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { createInitialGameState, makeMove, getLegalMoves } from '@shared/engine';
import { AnalysisQuickView } from '../components/AnalysisQuickView';
import type { Move } from '@shared/types';

vi.mock('../components/Board', () => ({
  default: () => <div data-testid="board" />,
}));
vi.mock('../components/Header', () => ({
  default: () => <div data-testid="header" />,
}));
vi.mock('../components/Footer', () => ({
  default: () => <div data-testid="footer" />,
}));
vi.mock('../components/analysis/CompactEnginePanel', () => ({
  CompactEnginePanel: () => <div data-testid="engine-panel" />,
}));

const t = (key: string) => key;

function playTwoMoves(): { moves: Move[]; state: ReturnType<typeof createInitialGameState> } {
  let state = createInitialGameState(0, 0);
  const moves: Move[] = [];
  for (let ply = 0; ply < 2; ply += 1) {
    let applied = false;
    for (let row = 0; row < 8 && !applied; row += 1) {
      for (let col = 0; col < 8 && !applied; col += 1) {
        const piece = state.board[row][col];
        if (!piece || piece.color !== state.turn) continue;
        const legal = getLegalMoves(state.board, { row, col });
        if (legal.length === 0) continue;
        const next = makeMove(state, { row, col }, legal[0]);
        if (!next) continue;
        moves.push(next.moveHistory[next.moveHistory.length - 1]!);
        state = next;
        applied = true;
      }
    }
  }
  return { moves, state };
}

function buildReview(analysisLine: Move[]) {
  const { state } = playTwoMoves();
  const jumpToAnalysisMove = vi.fn();
  return {
    jumpToAnalysisMove,
    review: {
      jumpToAnalysisMove,
      mode: 'analysis' as const,
      currentState: analysisLine.length > 0 ? state : createInitialGameState(0, 0),
      currentLastMove: null,
      currentCheckSquare: null,
      legalMoves: [],
      selectedSquare: null,
      handleSquareClick: vi.fn(),
      handlePieceDrop: vi.fn(),
      canResetAnalysis: analysisLine.length > 0,
      analysisLine,
      selectedAnalysisMoveIndex: -1,
      selectedMainLineMoveIndex: -1,
    },
  };
}

function renderQuickView(review: ReturnType<typeof buildReview>['review'], extra: Partial<Parameters<typeof AnalysisQuickView>[0]> = {}) {
  return render(
    <AnalysisQuickView
      t={t}
      reviewT={t}
      review={review as never}
      viewAs="white"
      currentEval={0}
      currentMate={null}
      currentWinningChances={{ white: 50, black: 50 }}
      currentBestMoveText="-"
      currentBestMoveArrow={[]}
      arrows={[]}
      currentPositionAnalysis={null}
      currentPositionAnalyzing={false}
      currentEngineError={null}
      analysisElapsedSeconds={1}
      onViewAsChange={vi.fn()}
      onArrowsChange={vi.fn()}
      onNavigateToStart={vi.fn()}
      onNavigateBackward={vi.fn()}
      onNavigateForward={vi.fn()}
      onNavigateToEnd={vi.fn()}
      onResetQuickAnalysis={vi.fn()}
      onOpenEditor={vi.fn()}
      currentFen="4k3/8/8/8/8/8/8/4K3 w - - 0 1"
      copyFeedback={null}
      onCopyFen={vi.fn()}
      onImportPgn={vi.fn(() => true)}
      {...extra}
    />,
  );
}

describe('AnalysisQuickView', () => {
  it('does not ship an empty Current variation box', () => {
    const { review } = buildReview([]);
    renderQuickView(review);

    expect(screen.queryByText('analysis.quick.variation')).not.toBeInTheDocument();
    expect(screen.queryByText('analysis.quick.empty_variation')).not.toBeInTheDocument();
    expect(screen.queryByTestId('analysis-quick-move-list')).not.toBeInTheDocument();
    expect(screen.getByText('analysis.quick.moves_empty_hint')).toBeInTheDocument();
  });

  it('renders a clickable move list for the played line', () => {
    const { moves } = playTwoMoves();
    const { review, jumpToAnalysisMove } = buildReview(moves);
    renderQuickView(review);

    expect(screen.getByTestId('analysis-quick-move-list')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('analysis-variation-move-1'));
    expect(jumpToAnalysisMove).toHaveBeenCalledWith(1);
  });

  it('shows the FEN and submits imported PGN', () => {
    const { review } = buildReview([]);
    const onImportPgn = vi.fn(() => true);
    renderQuickView(review, { onImportPgn });

    expect(screen.getByDisplayValue('4k3/8/8/8/8/8/8/4K3 w - - 0 1')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('analysis.import_pgn_label'), {
      target: { value: '1. e4 e5 *' },
    });
    fireEvent.click(screen.getByTestId('analysis-pgn-import-submit'));
    expect(onImportPgn).toHaveBeenCalledWith('1. e4 e5 *');
  });

  it('keeps the position editor as a quiet link and leads the rail with the engine', () => {
    const { moves } = playTwoMoves();
    const { review } = buildReview(moves);
    renderQuickView(review);

    const editorLink = screen.getByRole('button', { name: /open_editor/ });
    expect(editorLink.className).not.toContain('button-accent-contrast');

    const engine = screen.getByTestId('engine-panel');
    const moveList = screen.getByTestId('analysis-quick-move-list');
    expect(engine.compareDocumentPosition(moveList) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByTestId('analysis-quick-import')).toBeInTheDocument();
  });
});
