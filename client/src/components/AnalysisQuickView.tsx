import type { PieceColor } from '@shared/types';
import { formatEval } from '@shared/analysis';
import { formatPlayedMove } from '@shared/engine';
import type { PositionAnalysisResult } from '@shared/engineAdapter';
import { BoardErrorBoundary } from './BoardErrorBoundary';
import Board from './Board';
import type { Arrow } from './Board';
import Header from './Header';
import Footer from './Footer';
import { EvalBar } from './analysis/EvalBar';
import { CompactEnginePanel } from './analysis/CompactEnginePanel';
import { AnalysisPgnImport } from './AnalysisPgnImport';
import type { TranslateFn } from './analysisPageHelpers';
import type { MovePair } from './analysisPageHelpers';
import type { usePostGameReview } from '../hooks/usePostGameReview';

type ReviewControls = ReturnType<typeof usePostGameReview>;

type AnalysisQuickViewProps = {
  t: TranslateFn;
  reviewT: TranslateFn;
  review: ReviewControls;
  viewAs: PieceColor;
  currentEval: number;
  currentMate: number | null;
  currentWinningChances: { white: number; black: number };
  currentBestMoveText: string;
  currentBestMoveArrow: Arrow[];
  arrows: Arrow[];
  currentPositionAnalysis: PositionAnalysisResult | null;
  currentPositionAnalyzing: boolean;
  currentEngineError: string | null;
  analysisElapsedSeconds: number;
  onViewAsChange: (color: PieceColor) => void;
  onArrowsChange: (arrows: Arrow[]) => void;
  onNavigateToStart: () => void;
  onNavigateBackward: () => void;
  onNavigateForward: () => void;
  onNavigateToEnd: () => void;
  onResetQuickAnalysis: () => void;
  onOpenEditor: () => void;
  onSaveToStudy?: () => void;
  currentFen: string;
  copyFeedback: 'fen' | 'pgn' | 'failed' | null;
  onCopyFen: () => void;
  onImportPgn: (pgn: string) => boolean;
};


