import { useState, type Ref } from 'react';
import type { PieceColor } from '@shared/types';
import {
  GameAnalysis, AnalyzedMove, AnalysisProgress,
  getClassificationColor,
} from '@shared/analysis';
import { ClassificationIcon } from './ReviewOrnaments';
import type { PositionAnalysisResult } from '@shared/engineAdapter';
import GameReviewReport from './GameReviewReport';
import { CompactEnginePanel } from './analysis/CompactEnginePanel';
import { VariationLine } from './analysis/VariationLine';
import { type MovePair, type TranslateFn } from './analysisPageHelpers';
import type { usePostGameReview } from '../hooks/usePostGameReview';
import type { GameAnalysisData } from '../queries/analysis';

type ReviewControls = ReturnType<typeof usePostGameReview>;

type AnalysisGameSidePanelProps = {
  t: TranslateFn;
  reviewT: TranslateFn;
  review: ReviewControls;
  gameData: GameAnalysisData;
  analysis: GameAnalysis | null;
  analyzing: boolean;
  gameAnalysisError: string | null;
  progress: AnalysisProgress | null;
  viewAs: PieceColor;
  showBestMove: boolean;
  currentPlyIndex: number;
  activeMainLineMoveIndex: number | null;
  branchAnchorMoveIndex: number | null;
  currentEval: number;
  currentMate: number | null;
  currentWinningChances: { white: number; black: number };
  currentBestMoveText: string;
  currentPositionAnalysis: PositionAnalysisResult | null;
  currentPositionAnalyzing: boolean;
  currentEngineError: string | null;
  currentAnalyzedMove: AnalyzedMove | null;
  reviewIsProvisional: boolean;
  analysisElapsedSeconds: number;
  movePairs: MovePair[];
  scrollRef: Ref<HTMLDivElement>;
  sidePanelRef: Ref<HTMLDivElement>;
  onShowBestMoveChange: (show: boolean) => void;
  onMoveClick: (index: number) => void;
  onNavigateToStart: () => void;
  onNavigateBackward: () => void;
  onNavigateForward: () => void;
  onNavigateToEnd: () => void;
  onCopyPgn: () => void;
  onCopyFen: () => void;
  copyFeedback: 'fen' | 'pgn' | 'failed' | null;
};

