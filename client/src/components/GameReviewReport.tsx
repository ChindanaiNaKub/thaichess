import { useId, useState } from 'react';
import {
  centipawnToWinPercent,
  formatEval,
  getClassificationColor,
  type AnalysisProgress,
  type GameAnalysis,
} from '@shared/analysis';
import { formatPlayedMove, posToAlgebraic } from '@shared/engine';
import type { PieceColor } from '@shared/types';
import { useCurrentLanguage, useTranslation } from '../lib/i18n';
import { localizeMoveNotation } from '../lib/boardNotation';
import {
  formatMoveLabel,
  getAccuracyBand,
  getKeyMoments,
  getReviewQualityRows,
  getReviewSummary,
  getSideMoveCount,
  getWinChanceDelta,
  type ReviewMoment,
  type ReviewOutcome,
  type ReviewSummary,
} from '../lib/gameReview';
import PieceSVG from './PieceSVG';
import {
  KanokCorner,
  LotusDivider,
  PlayerCrest,
  QualitySeal,
  SectionHeading,
} from './ReviewOrnaments';

interface GameReviewReportProps {
  analysis: GameAnalysis | null;
  analyzing: boolean;
  progress: AnalysisProgress | null;
  error: string | null;
  selectedMoveIndex: number;
  playerColor: PieceColor | null;
  whitePlayerName: string;
  blackPlayerName: string;
  result?: string | null;
  finishedAt?: number | null;
  onSelectMove: (moveIndex: number) => void;
  variant?: 'full' | 'compact';
}

function getReviewOutcome(result: string | null | undefined, playerColor: PieceColor | null): ReviewOutcome {
  if (!result || !playerColor) return null;
  const normalized = result.toLowerCase();
  if (normalized === 'draw' || normalized === '1/2-1/2') return 'draw';
  if (normalized === 'white' || normalized === '1-0') return playerColor === 'white' ? 'win' : 'loss';
  if (normalized === 'black' || normalized === '0-1') return playerColor === 'black' ? 'win' : 'loss';
  return null;
}

function formatResultScore(result: string | null | undefined): string | null {
  if (!result) return null;
  const normalized = result.toLowerCase();
  if (normalized === 'white' || normalized === '1-0') return '1-0';
  if (normalized === 'black' || normalized === '0-1') return '0-1';
  if (normalized === 'draw' || normalized === '1/2-1/2') return '1/2-1/2';
  return null;
}

function formatOpeningMoves(analysis: GameAnalysis, lang: string): string {
  return analysis.moves
    .slice(0, 4)
    .map((move) => localizeMoveNotation(formatPlayedMove(move.move), lang))
    .join(' ');
}

const WHITE_ACCENT = '#e4cf9a';
const BLACK_ACCENT = '#79b69d';
const GOLD = '#c7a85b';
const CLOTH_NOISE =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

function sideLabel(side: PieceColor, whiteName: string, blackName: string): string {
  return side === 'white' ? whiteName : blackName;
}

function formatSignedPercent(value: number): string {
  return `${value > 0 ? '+' : ''}${value}%`;
}

function getSummaryCopy(summary: ReviewSummary): { headlineKey: string; bodyKey: string } {
  switch (summary.kind) {
    case 'highlight':
      return { headlineKey: 'review.coach_highlight_headline', bodyKey: 'review.coach_highlight_body' };
    case 'turning_point':
      return { headlineKey: 'review.coach_mistake_headline', bodyKey: 'review.coach_mistake_body' };
    case 'opponent_gift':
      return { headlineKey: 'review.coach_opponent_headline', bodyKey: 'review.coach_opponent_body' };
    case 'swing':
      return { headlineKey: 'review.coach_swing_headline', bodyKey: 'review.coach_swing_body' };
    case 'loss':
      return {
        headlineKey: 'review.coach_loss_headline',
        bodyKey: summary.moveIndex === null ? 'review.coach_loss_body' : 'review.coach_loss_body_move',
      };
    case 'empty':
      return { headlineKey: 'review.coach_clean_headline', bodyKey: 'review.coach_empty' };
    case 'clean':
    default:
      return { headlineKey: 'review.coach_clean_headline', bodyKey: 'review.coach_clean_body' };
  }
}

function getSummaryBody(
  t: (key: string, params?: Record<string, string | number>) => string,
  summary: ReviewSummary,
  bodyKey: string,
): string {
  if (bodyKey === 'review.coach_empty' || bodyKey === 'review.coach_loss_body') {
    return t(bodyKey);
  }
  return t(bodyKey, {
    move: summary.moveIndex === null ? '' : formatMoveLabel(summary.moveIndex),
    label: summary.classification ? t(`analysis.${summary.classification}`) : '',
  });
}

function smoothPath(points: { x: number; y: number }[]): string {
  return points
    .map((point, index) => {
      if (index === 0) return `M ${point.x} ${point.y}`;
      const previous = points[index - 1];
      const controlX = (previous.x + point.x) / 2;
      return `C ${controlX} ${previous.y}, ${controlX} ${point.y}, ${point.x} ${point.y}`;
    })
    .join(' ');
}