export function AnalysisQuickView({
  t,
  reviewT,
  review,
  viewAs,
  currentEval,
  currentMate,
  currentWinningChances,
  currentBestMoveText,
  currentBestMoveArrow,
  arrows,
  currentPositionAnalysis,
  currentPositionAnalyzing,
  currentEngineError,
  analysisElapsedSeconds,
  onViewAsChange,
  onArrowsChange,
  onNavigateToStart,
  onNavigateBackward,
  onNavigateForward,
  onNavigateToEnd,
  onResetQuickAnalysis,
  onOpenEditor,
  onSaveToStudy,
  currentFen,
  copyFeedback,
  onCopyFen,
  onImportPgn,
}: AnalysisQuickViewProps) {
  const quickSelectedPlyIndex = review.mode === 'analysis' ? review.selectedAnalysisMoveIndex : review.selectedMainLineMoveIndex;
  const quickMoveCount = review.analysisLine.length;
  const quickMovePairs: MovePair[] = [];
  for (let index = 0; index < review.analysisLine.length; index += 2) {
    const whiteMove = review.analysisLine[index];
    const blackMove = review.analysisLine[index + 1];
    quickMovePairs.push({
      num: Math.floor(index / 2) + 1,
      white: formatPlayedMove(whiteMove),
      black: blackMove ? formatPlayedMove(blackMove) : undefined,
      whiteIdx: index,
      blackIdx: index + 1,
    });
  }

  return (
    <div data-testid="analysis-quick-view" className="min-h-screen bg-surface flex flex-col" tabIndex={-1}>
      <Header
        active="tools"
        subtitle={t('analysis.quick.title')}
        right={onSaveToStudy ? (
          <button type="button" onClick={onSaveToStudy} className="ui-btn-secondary min-h-11 px-2.5 py-1.5 text-xs">
            {t('studies.save_to_study')}
          </button>
        ) : undefined}
      />

      <main id="main-content" className="analysis-quick-main flex-1 flex items-start justify-center px-4 py-4 overflow-y-auto">
        <div className="analysis-quick-grid grid w-full max-w-[1240px] grid-cols-1 gap-4 md:grid-cols-[minmax(0,1fr)_20rem] md:items-start lg:grid-cols-[minmax(0,1fr)_22rem] xl:grid-cols-[minmax(0,1fr)_minmax(22rem,28rem)]">
          <div className="analysis-quick-board-col flex gap-2 w-full min-w-0 max-w-[min(100%,40rem,calc(100dvh-6rem))] md:sticky md:top-4 md:self-start">
            <EvalBar eval={currentEval} mate={currentMate} />

            <div className="flex flex-col items-center gap-2 flex-1 min-w-0">
              <div className="analysis-view-as-row flex flex-wrap items-center gap-2 text-sm w-full justify-between rounded-lg border border-border bg-surface-alt/80 px-2.5 py-1.5">
                <div className="analysis-view-as-group flex flex-wrap items-center gap-2 min-w-0">
                  <span className="analysis-view-as-label text-text-dim text-xs">{t('local.view_as')}</span>
                  <button type="button"
                    onClick={() => onViewAsChange('white')}
                    className={`inline-flex min-h-11 min-w-11 items-center justify-center px-3 py-1 rounded text-xs ${viewAs === 'white' ? 'bg-primary text-on-action' : 'bg-surface-hover text-text'}`}
                  >
                    {t('common.white')}
                  </button>
                  <button type="button"
                    onClick={() => onViewAsChange('black')}
                    className={`inline-flex min-h-11 min-w-11 items-center justify-center px-3 py-1 rounded text-xs ${viewAs === 'black' ? 'bg-primary text-on-action' : 'bg-surface-hover text-text'}`}
                  >
                    {t('common.black')}
                  </button>
                </div>
                <div className="analysis-view-as-eval text-text-dim text-xs">
                  {formatEval(currentEval, currentMate)}
                </div>
              </div>

              <BoardErrorBoundary onRetry={() => window.location.reload()}>
                <Board
                  board={review.currentState.board}
                  playerColor={viewAs}
                  draggableColor={review.currentState.turn}
                  isMyTurn={review.mode === 'analysis'}
                  legalMoves={review.mode === 'analysis' ? review.legalMoves : []}
                  selectedSquare={review.mode === 'analysis' ? review.selectedSquare : null}
                  lastMove={review.currentLastMove}
                  isCheck={review.currentState.isCheck}
                  checkSquare={review.currentCheckSquare}
                  onSquareClick={review.handleSquareClick}
                  onPieceDrop={review.handlePieceDrop}
                  disabled={review.mode !== 'analysis'}
                  arrows={[...currentBestMoveArrow, ...arrows]}
                  onArrowsChange={onArrowsChange}
                />
              </BoardErrorBoundary>

              <div className="analysis-nav-row flex flex-wrap items-center justify-center gap-1 rounded-lg border border-border bg-surface-alt/80 px-2 py-1.5">
                <button type="button"
                  onClick={onNavigateToStart}
                  className="inline-flex h-11 w-11 items-center justify-center text-sm rounded bg-surface-alt hover:bg-surface-hover text-text-dim hover:text-text-bright border border-border transition-colors"
                  aria-label={t('analysis.quick.to_start')}
                >
                  ⏮
                </button>
                <button type="button"
                  onClick={onNavigateBackward}
                  className="inline-flex h-11 w-11 items-center justify-center text-sm rounded bg-surface-alt hover:bg-surface-hover text-text-dim hover:text-text-bright border border-border transition-colors"
                  aria-label={t('analysis.quick.back')}
                >
                  ◀
                </button>
                <button type="button"
                  onClick={onNavigateForward}
                  className="inline-flex h-11 w-11 items-center justify-center text-sm rounded bg-surface-alt hover:bg-surface-hover text-text-dim hover:text-text-bright border border-border transition-colors"
                  aria-label={t('analysis.quick.forward')}
                >
                  ▶
                </button>
                <button type="button"
                  onClick={onNavigateToEnd}
                  className="inline-flex h-11 w-11 items-center justify-center text-sm rounded bg-surface-alt hover:bg-surface-hover text-text-dim hover:text-text-bright border border-border transition-colors"
                  aria-label={t('analysis.quick.to_end')}
                >
                  ⏭
                </button>
              </div>
            </div>
          </div>

          <div className="analysis-quick-aside flex min-w-0 flex-col gap-3 w-full max-w-[760px] lg:self-start lg:sticky lg:top-4">
            <div className="ui-card p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <h1 className="text-lg font-bold tracking-tight text-text-bright">{t('analysis.quick.title')}</h1>
                <button
                  type="button"
                  onClick={onOpenEditor}
                  className="ui-tap min-w-0 text-left text-sm font-medium text-text-dim underline decoration-border underline-offset-4 transition-colors hover:text-text-bright hover:decoration-accent"
                >
                  {t('analysis.quick.open_editor')} ↗
                </button>
              </div>
              <p className="mt-1 text-sm text-text-dim">{t('analysis.quick.desc')}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button"
                  onClick={() => onViewAsChange(viewAs === 'white' ? 'black' : 'white')}
                  className="ui-btn-secondary min-h-11 px-3 py-2 text-sm"
                >
                  {t('analysis.quick.flip_board')}
                </button>
                <button type="button"
                  onClick={onResetQuickAnalysis}
                  disabled={!review.canResetAnalysis && review.analysisLine.length === 0}
                  className="ui-btn-secondary min-h-11 px-3 py-2 text-sm disabled:opacity-50"
                >
                  {t('analysis.quick.reset')}
                </button>
              </div>
              {quickMoveCount === 0 && (
                <p className="mt-3 text-xs text-text-dim">{t('analysis.quick.moves_empty_hint')}</p>
              )}
            </div>

            <CompactEnginePanel
              currentPlyIndex={quickSelectedPlyIndex}
              moveCount={quickMoveCount}
              currentEval={currentEval}
              currentMate={currentMate}
              winningChances={currentWinningChances}
              turn={review.currentState.turn}
              bestMoveText={currentBestMoveText}
              principalVariation={currentPositionAnalysis?.principalVariation ?? []}
              analyzing={currentPositionAnalyzing}
              error={currentEngineError}
              reviewMode={review.mode}
              currentAnalyzedMove={null}
              reviewIsProvisional={false}
              analyzingGame={false}
              progress={null}
              analysisElapsedSeconds={analysisElapsedSeconds}
              t={t}
              reviewT={reviewT}
            />

            {quickMoveCount > 0 && (
              <div className="ui-card p-4" data-testid="analysis-quick-move-list">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-text-bright">{t('analysis.quick.moves_title')}</h3>
                  <span className="text-xs text-text-dim">
                    {t('analysis.quick.moves', { count: quickMoveCount })}
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-[auto_1fr_1fr] gap-x-2 text-base leading-6">
                  {quickMovePairs.map(({ num, white, black, whiteIdx, blackIdx }) => (
                    <div key={num} className="contents">
                      <span className="px-2 py-1 text-right text-text">{num}.</span>
                      <button
                        type="button"
                        data-testid={`analysis-variation-move-${whiteIdx}`}
                        aria-current={quickSelectedPlyIndex === whiteIdx ? 'step' : undefined}
                        onClick={() => review.jumpToAnalysisMove(whiteIdx)}
                        className={`cursor-pointer rounded border-0 bg-transparent px-2 py-1 text-left font-mono transition-colors ${
                          quickSelectedPlyIndex === whiteIdx ? 'move-active' : 'move-clickable'
                        }`}
                      >
                        <span className="text-text-bright">{white}</span>
                      </button>
                      <button
                        type="button"
                        data-testid={black ? `analysis-variation-move-${blackIdx}` : undefined}
                        aria-current={black && quickSelectedPlyIndex === blackIdx ? 'step' : undefined}
                        onClick={() => black && review.jumpToAnalysisMove(blackIdx)}
                        disabled={!black}
                        className={`rounded border-0 bg-transparent px-2 py-1 text-left font-mono ${
                          black
                            ? quickSelectedPlyIndex === blackIdx ? 'move-active cursor-pointer' : 'move-clickable cursor-pointer'
                            : ''
                        }`}
                      >
                        {black && <span className="text-text-bright">{black}</span>}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <details className="ui-card p-4" data-testid="analysis-quick-import">
              <summary className="ui-tap cursor-pointer text-sm font-semibold text-text-bright">
                {t('analysis.quick.import_toggle')}
              </summary>
              <div className="mt-3">
                <label className="block text-xs text-text-dim">
                  {t('analysis.quick.fen_label')}
                  <input
                    readOnly
                    aria-label={t('analysis.quick.fen_label')}
                    value={currentFen}
                    onFocus={(event) => event.currentTarget.select()}
                    className="ui-input mt-1 w-full font-mono text-xs"
                  />
                </label>
                <button
                  type="button"
                  onClick={onCopyFen}
                  className="ui-btn-secondary mt-2 min-h-11 w-full px-3 py-2 text-sm"
                >
                  {copyFeedback === 'fen' ? t('analysis.copied') : t('analysis.copy_fen')}
                </button>
                {copyFeedback === 'failed' && (
                  <p className="mt-1 text-xs text-danger">{t('analysis.copy_failed')}</p>
                )}
                <div className="mt-3">
                  <AnalysisPgnImport t={t} onImportPgn={onImportPgn} />
                </div>
              </div>
            </details>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
