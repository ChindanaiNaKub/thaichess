import { useMemo, useRef, useState } from 'react';
import { getClassificationColor, type MoveClassification } from '@shared/analysis';
import type { Board as BoardType, GameMode, Move, PieceColor, RatingChangeSummary, ResultReason, TimeControl } from '@shared/types';
import { useGameAnalysis } from '../hooks/useGameAnalysis';
import { getGameModeLabel, getPlayerOutcome, getPlayerOutcomeLabel, getResultReasonLabel, getResultScore, getSideLabel, formatTimeControl } from '../lib/gamePresentation';
import {
  SHARE_CARD_HEIGHT,
  SHARE_CARD_WIDTH,
  buildPostGameShareText,
  downloadShareCardBlob,
  renderShareCardBlob,
  shareShareCardBlob,
} from '../lib/shareCardExport';
import { useTranslation } from '../lib/i18n';
import { useAuth } from '../lib/auth';
import { captureProductEvent } from '../lib/analytics';
import { TOAST_LIFT_CLASS } from '../lib/toastConstants';
import ShareCardExportCanvas, { type GameShareCardData, type ShareCardSummaryStat, type ShareCardVariant } from './ShareCardExportCanvas';

interface PostGameSharePanelProps {
  analysisId?: string | null;
  rulesProfile?: import('@shared/types').MakrukRulesProfile;
  board: BoardType;
  lastMove: Move | null;
  moves: Move[];
  moveCount: number;
  playerColor: PieceColor;
  whitePlayerName: string;
  blackPlayerName: string;
  winner: PieceColor | null;
  resultReason: ResultReason | string | null;
  gameMode: GameMode;
  rated?: boolean;
  timeControl?: TimeControl | null;
  ratingChange?: RatingChangeSummary | null;
  /** Win-climax moment: promote the share action as the primary CTA. */
  promoteShare?: boolean;
}

const PREVIEW_SCALE = 0.21;
const PREVIEW_WIDTH = SHARE_CARD_WIDTH * PREVIEW_SCALE;
const PREVIEW_HEIGHT = SHARE_CARD_HEIGHT * PREVIEW_SCALE;
const PREVIEW_FALLBACK_VARIANT: ShareCardVariant = 'result';