function AccuracySide({
  name,
  side,
  accuracy,
  moveCount,
  isPlayer,
}: {
  name: string;
  side: PieceColor;
  accuracy: number;
  moveCount: number;
  isPlayer: boolean;
}) {
  const { t } = useTranslation();
  const isBlack = side === 'black';
  const accent = side === 'white' ? WHITE_ACCENT : BLACK_ACCENT;
  const hasMoves = moveCount > 0;
  const value = hasMoves ? Math.round(accuracy) : null;
  const band = hasMoves ? getAccuracyBand(accuracy) : null;

  return (
    <div
      data-testid={`review-accuracy-${side}`}
      className={`flex min-w-0 flex-col ${isBlack ? 'items-end text-right' : 'items-start text-left'}`}
    >
      <div className={`flex min-w-0 items-center gap-2 ${isBlack ? 'flex-row-reverse' : ''}`}>
        <PlayerCrest name={name} side={side} isPlayer={isPlayer} size={44} />
        <div className={`min-w-0 ${isBlack ? 'text-right' : ''}`}>
          <div className="max-w-[132px] truncate text-xs font-semibold text-text-bright">{name}</div>
          <div className="mt-0.5 text-[0.5rem] font-semibold uppercase tracking-eyebrow text-text-dim">
            {t(isBlack ? 'common.black' : 'common.white')}
            {isPlayer ? (
              <span className="ml-1.5 text-accent-text">· {t('game.you_label')}</span>
            ) : null}
          </div>
        </div>
      </div>

      <div className="mt-2.5 text-[0.5rem] font-semibold uppercase tracking-[0.22em] text-text-dim">
        {t('sharecard.variant_accuracy')}
      </div>
      <div className="mt-0.5 flex items-baseline gap-1">
        <span
          className="font-display text-[2.85rem] font-bold leading-none tracking-[-0.05em] text-text-bright tabular-nums"
          style={{ textShadow: `0 10px 28px ${accent}1f` }}
        >
          {value ?? '—'}
        </span>
        <span className="text-micro font-semibold text-text-dim">%</span>
      </div>

      <div className={`mt-1 flex items-center gap-2 ${isBlack ? 'justify-end' : ''}`}>
        <span aria-hidden="true" className="h-px w-4" style={{ backgroundColor: `${accent}88` }} />
        <span
          className="font-display text-[0.5625rem] font-semibold uppercase tracking-[0.17em]"
          style={{ color: accent }}
        >
          {band ? t(`review.band_${band}`) : '—'}
        </span>
      </div>

      <div
        className={`mt-2.5 h-[3px] w-full max-w-[154px] overflow-hidden rounded-full bg-surface-hover/70 ${
          isBlack ? 'ml-auto' : ''
        }`}
      >
        <div
          className="h-full rounded-full transition-[width] duration-700"
          style={{
            width: `${value ?? 0}%`,
            background: `linear-gradient(90deg, ${accent}55, ${accent})`,
          }}
        />
      </div>
    </div>
  );
}

function ReviewHero({
  analysis,
  playerColor,
  whitePlayerName,
  blackPlayerName,
  result,
  finishedAt,
}: {
  analysis: GameAnalysis;
  playerColor: PieceColor | null;
  whitePlayerName: string;
  blackPlayerName: string;
  result?: string | null;
  finishedAt?: number | null;
}) {
  const { t, lang } = useTranslation();
  const score = formatResultScore(result);
  const dateLabel = finishedAt
    ? new Date(finishedAt * 1000).toLocaleDateString(lang === 'th' ? 'th-TH' : 'en-US')
    : null;
  const openingMoves = formatOpeningMoves(analysis, lang);

  return (
    <div
      className="relative overflow-hidden rounded-panel border border-gold/25 bg-[oklch(0.2_0.026_60)] px-4 pb-4 pt-4"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.16] mix-blend-soft-light"
        style={{ backgroundImage: CLOTH_NOISE, backgroundSize: '160px 160px' }}
      />
      <PieceSVG
        type="M"
        color="white"
        className="pointer-events-none absolute -right-10 -top-12 h-56 w-56 rotate-12 opacity-[0.09]"
      />
      <KanokCorner className="left-0 top-0 h-[68px] w-[68px] text-gold/60" />
      <KanokCorner className="bottom-0 right-0 h-[86px] w-[86px] text-gold/35" mirrored />

      <div className="relative">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rotate-45 border border-gold/80 bg-gold/35"
            />
            <span className="font-display text-[0.625rem] font-semibold uppercase tracking-[0.26em] text-gold">
              {t('game.show_review')}
            </span>
          </div>
          <span className="font-display text-[0.5625rem] uppercase tracking-eyebrow text-text-dim">
            {analysis.moves.length} {t('sharecard.moves')}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-[minmax(0,1fr)_40px_minmax(0,1fr)] items-start gap-1.5">
          <AccuracySide
            name={whitePlayerName}
            side="white"
            accuracy={analysis.whiteAccuracy}
            moveCount={getSideMoveCount(analysis, 'white')}
            isPlayer={playerColor === 'white'}
          />

          <div className="flex flex-col items-center gap-2 pt-1 text-gold/70">
            <span aria-hidden="true" className="h-5 w-px bg-gradient-to-b from-transparent to-gold/35" />
            <span className="relative flex h-9 w-9 items-center justify-center rounded-full border border-gold/30 bg-gold/[0.07] shadow-[0_0_24px_rgba(199,168,91,0.12)]">
              <PieceSVG type="M" color="white" className="h-6 w-6" />
            </span>
            <span className="font-display text-[0.5rem] font-semibold tracking-[0.22em] text-text-dim">VS</span>
            <span aria-hidden="true" className="h-5 w-px bg-gradient-to-t from-transparent to-gold/35" />
          </div>

          <AccuracySide
            name={blackPlayerName}
            side="black"
            accuracy={analysis.blackAccuracy}
            moveCount={getSideMoveCount(analysis, 'black')}
            isPlayer={playerColor === 'black'}
          />
        </div>

        <LotusDivider className="mt-4" />

        {(score || dateLabel || openingMoves) ? (
          <div data-testid="review-game-meta" className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[10px] text-text-dim">
            <span className="font-semibold text-text-bright">{score ?? ''}</span>
            {dateLabel ? <span>{dateLabel}</span> : null}
            {openingMoves ? <span className="truncate">1. {openingMoves}</span> : null}
          </div>
        ) : null}

        <div className="mt-2.5 flex items-center justify-between gap-2 text-[0.5625rem] text-text-dim">
          <span className="font-display uppercase tracking-[0.16em]">Makruk · {t('review.engine')}</span>
          <span>{analysis.engine?.confidence === 'provisional' ? t('analysis.provisional_title') : t('analysis.engine_title')}</span>
        </div>
      </div>
    </div>
  );
}

