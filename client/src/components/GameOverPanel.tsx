import { useState, type ReactNode } from 'react';
import type { PieceColor, RatingChangeSummary } from '@shared/types';
import { useTranslation } from '../lib/i18n';
import { GameOverOutcomeMark } from './GameOverOutcomeMark';
import {
  getGameOverReasonText,
  getGameOverResultLabel,
  isGameOverCelebratory,
  resolveGameOverOutcome,
} from './gameOverClimax';

interface GameOverPanelProps {
  winner: PieceColor | null;
  reason: string;
  playerColor: PieceColor | null;
  rated?: boolean;
  ratingChange?: RatingChangeSummary | null;
  onRematch: () => void;
  onNewGame: () => void;
  onAnalyze?: () => void;
  onReport?: () => void;
  reportLabel?: string;
  reportDisabled?: boolean;
  reportStatusMessage?: string | null;
  rematchLabel?: string;
  rematchDisabled?: boolean;
  rematchNotice?: string | null;
  /** Share / review expand peers — visible beside Study (not buried under More). */
  moreExtras?: ReactNode;
  /** When Share/Review is expanded, show that path alone (hide Study row). */
  moreExtrasOnly?: boolean;
}

export default function GameOverPanel({
  winner,
  reason,
  playerColor,
  rated = false,
  ratingChange = null,
  onRematch,
  onNewGame,
  onAnalyze,
  onReport,
  reportLabel,
  reportDisabled = false,
  reportStatusMessage = null,
  rematchLabel,
  rematchDisabled = false,
  rematchNotice = null,
  moreExtras = null,
  moreExtrasOnly = false,
}: GameOverPanelProps) {
  const { t } = useTranslation();
  const [moreOpen, setMoreOpen] = useState(false);
  const isDraw = !winner;
  const celebratory = isGameOverCelebratory(winner, playerColor);
  const playerRatingDelta = playerColor === 'white'
    ? ratingChange ? ratingChange.whiteAfter - ratingChange.whiteBefore : null
    : playerColor === 'black'
      ? ratingChange ? ratingChange.blackAfter - ratingChange.blackBefore : null
      : null;
  /* Study CTA is Analyze — no nested Study → Analyze toggle. */
  const hasPeakExtras = !moreExtrasOnly && Boolean(moreExtras);
  const hasStudy = !moreExtrasOnly && Boolean(onAnalyze);
  const hasReportTools = Boolean(onReport || reportStatusMessage);

  const getReasonText = () => getGameOverReasonText(reason, isDraw, t);

  const outcome = resolveGameOverOutcome(winner, playerColor);
  const secondaryRowClass = hasStudy ? 'grid grid-cols-2 gap-2' : 'grid gap-2';

  return (
    <div
      data-testid="game-over-panel"
      className="shrink-0 overflow-hidden rounded-2xl border border-surface-hover/70 bg-surface-alt/85"
    >
      <div className={`px-4 pt-3.5 pb-3 text-center ${
        celebratory ? 'bg-gold/10' : 'bg-danger/10'
      }`}>
        <div className="mb-2 flex justify-center">
          <GameOverOutcomeMark outcome={outcome} size={40} />
        </div>
        <div
          data-testid="game-over-panel-title"
          className={`font-display text-lg font-bold leading-tight tracking-tight ${
            celebratory ? 'text-gold' : 'text-danger'
          }`}
        >
          {getGameOverResultLabel(t, winner, playerColor)}
        </div>
        <div className="mt-1 text-[0.8rem] text-text-dim">
          {getReasonText()}
        </div>
        <div className="mt-2.5 flex items-center justify-center gap-2 text-[0.7rem] uppercase tracking-[0.18em]">
          <span
            data-testid="game-over-rated-chip"
            className={`rounded-full px-2 py-1 ${
              rated
                ? 'border border-primary/25 bg-primary/10 text-primary-light'
                : 'border border-surface-hover/70 bg-surface text-text-dim'
            }`}
          >
            {rated ? t('game.rated') : t('game.casual')}
          </span>
          {rated && playerRatingDelta !== null && (
            <span
              data-testid="game-over-rating-delta"
              className={playerRatingDelta >= 0 ? 'text-primary-light' : 'text-danger'}
            >
              {t('game.rating_change')} {playerRatingDelta >= 0 ? '+' : ''}{playerRatingDelta}
            </span>
          )}
        </div>
      </div>

      <div className="grid gap-1.5 border-t border-surface-hover/60 p-2.5">
        {rematchNotice && (
          <div className="rounded-xl border border-accent/25 bg-accent/10 px-3 py-2 text-center text-[0.7rem] font-medium text-accent">
            {rematchNotice}
          </div>
        )}
        {/* Post-dismiss rail: one Rematch heartbeat — New Game shares a row with Study. */}
        <button
          type="button"
          data-testid="game-over-panel-rematch"
          onClick={onRematch}
          disabled={rematchDisabled}
          className="button-accent-contrast w-full rounded-xl px-3 py-2.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60"
        >
          {rematchLabel ?? t('gameover.rematch')}
        </button>
        <div className={secondaryRowClass}>
          <button
            type="button"
            data-testid="game-over-panel-new-game"
            onClick={onNewGame}
            className="ui-btn-secondary w-full rounded-xl px-3 py-2 text-xs font-semibold"
          >
            {t('common.new_game')}
          </button>
          {hasStudy ? (
            <button
              type="button"
              onClick={onAnalyze}
              data-testid="analyze-game-button"
              className="ui-btn-secondary w-full rounded-xl px-3 py-2 text-xs font-semibold"
            >
              {t('game.endgame_study')}
            </button>
          ) : null}
        </div>
        {moreExtrasOnly ? (
          <div className="grid gap-2 border-t border-surface-hover/60 pt-2" data-testid="game-over-panel-peak-path">
            {moreExtras}
          </div>
        ) : null}
        {hasPeakExtras ? (
          <div
            className="grid gap-2 border-t border-surface-hover/60 pt-2"
            data-testid="game-over-panel-peak-secondary"
          >
            {moreExtras}
          </div>
        ) : null}
        {hasReportTools ? (
          <div className="border-t border-surface-hover/60 pt-2">
            <button
              type="button"
              data-testid="game-over-panel-more-toggle"
              aria-expanded={moreOpen}
              onClick={() => setMoreOpen((open) => !open)}
              className="w-full text-center text-[0.7rem] font-semibold text-text-dim underline-offset-4 transition-colors hover:text-text-bright hover:underline"
            >
              {moreOpen ? t('game.endgame_hide_tools') : t('game.endgame_more_tools')}
            </button>
            {moreOpen ? (
              <div className="mt-2 grid gap-2" data-testid="game-over-panel-more-tools">
                {onReport && (
                  <button
                    type="button"
                    onClick={onReport}
                    disabled={reportDisabled}
                    className="ui-btn-secondary w-full rounded-xl px-3 py-2 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {reportLabel ?? t('fair_play.report_action')}
                  </button>
                )}
                {reportStatusMessage && (
                  <div className="rounded-xl border border-surface-hover/70 bg-surface px-3 py-2 text-center text-[0.7rem] text-text-dim">
                    {reportStatusMessage}
                  </div>
                )}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