function ShareCardPreview({
  activeVariant,
  cardData,
}: {
  activeVariant: ShareCardVariant;
  cardData: GameShareCardData;
}) {
  return (
    <div className="min-w-0 overflow-hidden rounded-card border border-border bg-surface">
      <div className="flex justify-center overflow-hidden p-3" style={{ height: `${PREVIEW_HEIGHT + 24}px` }}>
        <div
          className="relative shrink overflow-hidden"
          data-testid="share-card-preview-viewport"
          style={{
            width: `${PREVIEW_WIDTH}px`,
            maxWidth: '100%',
            height: `${PREVIEW_HEIGHT}px`,
          }}
        >
          <div
            className="absolute left-1/2 top-0 origin-top"
            style={{
              width: `${SHARE_CARD_WIDTH}px`,
              height: `${SHARE_CARD_HEIGHT}px`,
              transform: `translateX(-50%) scale(${PREVIEW_SCALE})`,
            }}
          >
            <ShareCardExportCanvas variant={activeVariant} data={cardData} />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function PostGameSharePanel({
  analysisId,
  rulesProfile,
  board,
  lastMove,
  moves,
  moveCount,
  playerColor,
  whitePlayerName,
  blackPlayerName,
  winner,
  resultReason,
  gameMode,
  rated = false,
  timeControl = null,
  ratingChange = null,
  promoteShare = false,
}: PostGameSharePanelProps) {
  const { t } = useTranslation();
  const { user, loading: authLoading } = useAuth();
  const exportRef = useRef<HTMLDivElement>(null);
  const [variant, setVariant] = useState<ShareCardVariant>('result');
  const [stylesOpen, setStylesOpen] = useState(false);
  const [actionLabel, setActionLabel] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<'download' | 'share' | null>(null);
  /* Accuracy/Rating analysis only when guest asks for more card styles — peak stays Result-only. */
  const { analysis, analyzing, error } = useGameAnalysis({
    enabled: stylesOpen && moves.length > 0 && Boolean(user) && !authLoading,
    analysisId,
    moves,
    rulesProfile,
  });
  const analysisAuthRequired = stylesOpen && moves.length > 0 && !authLoading && !user;

  const whiteName = whitePlayerName.trim() || t('common.white');
  const blackName = blackPlayerName.trim() || t('common.black');
  const userName = playerColor === 'white' ? whiteName : blackName;
  const opponentName = playerColor === 'white' ? blackName : whiteName;
  const outcome = getPlayerOutcome(winner, playerColor);
  const metadata = useMemo(() => {
    const items = [
      { label: t('sharecard.mode'), value: getGameModeLabel(gameMode, rated, t) },
      typeof timeControl?.initial === 'number'
        ? { label: t('sharecard.time_control'), value: formatTimeControl(timeControl.initial, timeControl.increment) }
        : null,
      moveCount > 0 ? { label: t('sharecard.moves'), value: String(moveCount) } : null,
    ];

    return items.filter(Boolean) as { label: string; value: string }[];
  }, [gameMode, moveCount, rated, t, timeControl]);

  const summaryStats = useMemo<ShareCardSummaryStat[]>(() => {
    if (!analysis) return [];

    const summary = playerColor === 'white' ? analysis.summary.white : analysis.summary.black;
    const preferred: MoveClassification[] = ['brilliant', 'great', 'best', 'excellent', 'good', 'inaccuracy'];

    const stats: ShareCardSummaryStat[] = [];
    for (const classification of preferred) {
      const count = summary[classification];
      if (count > 0) {
        stats.push({
          classification,
          label: t(`analysis.${classification}`),
          count,
          color: getClassificationColor(classification),
        });
      }
    }
    return stats;
  }, [analysis, playerColor, t]);

  const userRatingChange = useMemo(() => {
    if (!ratingChange) return null;

    const before = playerColor === 'white' ? ratingChange.whiteBefore : ratingChange.blackBefore;
    const after = playerColor === 'white' ? ratingChange.whiteAfter : ratingChange.blackAfter;

    return {
      before,
      after,
      delta: after - before,
    };
  }, [playerColor, ratingChange]);

  const cardData = useMemo<GameShareCardData>(() => ({
    outcome,
    outcomeLabel: getPlayerOutcomeLabel(winner, playerColor, t),
    score: getResultScore(winner),
    reasonLabel: getResultReasonLabel(resultReason, t),
    userColor: playerColor,
    userName,
    opponentName,
    whiteName,
    blackName,
    sideLabel: getSideLabel(playerColor, t),
    board,
    lastMove,
    whiteAccuracy: analysis ? Math.round(analysis.whiteAccuracy) : null,
    blackAccuracy: analysis ? Math.round(analysis.blackAccuracy) : null,
    summaryStats,
    ratingChange: userRatingChange,
    metadata,
  }), [
    analysis,
    blackName,
    board,
    lastMove,
    metadata,
    opponentName,
    outcome,
    playerColor,
    resultReason,
    summaryStats,
    t,
    userName,
    userRatingChange,
    whiteName,
    winner,
  ]);

  const canUseAccuracyVariant = Boolean(analysis);
  const canUseRatingVariant = Boolean(userRatingChange);
  const selectedVariantAvailable = variant === 'result'
    || (variant === 'accuracy' && canUseAccuracyVariant)
    || (variant === 'rating' && canUseRatingVariant);
  const activeVariant = selectedVariantAvailable ? variant : PREVIEW_FALLBACK_VARIANT;

  const filename = `${(analysisId ?? `${gameMode}-${moveCount}`).replace(/[^a-z0-9_-]+/gi, '-').toLowerCase()}-${activeVariant}.png`;
  const shareText = buildPostGameShareText(
    `${userName} ${cardData.outcomeLabel.toLowerCase()} ${cardData.score}`,
    analysisId,
  );

  const handleDownload = async () => {
    if (!exportRef.current) return;

    try {
      setBusyAction('download');
      setActionLabel(null);
      const blob = await renderShareCardBlob(exportRef.current);
      downloadShareCardBlob(blob, filename);
      setActionLabel(t('sharecard.download_ready'));
    } catch {
      setActionLabel(t('sharecard.export_failed'));
    } finally {
      setBusyAction(null);
    }
  };

  const handleShare = async () => {
    if (!exportRef.current) return;

    try {
      setBusyAction('share');
      setActionLabel(null);
      const blob = await renderShareCardBlob(exportRef.current);
      const shared = await shareShareCardBlob(blob, filename, 'ThaiChess', shareText);

      if (shared) {
        if (promoteShare) {
          void captureProductEvent('win_share_opened', { gameMode });
        }
        setActionLabel(t('sharecard.share_ready'));
        return;
      }

      downloadShareCardBlob(blob, filename);
      setActionLabel(t('sharecard.download_ready'));
    } catch {
      setActionLabel(t('sharecard.export_failed'));
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div
      data-testid="post-game-share-panel"
      className={`min-w-0 rounded-card border border-border bg-surface-alt/90 p-4 ${TOAST_LIFT_CLASS}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-sm font-semibold text-text-bright">
            {t('sharecard.title')}
          </div>
          <div className="mt-1 text-xs text-text-dim">
            {t('sharecard.desc')}
          </div>
        </div>
        <div
          data-testid="post-game-share-outcome-chip"
          className={`rounded-full px-2 py-1 text-xs font-semibold uppercase tracking-eyebrow ${
            outcome === 'win'
              ? 'border border-gold/25 bg-gold/10 text-gold'
              : outcome === 'loss'
                ? 'bg-danger/10 text-danger'
                : 'bg-surface text-text-dim'
          }`}
        >
          {cardData.outcomeLabel}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          data-testid="post-game-share-styles-toggle"
          aria-expanded={stylesOpen}
          onClick={() => {
            if (stylesOpen) {
              setStylesOpen(false);
              setVariant('result');
              return;
            }
            setStylesOpen(true);
          }}
          className="text-xs font-semibold text-text-dim underline-offset-4 transition-colors hover:text-text-bright hover:underline"
        >
          {stylesOpen ? t('sharecard.hide_styles') : t('sharecard.more_styles')}
        </button>
        <button type="button"
          onClick={handleShare}
          disabled={busyAction !== null}
          data-testid="post-game-share-export"
          className={
            promoteShare
              ? 'button-accent-contrast px-3 py-2 text-sm font-semibold disabled:opacity-60'
              : 'ui-btn-secondary px-3 py-2 text-sm font-semibold disabled:opacity-60'
          }
        >
          {busyAction === 'share' ? t('sharecard.exporting') : t('sharecard.share_image')}
        </button>
      </div>

      {stylesOpen ? (
        <ShareStylesSection
          activeVariant={activeVariant}
          variant={variant}
          cardData={cardData}
          canUseAccuracyVariant={canUseAccuracyVariant}
          canUseRatingVariant={canUseRatingVariant}
          analyzing={analyzing}
          analysisAuthRequired={analysisAuthRequired}
          analysisError={error}
          busyAction={busyAction}
          onSelectVariant={setVariant}
          onDownload={handleDownload}
        />
      ) : null}

      {actionLabel && (
        <div className="mt-3 rounded-control border border-border bg-surface px-3 py-2 text-xs text-text-dim">
          {actionLabel}
        </div>
      )}

      <div className="fixed left-[-200vw] top-0 pointer-events-none" aria-hidden="true">
        <div ref={exportRef}>
          <ShareCardExportCanvas variant={activeVariant} data={cardData} />
        </div>
      </div>
    </div>
  );
}

function ShareStylesSection({
  activeVariant,
  variant,
  cardData,
  canUseAccuracyVariant,
  canUseRatingVariant,
  analyzing,
  analysisAuthRequired,
  analysisError,
  busyAction,
  onSelectVariant,
  onDownload,
}: {
  activeVariant: ShareCardVariant;
  variant: ShareCardVariant;
  cardData: GameShareCardData;
  canUseAccuracyVariant: boolean;
  canUseRatingVariant: boolean;
  analyzing: boolean;
  analysisAuthRequired: boolean;
  analysisError: string | null;
  busyAction: 'download' | 'share' | null;
  onSelectVariant: (variant: ShareCardVariant) => void;
  onDownload: () => void;
}) {
  const { t } = useTranslation();

  return (
    <div className="mt-3 space-y-3 border-t border-border pt-3">
      <div className="flex flex-wrap gap-2" data-testid="post-game-share-styles">
        <VariantButton
          active={activeVariant === 'result'}
          disabled={false}
          label={t('sharecard.variant_result')}
          onClick={() => onSelectVariant('result')}
        />
        <VariantButton
          active={activeVariant === 'accuracy'}
          disabled={!canUseAccuracyVariant}
          label={t('sharecard.variant_accuracy')}
          onClick={() => onSelectVariant('accuracy')}
        />
        <VariantButton
          active={activeVariant === 'rating'}
          disabled={!canUseRatingVariant}
          label={t('sharecard.variant_rating')}
          onClick={() => onSelectVariant('rating')}
        />
      </div>

      <ShareCardPreview activeVariant={activeVariant} cardData={cardData} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-text-dim">
          {variant === 'accuracy' && !canUseAccuracyVariant
            ? analyzing
              ? t('sharecard.accuracy_pending')
              : analysisAuthRequired
                ? t('sharecard.accuracy_sign_in')
                : analysisError
                ? t('sharecard.accuracy_unavailable')
                : t('sharecard.accuracy_pending')
            : variant === 'rating' && !canUseRatingVariant
              ? t('sharecard.rating_unavailable')
              : t('sharecard.export_hint')}
        </div>
        <button type="button"
          onClick={onDownload}
          disabled={busyAction !== null}
          className="rounded-control border border-border bg-surface px-3 py-2 text-sm font-semibold text-text-dim transition-colors hover:bg-surface-hover hover:text-text-bright disabled:opacity-60"
        >
          {busyAction === 'download' ? t('sharecard.exporting') : t('sharecard.download_png')}
        </button>
      </div>
    </div>
  );
}

function VariantButton({
  active,
  disabled,
  label,
  onClick,
}: {
  active: boolean;
  disabled: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button type="button"
      onClick={onClick}
      disabled={disabled}
      className={`rounded-full border px-3 py-1.5 text-xs font-semibold uppercase tracking-eyebrow transition-colors ${
        active
          ? 'ui-choice-selected border-border'
          : 'border-border bg-surface text-text-dim hover:text-text-bright'
      } disabled:cursor-not-allowed disabled:opacity-45`}
    >
      {label}
    </button>
  );
}