export function AnalysisGameSidePanel({
  t,
  reviewT,
  review,
  gameData,
  analysis,
  analyzing,
  gameAnalysisError,
  progress,
  viewAs,
  showBestMove,
  currentPlyIndex,
  activeMainLineMoveIndex,
  branchAnchorMoveIndex,
  currentEval,
  currentMate,
  currentWinningChances,
  currentBestMoveText,
  currentPositionAnalysis,
  currentPositionAnalyzing,
  currentEngineError,
  currentAnalyzedMove,
  reviewIsProvisional,
  analysisElapsedSeconds,
  movePairs,
  scrollRef,
  sidePanelRef,
  onShowBestMoveChange,
  onMoveClick,
  onNavigateToStart,
  onNavigateBackward,
  onNavigateForward,
  onNavigateToEnd,
  onCopyPgn,
  onCopyFen,
  copyFeedback,
}: AnalysisGameSidePanelProps) {
  const [engineOpen, setEngineOpen] = useState(false);
  const hasReview = analyzing || Boolean(analysis) || Boolean(gameAnalysisError);
  const analysisVariationsByRoot = new Map(
    review.analysisVariations.map((variation) => [variation.rootMoveIndex, variation.line]),
  );

  const renderVariationLine = (rootMoveIndex: number) => {
    const analysisLine = analysisVariationsByRoot.get(rootMoveIndex);
    if (!analysisLine) return null;

    const isActiveVariation = review.mode === 'analysis' && review.analysisRootMoveIndex === rootMoveIndex;

    return (
      <div key={`variation-${rootMoveIndex}`} className="col-span-3 pb-1">
        <VariationLine
          rootMoveIndex={rootMoveIndex}
          analysisLine={analysisLine}
          selectedMoveIndex={isActiveVariation ? review.selectedAnalysisMoveIndex : -1}
          onSelectMove={(moveIndex) => review.jumpToAnalysisVariationMove(rootMoveIndex, moveIndex)}
          t={reviewT}
        />
      </div>
    );
  };

  return (
    <div ref={sidePanelRef} className="flex min-w-0 flex-col gap-2 w-full max-w-[760px] lg:h-[calc(100dvh-6rem)] lg:self-start lg:sticky lg:top-4 lg:overflow-y-auto lg:pr-1">
      {hasReview ? (
        <div className="shrink-0" data-testid="analysis-game-review-report">
          <GameReviewReport
            analysis={analysis}
            analyzing={analyzing}
            progress={progress}
            error={gameAnalysisError}
            selectedMoveIndex={currentPlyIndex}
            playerColor={viewAs}
            whitePlayerName={gameData.whiteName || t('common.white')}
            blackPlayerName={gameData.blackName || t('common.black')}
            result={gameData.result}
            finishedAt={gameData.finishedAt}
            onSelectMove={onMoveClick}
            variant="compact"
          />
        </div>
      ) : null}
      <div className="flex shrink-0 flex-col rounded-card border border-border bg-surface overflow-hidden shadow-raised">
        <div className="shrink-0 px-3 py-2 border-b border-border flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <h3 className="text-sm font-semibold text-text-bright">{t('moves.title')}</h3>
              {review.mode === 'analysis' && (
                <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[0.625rem] font-semibold uppercase tracking-eyebrow text-primary-light">
                  {reviewT('review.analysis_branch')}
                </span>
              )}
          </div>
          <div className="flex items-center gap-1.5">
            {analysis && (
              <label className="flex items-center gap-1.5 text-micro text-text cursor-pointer whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={showBestMove}
                  onChange={e => onShowBestMoveChange(e.target.checked)}
                  className="w-3.5 h-3.5 rounded accent-primary"
                />
                {t('analysis.show_best')}
              </label>
            )}
            <div className="hidden sm:flex items-center gap-1">
              <button type="button"
                onClick={onNavigateToStart}
                className="px-2.5 py-1 text-xs rounded bg-surface-alt hover:bg-surface-hover text-text-dim hover:text-text-bright border border-border transition-colors"
              
                aria-label={t('moves.first_position')}
              >
                ⏮
              </button>
              <button type="button"
                onClick={onNavigateBackward}
                className="px-2.5 py-1 text-xs rounded bg-surface-alt hover:bg-surface-hover text-text-dim hover:text-text-bright border border-border transition-colors"
              
                aria-label={t('moves.previous_move')}
              >
                ◀
              </button>
              <button type="button"
                onClick={onNavigateForward}
                className="px-2.5 py-1 text-xs rounded bg-surface-alt hover:bg-surface-hover text-text-dim hover:text-text-bright border border-border transition-colors"
              
                aria-label={t('moves.next_move')}
              >
                ▶
              </button>
              <button type="button"
                onClick={onNavigateToEnd}
                className="px-2.5 py-1 text-xs rounded bg-surface-alt hover:bg-surface-hover text-text-dim hover:text-text-bright border border-border transition-colors"
              
                aria-label={t('moves.last_move')}
              >
                ⏭
              </button>
            </div>
          </div>
        </div>
        <div
          ref={scrollRef}
          data-testid="analysis-move-list"
          className={`${hasReview ? 'max-h-[100px] min-h-0' : 'max-h-[460px] min-h-[12rem]'} overflow-y-auto p-1.5`}
        >
          {movePairs.length === 0 ? (
            <div className="text-text-dim text-sm text-center py-4">{t('moves.empty')}</div>
          ) : (
            <div className="grid grid-cols-[auto_1fr_1fr] gap-x-2 text-base leading-6">
              {renderVariationLine(-1)}
              {movePairs.map(({ num, white, black, whiteIdx, blackIdx, whiteClass, blackClass }, pairIndex) => (
                <div key={num} className="contents">
                  <span className="text-text px-2 py-1 text-right">{num}.</span>
                  <button
                    type="button"
                    data-testid={`analysis-main-move-${whiteIdx}`}
                    data-analysis-active-move={activeMainLineMoveIndex === whiteIdx ? 'true' : undefined}
                    aria-current={activeMainLineMoveIndex === whiteIdx ? 'step' : undefined}
                    className={`bg-transparent border-0 text-left px-2 py-1 font-mono rounded cursor-pointer transition-colors ${
                      activeMainLineMoveIndex === whiteIdx
                        ? 'move-active shadow-[inset_0_0_0_1px_rgba(134,204,99,0.2)]'
                        : branchAnchorMoveIndex === whiteIdx
                          ? 'move-clickable bg-primary/10 shadow-[inset_0_0_0_1px_rgba(134,204,99,0.16)]'
                          : 'move-clickable'
                    }`}
                    onClick={() => onMoveClick(whiteIdx)}
                  >
                    <span className="text-text-bright">{white}</span>
                    {whiteClass && (
                      <span
                        className="ml-0.5 inline-flex translate-y-px items-center"
                        style={{ color: getClassificationColor(whiteClass) }}
                      >
                        <ClassificationIcon classification={whiteClass} className="h-3.5 w-3.5" />
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    data-testid={black ? `analysis-main-move-${blackIdx}` : undefined}
                    data-analysis-active-move={activeMainLineMoveIndex === blackIdx ? 'true' : undefined}
                    aria-current={activeMainLineMoveIndex === blackIdx ? 'step' : undefined}
                    className={`bg-transparent border-0 text-left px-2 py-1 font-mono rounded ${
                      black
                        ? activeMainLineMoveIndex === blackIdx
                          ? 'move-active cursor-pointer shadow-[inset_0_0_0_1px_rgba(134,204,99,0.2)]'
                          : branchAnchorMoveIndex === blackIdx
                            ? 'move-clickable cursor-pointer bg-primary/10 shadow-[inset_0_0_0_1px_rgba(134,204,99,0.16)]'
                            : 'move-clickable cursor-pointer'
                        : ''
                    }`}
                    onClick={() => black && onMoveClick(blackIdx)}
                    disabled={!black}
                  >
                    {black && (
                      <>
                        <span className="text-text-bright">{black}</span>
                        {blackClass && (
                          <span
                            className="ml-0.5 inline-flex translate-y-px items-center"
                            style={{ color: getClassificationColor(blackClass) }}
                          >
                            <ClassificationIcon classification={blackClass} className="h-3.5 w-3.5" />
                          </span>
                        )}
                      </>
                    )}
                  </button>
                  {review.analysisVariations.flatMap((variation) => (
                      variation.rootMoveIndex >= 0 && Math.floor(variation.rootMoveIndex / 2) === pairIndex
                        ? [renderVariationLine(variation.rootMoveIndex)]
                        : []
                    ))}
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="shrink-0 border-t border-border px-2.5 py-2 flex flex-wrap items-center gap-2">
          {review.mode === 'analysis' ? (
            <>
              <button type="button"
                onClick={review.returnToMainLine}
                className="rounded-control border border-border bg-surface-alt px-3 py-1.5 text-xs font-semibold text-text-bright transition-colors hover:bg-surface-hover"
              >
                {reviewT('review.return_to_game')}
              </button>
              <button type="button"
                onClick={review.resetAnalysis}
                disabled={!review.canResetAnalysis}
                className="rounded-control border border-primary/25 bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary-light transition-colors hover:bg-primary/15 disabled:opacity-50"
              >
                {reviewT('review.reset_variation')}
              </button>
            </>
          ) : (
            <button type="button"
              onClick={review.enterAnalysis}
              disabled={!review.canEnterAnalysis}
              data-testid="analysis-enter-analysis"
              className="rounded-control bg-primary px-3 py-1.5 text-xs font-semibold text-on-action transition-colors hover:bg-primary-light disabled:opacity-50"
            >
              {reviewT('review.enter_analysis')}
            </button>
          )}
        </div>
        <div
          className="flex shrink-0 flex-wrap items-center gap-2 border-t border-border px-2.5 py-2"
          data-testid="analysis-transfer"
        >
          <button
            type="button"
            onClick={onCopyPgn}
            className="rounded-control border border-border bg-surface-alt px-3 py-1.5 text-xs font-semibold text-text-bright transition-colors hover:bg-surface-hover"
          >
            {copyFeedback === 'pgn' ? t('analysis.copied') : t('analysis.copy_pgn')}
          </button>
          <button
            type="button"
            onClick={onCopyFen}
            className="rounded-control border border-border bg-surface-alt px-3 py-1.5 text-xs font-semibold text-text-bright transition-colors hover:bg-surface-hover"
          >
            {copyFeedback === 'fen' ? t('analysis.copied') : t('analysis.copy_fen')}
          </button>
          {copyFeedback === 'failed' && (
            <span className="text-xs text-danger">{t('analysis.copy_failed')}</span>
          )}
        </div>
      </div>

      <button
        type="button"
        data-testid="analysis-engine-toggle"
        aria-expanded={engineOpen}
        onClick={() => setEngineOpen((open) => !open)}
        className="flex w-full shrink-0 items-center justify-between rounded-card border border-border bg-surface-alt/40 px-3 py-2 text-micro font-semibold text-text-dim transition-colors hover:border-border hover:bg-surface-hover/30 hover:text-text-bright"
      >
        <span>{reviewT('review.engine')}</span>
        <span aria-hidden="true" className={`transition-transform ${engineOpen ? 'rotate-180' : ''}`}>⌄</span>
      </button>

      {engineOpen ? (
        <div className="shrink-0">
          <CompactEnginePanel
            currentPlyIndex={currentPlyIndex}
            moveCount={gameData.moves.length}
            currentEval={currentEval}
            currentMate={currentMate}
            winningChances={currentWinningChances}
            turn={review.currentState.turn}
            bestMoveText={currentBestMoveText}
            principalVariation={currentPositionAnalysis?.principalVariation ?? []}
            analyzing={currentPositionAnalyzing}
            error={currentEngineError || gameAnalysisError}
            reviewMode={review.mode}
            currentAnalyzedMove={currentAnalyzedMove}
            reviewIsProvisional={reviewIsProvisional}
            analyzingGame={analyzing}
            progress={progress}
            analysisElapsedSeconds={analysisElapsedSeconds}
            t={t}
            reviewT={reviewT}
          />
        </div>
      ) : null}
    </div>
  );
}
