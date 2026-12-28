import { useEffect, useMemo, useState } from 'react';
import Board from './Board';
import { useTranslation } from '../lib/i18n';
import type { CampBoutDto } from '../queries/camp';
import { createInitialGameState, makeMove } from '@shared/engine';
import type { GameState, Move, PieceColor } from '@shared/types';

function CampReplay({ moves, campSide }: { moves: Move[]; campSide: PieceColor }) {
  const { t } = useTranslation();
  const [ply, setPly] = useState(moves.length);
  const [playing, setPlaying] = useState(false);

  const states = useMemo(() => {
    const list: GameState[] = [createInitialGameState(0, 0)];
    let state = list[0];
    for (const move of moves) {
      const next = makeMove(state, move.from, move.to);
      if (!next) break;
      list.push(next);
      state = next;
    }
    return list;
  }, [moves]);

  useEffect(() => {
    if (!playing) return;
    if (ply >= states.length - 1) {
      setPlaying(false);
      return;
    }
    const timer = setTimeout(() => setPly((current) => Math.min(current + 1, states.length - 1)), 650);
    return () => clearTimeout(timer);
  }, [playing, ply, states.length]);

  const currentState = states[Math.min(ply, states.length - 1)] ?? states[0];
  const lastMove = ply > 0 && ply - 1 < moves.length ? moves[ply - 1] : null;
  const noop = () => undefined;
  const maxPly = states.length - 1;

  return (
    <div className="space-y-3">
      <div className="mx-auto w-full max-w-[420px]">
        <Board
          board={currentState.board}
          playerColor={campSide}
          draggableColor={null}
          isMyTurn={false}
          legalMoves={[]}
          selectedSquare={null}
          lastMove={lastMove}
          isCheck={currentState.isCheck}
          checkSquare={null}
          onSquareClick={noop}
          onPieceDrop={noop}
          disabled
        />
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => { setPlaying(false); setPly(0); }}
          className="px-3 py-1.5 rounded-lg border border-border bg-surface text-xs font-semibold text-text-bright hover:bg-surface-hover"
        >
          {t('camp.replay_first')}
        </button>
        <button
          type="button"
          onClick={() => { setPlaying(false); setPly((current) => Math.max(0, current - 1)); }}
          className="px-3 py-1.5 rounded-lg border border-border bg-surface text-xs font-semibold text-text-bright hover:bg-surface-hover"
        >
          {t('camp.replay_prev')}
        </button>
        <button
          type="button"
          onClick={() => {
            if (ply >= maxPly) setPly(0);
            setPlaying((current) => !current);
          }}
          className="px-4 py-1.5 rounded-lg bg-primary text-xs font-semibold text-white hover:bg-primary-light"
        >
          {playing ? t('camp.replay_pause') : t('camp.replay_play')}
        </button>
        <button
          type="button"
          onClick={() => { setPlaying(false); setPly((current) => Math.min(maxPly, current + 1)); }}
          className="px-3 py-1.5 rounded-lg border border-border bg-surface text-xs font-semibold text-text-bright hover:bg-surface-hover"
        >
          {t('camp.replay_next')}
        </button>
        <button
          type="button"
          onClick={() => { setPlaying(false); setPly(maxPly); }}
          className="px-3 py-1.5 rounded-lg border border-border bg-surface text-xs font-semibold text-text-bright hover:bg-surface-hover"
        >
          {t('camp.replay_last')}
        </button>
      </div>
      <p className="text-center text-xs text-text-dim">
        {t('camp.replay_move', { current: ply, total: moves.length })}
      </p>
    </div>
  );
}

export default function CampBoutReport({ bout, campName }: { bout: CampBoutDto; campName: string }) {
  const { t } = useTranslation();
  const { report } = bout;
  const outcomeTone = report.outcome === 'win'
    ? 'border-primary/40 bg-primary/10 text-primary-light'
    : report.outcome === 'loss'
      ? 'border-danger/40 bg-danger/10 text-danger'
      : 'border-border bg-surface text-text-dim';
  const outcomeLabel = report.outcome === 'win'
    ? t('camp.bout_win')
    : report.outcome === 'loss'
      ? t('camp.bout_loss')
      : t('camp.bout_draw');
  const ratingDelta = bout.ratingAfter - bout.ratingBefore;
  const ratingDeltaLabel = `${ratingDelta >= 0 ? '+' : ''}${ratingDelta}`;
  const turningPoint = report.turningPoint;
  const turningPointSide = turningPoint
    ? turningPoint.side === 'camp' ? campName : bout.opponentName
    : null;

  return (
    <div className="rounded-card border border-border bg-surface-alt/80 p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold text-text-bright">{t('camp.report_title')}</h2>
          <p className="text-sm text-text-dim">
            {campName} <span className="px-1">{t('camp.vs_opponent', { opponent: bout.opponentName })}</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          {bout.mode === 'league' && (
            <span className="px-2 py-0.5 rounded-full border border-accent/40 bg-accent/10 text-[11px] font-bold text-accent">
              {t('camp.league_badge')}
            </span>
          )}
          <span className={`px-3 py-1 rounded-full border text-xs font-bold ${outcomeTone}`}>{outcomeLabel}</span>
          <span className="text-xs text-text-dim">{t('camp.rating_shift', { delta: ratingDeltaLabel })}</span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-lg border border-border bg-surface px-2 py-2">
          <p className="text-[11px] uppercase tracking-wide text-text-dim">{t('camp.stat_captures')}</p>
          <p className="text-sm font-bold text-text-bright">
            {report.campStats.captures} <span className="text-text-dim">–</span> {report.opponentStats.captures}
          </p>
        </div>
        <div className="rounded-lg border border-border bg-surface px-2 py-2">
          <p className="text-[11px] uppercase tracking-wide text-text-dim">{t('camp.stat_checks')}</p>
          <p className="text-sm font-bold text-text-bright">
            {report.campStats.checks} <span className="text-text-dim">–</span> {report.opponentStats.checks}
          </p>
        </div>
        <div className="rounded-lg border border-border bg-surface px-2 py-2">
          <p className="text-[11px] uppercase tracking-wide text-text-dim">{t('camp.stat_peak_lead')}</p>
          <p className="text-sm font-bold text-text-bright">
            {report.campStats.maxMaterialLead} <span className="text-text-dim">–</span> {report.opponentStats.maxMaterialLead}
          </p>
        </div>
      </div>

      <p className="text-xs text-text-dim">
        {t('camp.report_plies', { count: report.moveCount })}
      </p>

      {report.outcome === 'draw' && (
        <p className="text-xs text-text-dim">{t('camp.draw_note')}</p>
      )}

      <div className="text-sm text-text-bright">
        <p className="font-semibold mb-1">{t('camp.turning_point_title')}</p>
        {turningPoint && turningPointSide ? (
          <p className="text-text-dim">
            {turningPoint.capturedType
              ? t('camp.turning_point_capture', { ply: turningPoint.ply, side: turningPointSide })
              : t('camp.turning_point_swing', { ply: turningPoint.ply, side: turningPointSide })}
          </p>
        ) : (
          <p className="text-text-dim">{t('camp.turning_point_none')}</p>
        )}
      </div>

      {report.moves.length > 0 && (
        <div className="pt-2 border-t border-border">
          <p className="font-semibold text-sm text-text-bright mb-2">{t('camp.replay_title')}</p>
          <CampReplay moves={report.moves} campSide={bout.campSide} />
        </div>
      )}
    </div>
  );
}
