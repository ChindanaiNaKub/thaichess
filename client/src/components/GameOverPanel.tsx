import { useEffect, useRef, useState } from 'react';
import { useTranslation } from '../lib/i18n';
import { useQualifyDailyActivity } from '../lib/dailyStreak';
import { GameOverOutcomeMark } from './GameOverOutcomeMark';
import { JellySparkles } from './jelly/jelly-icons';
import {
  getGameOverReasonText,
  getGameOverResultLabel,
  isGameOverCelebratory,
  resolveGameOverOutcome,
} from './gameOverClimax';

import type { GameOverModalProps } from './GameOverModal';

export type GameOverPanelProps = Omit<GameOverModalProps, 'onClose' | 'conversionCard'>;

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
  const qualifyDailyActivity = useQualifyDailyActivity();
  const qualifiedRef = useRef(false);
  const [moreOpen, setMoreOpen] = useState(false);

  useEffect(() => {
    if (qualifiedRef.current) return;
    qualifiedRef.current = true;
    void qualifyDailyActivity('game');
  }, [qualifyDailyActivity]);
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
      className="shrink-0 overflow-hidden rounded-card border border-border bg-surface-alt"
    >
      <div className={`px-4 pt-3.5 pb-3 text-center ${
        celebratory ? 'bg-gold/10' : 'bg-danger/10'
      }`}>
        <div className="mb-2">
          <GameOverOutcomeMark outcome={outcome} size={40} />
        </div>
        <div
          data-testid="game-over-panel-title"
          className={`flex items-center justify-center gap-1.5 font-display text-lg font-bold tracking-tight mb-0.5 ${
            celebratory ? 'text-gold' : 'text-danger'
          }`}
        >
          {celebratory && <JellySparkles size={18} className="jelly-bounce" />}
          {getGameOverResultLabel(t, winner, playerColor)}
        </div>
        <div className="text-xs text-text-dim">
          {getReasonText()}
        </div>
        <div className="mt-2.5 flex items-center justify-center gap-2 text-xs uppercase tracking-eyebrow">
          <span
            data-testid="game-over-rated-chip"
            className={`rounded-full px-2 py-1 ${
              rated
                ? 'border border-primary/25 bg-primary/10 text-primary-light'
                : 'bg-surface text-text-dim'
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

      <div className="grid gap-1.5 border-t border-border p-2.5">
        {rematchNotice && (
          <div className="rounded-control border border-accent/25 bg-accent/10 px-3 py-2 text-center text-micro font-medium text-accent">
            {rematchNotice}
          </div>
        )}
        {/* Post-dismiss rail: one Rematch heartbeat — New Game shares a row with Study. */}
        <button
          type="button"
          data-testid="game-over-panel-rematch"
          onClick={onRematch}
          disabled={rematchDisabled}
          className="button-accent-contrast w-full px-3 py-2.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60"
        >
          {rematchLabel ?? t('gameover.rematch')}
        </button>
        <div className={secondaryRowClass}>
          <button
            type="button"
            data-testid="game-over-panel-new-game"
            onClick={onNewGame}
            className="ui-btn-secondary w-full px-3 text-xs font-semibold"
          >
            {t('common.new_game')}
          </button>
          {hasStudy ? (
            <button
              type="button"
              onClick={onAnalyze}
              data-testid="analyze-game-button"
              className="ui-btn-secondary w-full px-3 text-xs font-semibold"
            >
              {t('game.endgame_study')}
            </button>
          ) : null}
        </div>
        {moreExtrasOnly ? (
          <div className="grid gap-2 border-t border-border pt-2" data-testid="game-over-panel-peak-path">
            {moreExtras}
          </div>
        ) : null}
        {hasPeakExtras ? (
          <div
            className="grid gap-2 border-t border-border pt-2"
            data-testid="game-over-panel-peak-secondary"
          >
            {moreExtras}
          </div>
        ) : null}
        {hasReportTools ? (
          <div className="border-t border-border pt-2">
            <button
              type="button"
              data-testid="game-over-panel-more-toggle"
              aria-expanded={moreOpen}
              onClick={() => setMoreOpen((open) => !open)}
              className="w-full text-center text-xs font-semibold text-text-dim underline-offset-4 transition-colors hover:text-text-bright hover:underline"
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
                    className="ui-btn-secondary w-full px-3 text-xs font-semibold disabled:cursor-not-allowed"
                  >
                    {reportLabel ?? t('fair_play.report_action')}
                  </button>
                )}
                {reportStatusMessage && (
                  <div className="rounded-control border border-border bg-surface px-3 py-2 text-center text-micro text-text-dim">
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
