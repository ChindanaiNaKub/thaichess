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

interface GameOverModalProps {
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
  onClose?: () => void;
  rematchLabel?: string;
  rematchDisabled?: boolean;
  rematchNotice?: string | null;
  /** Quiet Share expand — visible beside Study (not buried under More). */
  moreExtras?: ReactNode;
  /** When Share is expanded, show that path alone (hide Study row). */
  moreExtrasOnly?: boolean;
  /** One-time guest win conversion card, rendered inside the modal on a personal win. */
  conversionCard?: ReactNode;
}

export default function GameOverModal({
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
  onClose,
  rematchLabel,
  rematchDisabled = false,
  rematchNotice = null,
  moreExtras = null,
  moreExtrasOnly = false,
  conversionCard = null,
}: GameOverModalProps) {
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[oklch(0.12_0.02_65_/_0.72)] p-4 animate-fadeIn"
      onClick={onClose}
      data-testid="game-over-modal-scrim"
    >
      <div
        className="relative w-full max-w-sm rounded-2xl border border-surface-hover/80 bg-surface-alt p-6 sm:p-8 animate-slideUp shadow-[0_10px_24px_oklch(0.10_0.02_65_/_0.14)]"
        onClick={e => e.stopPropagation()}
        data-testid="game-over-modal"
      >
        {onClose && (
          <button type="button"
            onClick={onClose}
            className="absolute top-3 right-3 w-8 h-8 flex items-center justify-center rounded-lg text-text-dim hover:text-text-bright hover:bg-surface-hover transition-colors text-lg"
            aria-label={t('common.close')}
          >
            ✕
          </button>
        )}

        <div className="text-center">
          <div className="mb-3">
            <GameOverOutcomeMark outcome={outcome} />
          </div>
          <h2 className={`font-display text-2xl font-bold tracking-tight mb-1 ${
            celebratory ? 'text-gold' : 'text-danger'
          }`}>
            {getGameOverResultLabel(t, winner, playerColor)}
          </h2>
          <p className="text-text-dim text-sm mb-5">{getReasonText()}</p>
          <div className="mb-5 flex flex-col items-center gap-2">
            <span
              data-testid="game-over-rated-chip"
              className={`rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] ${
                rated
                  ? 'border border-primary/25 bg-primary/10 text-primary-light'
                  : 'bg-surface text-text-dim'
              }`}
            >
              {rated ? t('game.rated') : t('game.casual')}
            </span>
            {rated && playerRatingDelta !== null && (
              <p
                data-testid="game-over-rating-delta"
                className={`text-sm font-semibold ${playerRatingDelta >= 0 ? 'text-primary-light' : 'text-danger'}`}
              >
                {t('game.rating_change')} {playerRatingDelta >= 0 ? '+' : ''}{playerRatingDelta}
              </p>
            )}
          </div>

          {conversionCard}

          <div className="flex flex-col gap-2">
            {rematchNotice && (
              <div className="rounded-xl border border-accent/25 bg-accent/10 px-3 py-2 text-center text-sm font-medium text-accent">
                {rematchNotice}
              </div>
            )}
            {/* Peak-end: Rematch owns the climax — tools match GameOverPanel More pattern. */}
            <button
              type="button"
              data-testid="game-over-modal-rematch"
              onClick={onRematch}
              disabled={rematchDisabled}
              className="button-accent-contrast w-full rounded-xl px-6 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60"
            >
              {rematchLabel ?? t('gameover.rematch')}
            </button>
            <div className={secondaryRowClass}>
              <button
                type="button"
                data-testid="game-over-modal-new-game"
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
              <div className="flex flex-col gap-2 border-t border-surface-hover/60 pt-3 text-left" data-testid="game-over-modal-peak-path">
                {moreExtras}
              </div>
            ) : null}
            {hasPeakExtras ? (
              <div
                className="flex flex-col gap-2 border-t border-surface-hover/60 pt-3 text-left"
                data-testid="game-over-modal-peak-secondary"
              >
                {moreExtras}
              </div>
            ) : null}
            {hasReportTools ? (
              <div className="border-t border-surface-hover/60 pt-3 text-left">
                <button
                  type="button"
                  data-testid="game-over-modal-more-toggle"
                  aria-expanded={moreOpen}
                  onClick={() => setMoreOpen((open) => !open)}
                  className="w-full text-center text-xs font-semibold text-text-dim underline-offset-4 transition-colors hover:text-text-bright hover:underline"
                >
                  {moreOpen ? t('game.endgame_hide_tools') : t('game.endgame_more_tools')}
                </button>
                {moreOpen ? (
                  <div className="mt-2 flex flex-col gap-2" data-testid="game-over-modal-more-tools">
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
                      <div className="rounded-xl border border-surface-hover/70 bg-surface px-3 py-2 text-center text-xs text-text-dim">
                        {reportStatusMessage}
                      </div>
                    )}
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