function CompactReviewHero({
  analysis,
  summary,
  playerColor,
  whitePlayerName,
  blackPlayerName,
  result,
  finishedAt,
}: {
  analysis: GameAnalysis;
  summary: ReviewSummary;
  playerColor: PieceColor | null;
  whitePlayerName: string;
  blackPlayerName: string;
  result?: string | null;
  finishedAt?: number | null;
}) {
  const { t, lang } = useTranslation();
  const score = formatResultScore(result);
  const dateLabel = finishedAt
    ? new Date(finishedAt * 1000).toLocaleDateString(lang === 'th' ? 'th-TH' : 'en-US')
    : null;
  const openingMoves = formatOpeningMoves(analysis, lang);
  const { headlineKey, bodyKey } = getSummaryCopy(summary);
  const whiteMoves = getSideMoveCount(analysis, 'white');
  const blackMoves = getSideMoveCount(analysis, 'black');

  const renderSide = (side: PieceColor) => {
    const isBlack = side === 'black';
    const name = side === 'white' ? whitePlayerName : blackPlayerName;
    const accuracy = side === 'white' ? analysis.whiteAccuracy : analysis.blackAccuracy;
    const moveCount = side === 'white' ? whiteMoves : blackMoves;
    const accent = side === 'white' ? WHITE_ACCENT : BLACK_ACCENT;

    return (
      <div className={`flex min-w-0 items-center gap-2 ${isBlack ? 'flex-row-reverse text-right' : ''}`}>
        <PlayerCrest name={name} side={side} isPlayer={playerColor === side} size={38} />
        <div className={`min-w-0 ${isBlack ? 'text-right' : ''}`}>
          <div className="max-w-[132px] truncate text-[12px] font-semibold text-text">{name}</div>
          <div className="mt-0.5 flex items-baseline gap-1">
            <span
              className="font-display text-[30px] font-bold leading-none text-text-bright tabular-nums"
              style={{ textShadow: `0 8px 22px ${accent}22` }}
            >
              {moveCount > 0 ? Math.round(accuracy) : '—'}
            </span>
            <span className="text-micro font-semibold text-text/70">%</span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div
      data-testid="review-compact-hero"
      className="relative overflow-hidden rounded-panel border border-gold/25 bg-[oklch(0.2_0.026_60)]"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.14] mix-blend-soft-light"
        style={{ backgroundImage: CLOTH_NOISE, backgroundSize: '160px 160px' }}
      />
      <PieceSVG
        type="M"
        color="white"
        className="pointer-events-none absolute -right-8 -top-9 h-40 w-40 rotate-12 opacity-[0.08]"
      />
      <KanokCorner className="right-0 top-0 h-12 w-12 text-gold/35" mirrored />

      <div className="relative">
        <div className="flex items-center justify-between gap-2 px-3.5 pt-2">
          <div className="flex items-center gap-2">
            <span aria-hidden="true" className="h-1.5 w-1.5 rotate-45 bg-gold" />
            <span className="font-display text-[0.625rem] font-semibold uppercase tracking-[0.22em] text-gold">
              {t('game.show_review')}
            </span>
          </div>
          <span className="font-display text-[0.5625rem] uppercase tracking-[0.16em] text-text/60">
            {analysis.engine?.confidence === 'provisional' ? t('analysis.provisional_title') : t('review.engine')}
          </span>
        </div>

        {(score || dateLabel || openingMoves) ? (
          <div data-testid="review-game-meta" className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 px-3.5 text-[9px] text-text/60">
            {score ? <span className="font-semibold text-text/80">{score}</span> : null}
            {dateLabel ? <span>{dateLabel}</span> : null}
            {openingMoves ? <span className="truncate">{openingMoves}</span> : null}
          </div>
        ) : null}

        <div className="mt-1.5 grid grid-cols-[minmax(0,1fr)_28px_minmax(0,1fr)] items-center gap-2 px-3.5">
          {renderSide('white')}
          <span className="mx-auto flex h-7 w-7 items-center justify-center rounded-full border border-gold/25 bg-gold/[0.06]">
            <PieceSVG type="M" color="white" className="h-4 w-4" />
          </span>
          {renderSide('black')}
        </div>

        <div className="mt-2 flex items-start gap-2 border-t border-gold/15 px-3.5 py-2">
          <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-gold/40 bg-gold/10">
            <PieceSVG type="N" color="white" className="h-5 w-5" />
          </span>
          <div className="relative min-w-0 rounded-[12px] rounded-tl-[4px] bg-[#f3ead6] px-2.5 py-1.5 text-[#2a2118] shadow-[0_1px_0_rgba(0,0,0,0.3)]">
            <p className="text-[12px] leading-[1.5]">
              <strong className="font-bold">{t(headlineKey)}.</strong>{' '}
              {getSummaryBody(t, summary, bodyKey)}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function SelectedMoveInsight({
  move,
  whitePlayerName,
  blackPlayerName,
}: {
  move: GameAnalysis['moves'][number];
  whitePlayerName: string;
  blackPlayerName: string;
}) {
  const { t } = useTranslation();
  const lang = useCurrentLanguage();
  const delta = getWinChanceDelta(move);
  const bestMove = move.bestMove
    ? `${posToAlgebraic(move.bestMove.from)}-${posToAlgebraic(move.bestMove.to)}`
    : null;
  const classificationColor = getClassificationColor(move.classification);
  const showBestMove =
    Boolean(bestMove) &&
    move.classification !== 'best' &&
    move.classification !== 'great' &&
    move.classification !== 'brilliant';

  return (
    <div
      data-testid="review-insight"
      className="relative overflow-hidden rounded-panel border border-border bg-surface-alt p-3.5"
    >
      <KanokCorner className="right-0 top-0 h-14 w-14 text-gold/20" mirrored />
      <div aria-hidden="true" className="pointer-events-none absolute -right-2 -top-5 font-display text-[92px] leading-none text-white/[0.035]">
        “
      </div>

      <div className="relative flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-gold/35 bg-gold/[0.07]">
          <PieceSVG type="N" color="white" className="h-6 w-6" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="font-display text-[0.5625rem] font-semibold uppercase tracking-[0.22em] text-gold">
                {t('review.coach')}
              </div>
              <div className="mt-0.5 truncate font-display text-base font-semibold text-text-bright sm:text-base">
                {formatMoveLabel(move.moveIndex)}{' '}
                {sideLabel(move.color, whitePlayerName, blackPlayerName)}
                <span className="ml-1.5 font-mono text-[12px] font-medium text-text">
                  {localizeMoveNotation(formatPlayedMove(move.move), lang)}
                </span>
              </div>
            </div>
            <span
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2 py-1 text-[0.5625rem] font-semibold uppercase tracking-[0.1em]"
              style={{
                color: classificationColor,
                backgroundColor: `${classificationColor}14`,
                borderColor: `${classificationColor}42`,
              }}
            >
              <span>{t(`analysis.${move.classification}`)}</span>
              <QualitySeal classification={move.classification} size="sm" />
            </span>
          </div>
        </div>
      </div>

      <p className="relative mt-2.5 pl-12 text-[13px] leading-6 text-text">
        {t(`analysis.desc_${move.classification}`)}
      </p>

      <div className="relative ml-12 mt-2.5 flex flex-wrap gap-x-4 gap-y-1 border-l border-gold/25 pl-3 text-[0.625rem] text-text-dim">
        <span>
          {t('analysis.move_accuracy')}{' '}
          <strong className="font-display text-[12px] font-semibold text-text-bright">
            {Math.round(move.moveAccuracy)}%
          </strong>
        </span>
        <span>
          {t('review.win_chance', { value: formatSignedPercent(delta) })}
        </span>
        <span>
          {t('analysis.eval_after')}{' '}
          <strong className="font-mono font-semibold text-text-bright">
            {formatEval(move.evalAfter)}
          </strong>
        </span>
      </div>

      {showBestMove && bestMove ? (
        <div className="relative ml-12 mt-2.5 flex items-center gap-2 rounded-lg border border-border bg-surface-alt/80 px-2.5 py-1.5 text-[0.625rem] text-text-dim">
          <span aria-hidden="true" className="h-1 w-1 rotate-45 bg-gold/70" />
          {t('review.best_was', { move: bestMove })}
        </div>
      ) : null}
    </div>
  );
}

function SummaryInsight({ summary }: { summary: ReviewSummary }) {
  const { t } = useTranslation();
  const { headlineKey, bodyKey } = getSummaryCopy(summary);

  return (
    <div
      data-testid="review-insight"
      className="relative overflow-hidden rounded-panel border border-border bg-surface-alt p-3.5"
    >
      <KanokCorner className="right-0 top-0 h-14 w-14 text-gold/20" mirrored />
      <div aria-hidden="true" className="pointer-events-none absolute -right-2 -top-5 font-display text-[92px] leading-none text-white/[0.035]">
        “
      </div>

      <div className="relative flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-gold/35 bg-gold/[0.07]">
          <PieceSVG type="N" color="white" className="h-6 w-6" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="font-display text-[0.5625rem] font-semibold uppercase tracking-[0.22em] text-gold">
            {t('review.coach')}
          </div>
          <div className="mt-0.5 font-display text-[17px] font-semibold leading-snug text-text-bright">
            {t(headlineKey)}
          </div>
        </div>
      </div>

      <p className="relative mt-2.5 pl-12 text-[13px] leading-6 text-text">
        {getSummaryBody(t, summary, bodyKey)}
      </p>

      {summary.tone !== 'neutral' ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-12 -right-12 h-32 w-32 rounded-full blur-3xl"
          style={{ backgroundColor: summary.tone === 'warning' ? '#d98b4a' : '#8fae52', opacity: 0.14 }}
        />
      ) : null}
    </div>
  );
}

function InsightCard({
  analysis,
  selectedMoveIndex,
  summary,
  whitePlayerName,
  blackPlayerName,
}: {
  analysis: GameAnalysis;
  selectedMoveIndex: number;
  summary: ReviewSummary;
  whitePlayerName: string;
  blackPlayerName: string;
}) {
  const selectedMove = selectedMoveIndex >= 0 ? analysis.moves[selectedMoveIndex] : undefined;
  if (selectedMove) {
    return (
      <SelectedMoveInsight
        move={selectedMove}
        whitePlayerName={whitePlayerName}
        blackPlayerName={blackPlayerName}
      />
    );
  }
  return <SummaryInsight summary={summary} />;
}

function MomentumGraph({
  analysis,
  selectedMoveIndex,
  onSelectMove,
  compact = false,
}: {
  analysis: GameAnalysis;
  selectedMoveIndex: number;
  onSelectMove: (moveIndex: number) => void;
  compact?: boolean;
}) {
  const { t } = useTranslation();
  const gradientId = useId().replaceAll(':', '');
  const width = 320;
  const height = compact ? 46 : 94;
  const padding = compact
    ? { top: 4, right: 4, bottom: 4, left: 4 }
    : { top: 8, right: 4, bottom: 8, left: 4 };
  const graphWidth = width - padding.left - padding.right;
  const graphHeight = height - padding.top - padding.bottom;

  const winPercents = analysis.evaluations.map((evaluation) => centipawnToWinPercent(evaluation));
  const points = winPercents.map((winPercent, index) => ({
    x: padding.left + (index / Math.max(1, winPercents.length - 1)) * graphWidth,
    y: padding.top + ((100 - winPercent) / 100) * graphHeight,
  }));
  const linePath = smoothPath(points);
  const graphBottom = padding.top + graphHeight;
  const firstPoint = points[0] ?? { x: padding.left, y: graphBottom };
  const lastPoint = points[points.length - 1] ?? firstPoint;
  const whiteAreaPath = `${linePath} L ${lastPoint.x} ${graphBottom} L ${firstPoint.x} ${graphBottom} Z`;
  const centerY = padding.top + graphHeight / 2;
  const currentPointIndex = Math.min(points.length - 1, Math.max(0, selectedMoveIndex + 1));
  const currentPoint = points[currentPointIndex] ?? points[0];
  const moments = getKeyMoments(analysis, null, 6);
  const [hoveredPointIndex, setHoveredPointIndex] = useState<number | null>(null);

  const pointIndexFromClientX = (clientX: number, rect: DOMRect) => {
    const ratio = (clientX - rect.left) / rect.width;
    const normalized = Math.max(0, Math.min(1, (ratio * width - padding.left) / graphWidth));
    return Math.round(normalized * (winPercents.length - 1));
  };

  const handleClick = (event: React.MouseEvent<SVGSVGElement>) => {
    const pointIndex = pointIndexFromClientX(event.clientX, event.currentTarget.getBoundingClientRect());
    onSelectMove(Math.max(-1, Math.min(analysis.moves.length - 1, pointIndex - 1)));
  };

  const handlePointerMove = (event: React.MouseEvent<SVGSVGElement>) => {
    setHoveredPointIndex(pointIndexFromClientX(event.clientX, event.currentTarget.getBoundingClientRect()));
  };

  const hoveredPoint = hoveredPointIndex === null ? null : (points[hoveredPointIndex] ?? null);
  const hoveredLabel = hoveredPoint === null || hoveredPointIndex === null
    ? ''
    : hoveredPointIndex === 0
      ? `${Math.round(winPercents[0] ?? 50)}%`
      : `${formatMoveLabel(hoveredPointIndex - 1)} ${Math.round(winPercents[hoveredPointIndex] ?? 50)}%`;
  const tooltipWidth = Math.max(compact ? 42 : 46, hoveredLabel.length * (compact ? 4.6 : 5.2) + 10);
  const tooltipHeight = compact ? 14 : 16;
  const tooltipX = hoveredPoint
    ? Math.max(padding.left, Math.min(padding.left + graphWidth - tooltipWidth, hoveredPoint.x - tooltipWidth / 2))
    : 0;
  const tooltipY = hoveredPoint
    ? hoveredPoint.y > padding.top + tooltipHeight + 6
      ? hoveredPoint.y - tooltipHeight - 4
      : hoveredPoint.y + 4
    : 0;

  const handleKeyDown = (event: React.KeyboardEvent<SVGSVGElement>) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      onSelectMove(Math.max(-1, selectedMoveIndex - 1));
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      onSelectMove(Math.min(analysis.moves.length - 1, selectedMoveIndex + 1));
    } else if (event.key === 'Home') {
      event.preventDefault();
      onSelectMove(-1);
    } else if (event.key === 'End') {
      event.preventDefault();
      onSelectMove(analysis.moves.length - 1);
    }
  };

  return (
    <section>
      <SectionHeading index="01">{t('review.momentum')}</SectionHeading>
      <div className="relative overflow-hidden rounded-card border border-border bg-surface-alt/55 p-2.5">
        <div className="flex items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-3 text-[0.625rem] font-medium uppercase tracking-[0.12em] text-text/65">
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: 'var(--color-gold)' }} />
              {t('common.white')}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: 'var(--color-primary)' }} />
              {t('common.black')}
            </span>
          </div>
          <span className="font-display text-[0.5625rem] uppercase tracking-[0.16em] text-text-dim">
            {formatMoveLabel(analysis.moves.length - 1).replace('...', '').replace('.', '')}
          </span>
        </div>

        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="mt-1 h-auto w-full cursor-pointer overflow-visible focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
          onClick={handleClick}
          onMouseMove={handlePointerMove}
          onMouseLeave={() => setHoveredPointIndex(null)}
          onKeyDown={handleKeyDown}
          tabIndex={0}
          aria-label={t('review.momentum_hint')}
          role="img"
        >
          <defs>
            <linearGradient id={`${gradientId}-white-area`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--color-gold)" stopOpacity="0.95" />
              <stop offset="100%" stopColor="var(--color-gold)" stopOpacity="0.45" />
            </linearGradient>
            <clipPath id={`${gradientId}-clip`}>
              <rect x={padding.left} y={padding.top} width={graphWidth} height={graphHeight} rx="10" />
            </clipPath>
            <linearGradient id={`${gradientId}-line`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="var(--color-text-bright)" stopOpacity="0.9" />
              <stop offset="100%" stopColor="var(--color-gold)" />
            </linearGradient>
            <filter id={`${gradientId}-glow`} x="-20%" y="-40%" width="140%" height="180%">
              <feGaussianBlur stdDeviation="1.6" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <rect
            x={padding.left}
            y={padding.top}
            width={graphWidth}
            height={graphHeight}
            rx="10"
            fill="color-mix(in oklab, var(--color-text) 6%, transparent)"
          />
          <g clipPath={`url(#${gradientId}-clip)`}>
            <path d={whiteAreaPath} fill={`url(#${gradientId}-white-area)`} />
            {[0.25, 0.5, 0.75].map((ratio) => (
              <line
                key={ratio}
                x1={padding.left + graphWidth * ratio}
                y1={padding.top}
                x2={padding.left + graphWidth * ratio}
                y2={graphBottom}
                stroke="color-mix(in oklab, var(--color-text) 10%, transparent)"
                strokeWidth="0.8"
              />
            ))}
            <line
              x1={padding.left}
              y1={centerY}
              x2={padding.left + graphWidth}
              y2={centerY}
              stroke="color-mix(in oklab, var(--color-text) 28%, transparent)"
              strokeWidth="0.7"
              strokeDasharray="2 4"
            />
          </g>
          <path
            d={linePath}
            fill="none"
            stroke={`url(#${gradientId}-line)`}
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            filter={`url(#${gradientId}-glow)`}
          />

          {moments.map((moment) => {
            const point = points[moment.moveIndex + 1];
            if (!point) return null;
            const color = getClassificationColor(moment.classification);
            return (
              <g key={moment.moveIndex}>
                <circle
                  cx={point.x}
                  cy={point.y}
                  r="4.2"
                  fill={`${color}22`}
                />
                <rect
                  x={point.x - 2.1}
                  y={point.y - 2.1}
                  width="4.2"
                  height="4.2"
                  rx="0.6"
                  fill={color}
                  stroke="var(--color-surface-alt)"
                  strokeWidth="0.9"
                  transform={`rotate(45 ${point.x} ${point.y})`}
                />
              </g>
            );
          })}

          <line
            x1={currentPoint.x}
            y1={padding.top - 1}
            x2={currentPoint.x}
            y2={padding.top + graphHeight + 1}
            stroke="var(--color-gold)"
            strokeWidth="1.4"
            strokeOpacity="0.9"
          />
          <rect
            x={currentPoint.x - 2.6}
            y={currentPoint.y - 2.6}
            width="5.2"
            height="5.2"
            rx="0.8"
            fill="var(--color-gold)"
            stroke="var(--color-surface-alt)"
            strokeWidth="1"
            transform={`rotate(45 ${currentPoint.x} ${currentPoint.y})`}
          />

          {hoveredPoint !== null ? (
            <g pointerEvents="none">
              <line
                x1={hoveredPoint.x}
                y1={padding.top}
                x2={hoveredPoint.x}
                y2={graphBottom}
                stroke="color-mix(in oklab, var(--color-text) 36%, transparent)"
                strokeWidth="0.9"
              />
              <circle cx={hoveredPoint.x} cy={hoveredPoint.y} r="2.4" fill="var(--color-text-bright)" />
              <rect
                x={tooltipX}
                y={tooltipY}
                width={tooltipWidth}
                height={tooltipHeight}
                rx="4"
                fill="var(--color-surface-alt)"
                stroke="color-mix(in oklab, var(--color-text) 26%, transparent)"
                strokeWidth="0.7"
              />
              <text
                x={tooltipX + tooltipWidth / 2}
                y={tooltipY + tooltipHeight - (compact ? 4 : 4.6)}
                textAnchor="middle"
                fontSize={compact ? 8 : 9}
                fill="var(--color-text-bright)"
              >
                {hoveredLabel}
              </text>
            </g>
          ) : null}
        </svg>

        {!compact ? (
          <div className="mt-0.5 px-1 text-[0.5625rem] leading-relaxed text-text-dim">
            {t('review.momentum_hint')}
          </div>
        ) : null}
      </div>
    </section>
  );
}

function KeyMoments({
  moments,
  selectedMoveIndex,
  focusMoment,
  whitePlayerName,
  blackPlayerName,
  onSelectMove,
  compact = false,
}: {
  moments: ReviewMoment[];
  selectedMoveIndex: number;
  focusMoment: ReviewMoment | null;
  whitePlayerName: string;
  blackPlayerName: string;
  onSelectMove: (moveIndex: number) => void;
  compact?: boolean;
}) {
  const { t } = useTranslation();

  return (
    <section>
      <SectionHeading
        index="02"
        action={focusMoment ? (
          <button
            type="button"
            data-testid="review-jump-key-moment"
            onClick={() => onSelectMove(focusMoment.moveIndex)}
            className="inline-flex items-center gap-1 font-display text-[0.5625rem] font-semibold uppercase tracking-[0.14em] text-accent-text underline-offset-4 transition-colors hover:text-text-bright hover:underline"
          >
            {t('review.jump_to_moment')}
            <span aria-hidden="true">↗</span>
          </button>
        ) : undefined}
      >
        {t('review.key_moments')}
      </SectionHeading>

      <div
        data-testid="review-key-moments"
        className="relative overflow-hidden rounded-card border border-border bg-surface-alt/55 p-2"
      >
        {moments.length === 0 ? (
          <div className="px-2 py-3 text-xs text-text-dim">{t('review.key_moments_empty')}</div>
        ) : compact ? (
          <div className="grid grid-cols-3 gap-1.5">
            {moments.map((moment) => {
              const active = moment.moveIndex === selectedMoveIndex;
              const color = getClassificationColor(moment.classification);
              return (
                <button
                  key={moment.moveIndex}
                  type="button"
                  data-testid={`review-moment-${moment.moveIndex}`}
                  aria-current={active ? 'true' : undefined}
                  onClick={() => onSelectMove(moment.moveIndex)}
                  className={`min-w-0 rounded-xl border px-2 py-2 text-left transition-colors ${
                    active
                      ? 'border-gold/45 bg-gold/[0.09]'
                      : 'border-border bg-surface-alt hover:border-border'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <QualitySeal classification={moment.classification} size="sm" />
                    <span className="font-display text-[13px] font-semibold text-text-bright">
                      {moment.moveLabel}
                    </span>
                  </div>
                  <div
                    className="mt-1 truncate text-micro font-semibold"
                    style={{ color }}
                  >
                    {t(`analysis.${moment.classification}`)}
                  </div>
                  <div className="mt-0.5 truncate text-[0.625rem] text-text/65">
                    {t('review.win_chance', { value: formatSignedPercent(moment.winChanceDelta) })}
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="space-y-0.5">
            {moments.map((moment, index) => {
              const active = moment.moveIndex === selectedMoveIndex;
              const color = getClassificationColor(moment.classification);
              const dropped = moment.winChanceDelta < 0;
              return (
                <button
                  key={moment.moveIndex}
                  type="button"
                  data-testid={`review-moment-${moment.moveIndex}`}
                  aria-current={active ? 'true' : undefined}
                  onClick={() => onSelectMove(moment.moveIndex)}
                  className={`group relative flex w-full items-center gap-2.5 overflow-hidden rounded-xl border px-2.5 py-2 text-left transition-all ${
                    active
                      ? 'border-gold/35 bg-gold/[0.065]'
                      : 'border-transparent hover:border-border hover:bg-surface-hover/35'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-0 w-[2px]"
                    style={{ backgroundColor: active ? color : `${color}45` }}
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-1 top-1/2 -translate-y-1/2 font-display text-4xl font-bold leading-none text-white/[0.035]"
                  >
                    {String(index + 1).padStart(2, '0')}
                  </span>

                  <QualitySeal classification={moment.classification} size="md" />

                  <div className="relative min-w-0 flex-1">
                    <div className="flex items-baseline gap-2">
                      <span className="font-display text-[12px] font-semibold text-text-bright">
                        {moment.moveLabel}
                      </span>
                      <span className="truncate text-[0.625rem] text-text-dim">
                        {sideLabel(moment.side, whitePlayerName, blackPlayerName)}
                      </span>
                      <span
                        className="ml-auto shrink-0 font-display text-[13px] font-semibold tabular-nums"
                        style={{ color: dropped ? '#d98b4a' : '#79b69d' }}
                      >
                        {formatSignedPercent(moment.winChanceDelta)}
                      </span>
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5">
                      <span
                        className="text-[0.625rem] font-semibold"
                        style={{ color }}
                      >
                        {t(`analysis.${moment.classification}`)}
                      </span>
                      <span aria-hidden="true" className="text-text-dim/40">·</span>
                      <span className="truncate text-[0.625rem] text-text-dim">
                        {t('review.win_chance', { value: formatSignedPercent(moment.winChanceDelta) })}
                      </span>
                    </div>
                  </div>

                  <span
                    aria-hidden="true"
                    className="relative shrink-0 text-sm text-text-dim transition-transform group-hover:translate-x-0.5 group-hover:text-text-bright"
                  >
                    ›
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

function QualityBreakdown({ analysis }: { analysis: GameAnalysis }) {
  const { t } = useTranslation();
  const rows = getReviewQualityRows(analysis);
  const whiteTotal = getSideMoveCount(analysis, 'white');
  const blackTotal = getSideMoveCount(analysis, 'black');

  return (
    <section>
      <SectionHeading
        index="03"
        action={
          <span className="flex items-center gap-2 text-[0.5rem] font-medium uppercase tracking-[0.12em] text-text-dim">
            <span className="inline-flex items-center gap-1">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: 'var(--color-gold)' }} />
              {t('common.white')}
            </span>
            <span className="inline-flex items-center gap-1">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: 'var(--color-primary)' }} />
              {t('common.black')}
            </span>
          </span>
        }
      >
        {t('review.quality_title')}
      </SectionHeading>

      <div
        data-testid="review-quality-breakdown"
        className="relative overflow-hidden rounded-card border border-border bg-surface-alt/55 p-3"
      >
        {rows.length === 0 ? (
          <div className="text-xs text-text-dim">{t('review.coach_empty')}</div>
        ) : (
          <>
            <div className="space-y-2">
              {(['white', 'black'] as const).map((side) => {
                const total = side === 'white' ? whiteTotal : blackTotal;
                const accent = side === 'white' ? WHITE_ACCENT : BLACK_ACCENT;
                return (
                  <div key={side} className="grid grid-cols-[32px_minmax(0,1fr)_20px] items-center gap-2">
                    <span className="text-[0.5rem] font-semibold uppercase tracking-[0.14em] text-text-dim">
                      {t(side === 'white' ? 'common.white' : 'common.black')}
                    </span>
                    <div className="flex h-[5px] overflow-hidden rounded-full bg-surface-hover/60">
                      {rows.map((row) => {
                        const count = row[side];
                        if (count === 0 || total === 0) return null;
                        return (
                          <div
                            key={row.classification}
                            style={{
                              width: `${(count / total) * 100}%`,
                              backgroundColor: getClassificationColor(row.classification),
                            }}
                          />
                        );
                      })}
                    </div>
                    <span
                      className="text-right font-display text-[0.625rem] font-semibold tabular-nums"
                      style={{ color: accent }}
                    >
                      {total}
                    </span>
                  </div>
                );
              })}
            </div>

            <LotusDivider className="my-3 opacity-60" />

            <div className="grid grid-cols-3 gap-1.5">
              {rows.map((row) => {
                const color = getClassificationColor(row.classification);
                return (
                  <div
                    key={row.classification}
                    className="flex min-w-0 flex-col items-center rounded-xl border border-border bg-surface/55 px-1 py-2 text-center"
                  >
                    <QualitySeal classification={row.classification} size="md" />
                    <span
                      className="mt-1.5 w-full truncate font-display text-[0.5625rem] font-semibold uppercase tracking-[0.06em]"
                      style={{ color }}
                    >
                      {t(`analysis.${row.classification}`)}
                    </span>
                    <span className="mt-0.5 inline-flex items-center gap-1 font-display text-micro font-semibold tabular-nums text-text-bright">
                      <span className="text-[#e4cf9a]">{row.white}</span>
                      <span aria-hidden="true" className="text-[0.5rem] text-text-dim/60">/</span>
                      <span className="text-[#79b69d]">{row.black}</span>
                    </span>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </section>
  );
}

function ReviewLoading({ progress }: { progress: AnalysisProgress | null }) {
  const { t } = useTranslation();
  const percent = progress && progress.total > 0
    ? Math.round((progress.current / progress.total) * 100)
    : null;

  return (
    <div
      data-testid="review-loading"
      className="relative overflow-hidden rounded-panel border border-gold/25 bg-[oklch(0.2_0.026_60)] px-4 py-4"
    >
      <KanokCorner className="right-0 top-0 h-16 w-16 text-gold/30" mirrored />
      <PieceSVG
        type="M"
        color="white"
        className="pointer-events-none absolute -right-8 -top-10 h-48 w-48 rotate-12 opacity-[0.08]"
      />
      <div className="relative flex items-center gap-3.5">
        <span className="relative flex h-11 w-11 shrink-0 items-center justify-center">
          <svg aria-hidden="true" viewBox="0 0 44 44" className="absolute inset-0 h-full w-full animate-spin text-gold/65">
            <circle
              cx="22"
              cy="22"
              r="20"
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.25"
              strokeWidth="0.8"
            />
            <circle
              cx="22"
              cy="22"
              r="20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeDasharray="18 108"
              strokeLinecap="round"
            />
          </svg>
          <PieceSVG type="M" color="white" className="h-6 w-6" />
        </span>
        <div>
          <div className="font-display text-lg font-semibold text-text-bright">
            {t('review.loading_title')}
          </div>
          <div className="mt-0.5 text-xs leading-relaxed text-text-dim">{t('review.loading_body')}</div>
        </div>
      </div>

      <div className="relative mt-3.5">
        <div className="h-[3px] overflow-hidden rounded-full bg-surface-hover/70">
          <div
            className="h-full rounded-full transition-[width] duration-300"
            style={{
              width: `${percent ?? 8}%`,
              background: `linear-gradient(90deg, ${GOLD}55, ${GOLD})`,
            }}
          />
        </div>
        {progress ? (
          <div className="mt-1.5 flex items-center justify-between text-[0.625rem] text-text-dim">
            <span>{t('analysis.progress', { current: progress.current, total: progress.total })}</span>
            <span className="font-display tabular-nums">{percent}%</span>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function ReviewError({ error }: { error: string | null }) {
  const { t } = useTranslation();

  return (
    <div
      data-testid="review-error"
      className="relative overflow-hidden rounded-panel border border-danger/30 bg-gradient-to-br from-danger/[0.13] via-surface-alt/90 to-surface p-4"
    >
      <KanokCorner className="right-0 top-0 h-14 w-14 text-danger/20" mirrored />
      <div className="relative flex items-start gap-3">
        <QualitySeal classification="blunder" size="lg" />
        <div className="min-w-0">
          <div className="font-display text-base font-semibold text-text-bright">
            {t('review.error_title')}
          </div>
          <div className="mt-1 text-xs leading-relaxed text-text-dim">{t('review.error_body')}</div>
          {error ? (
            <div className="mt-2 rounded-lg border border-danger/20 bg-surface/70 px-2.5 py-1.5 text-[0.625rem] text-danger">
              {error}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export default function GameReviewReport({
  analysis,
  analyzing,
  progress,
  error,
  selectedMoveIndex,
  playerColor,
  whitePlayerName,
  blackPlayerName,
  result = null,
  finishedAt = null,
  onSelectMove,
  variant = 'full',
}: GameReviewReportProps) {
  const compact = variant === 'compact';

  if (analyzing) {
    return <ReviewLoading progress={progress} />;
  }

  if (error) {
    return <ReviewError error={error} />;
  }

  if (!analysis || analysis.moves.length === 0) {
    return null;
  }

  const summary = getReviewSummary(analysis, playerColor, getReviewOutcome(result, playerColor));
  const moments = getKeyMoments(analysis, playerColor, 3);
  const focusMoment = moments.find((moment) => moment.isPlayerMove) ?? moments[0] ?? null;

  if (compact) {
    return (
      <div data-testid="game-review-report" className="space-y-2">
        <CompactReviewHero
          analysis={analysis}
          summary={summary}
          playerColor={playerColor}
          whitePlayerName={whitePlayerName}
          blackPlayerName={blackPlayerName}
          result={result}
          finishedAt={finishedAt}
        />

        <MomentumGraph
          analysis={analysis}
          selectedMoveIndex={selectedMoveIndex}
          onSelectMove={onSelectMove}
          compact
        />

        <KeyMoments
          moments={moments}
          selectedMoveIndex={selectedMoveIndex}
          focusMoment={focusMoment}
          whitePlayerName={whitePlayerName}
          blackPlayerName={blackPlayerName}
          onSelectMove={onSelectMove}
          compact
        />
      </div>
    );
  }

  return (
    <div data-testid="game-review-report" className="space-y-3">
      <ReviewHero
        analysis={analysis}
        playerColor={playerColor}
        whitePlayerName={whitePlayerName}
        blackPlayerName={blackPlayerName}
        result={result}
        finishedAt={finishedAt}
      />

      <InsightCard
        analysis={analysis}
        selectedMoveIndex={selectedMoveIndex}
        summary={summary}
        whitePlayerName={whitePlayerName}
        blackPlayerName={blackPlayerName}
      />

      <MomentumGraph
        analysis={analysis}
        selectedMoveIndex={selectedMoveIndex}
        onSelectMove={onSelectMove}
      />

      <KeyMoments
        moments={moments}
        selectedMoveIndex={selectedMoveIndex}
        focusMoment={focusMoment}
        whitePlayerName={whitePlayerName}
        blackPlayerName={blackPlayerName}
        onSelectMove={onSelectMove}
      />

      <QualityBreakdown analysis={analysis} />
    </div>
  );
}
