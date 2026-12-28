import { useEffect, useMemo, useState } from 'react';
import Board from './Board';
import { useTranslation } from '../lib/i18n';
import type { CampBoutDto } from '../queries/camp';
import type { CampBoutTurningPoint } from '@shared/campBout';
import { campOutcomeLabelKey, formatRatingDelta } from '../lib/campUi';
import { createInitialGameState, makeMove } from '@shared/engine';
import type { GameState, Move, PieceColor } from '@shared/types';

function outcomeTone(outcome: CampBoutDto['outcome']): string {
  if (outcome === 'win') return 'text-primary-light';
  if (outcome === 'loss') return 'text-danger';
  return 'text-text-dim';
}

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
          className="ui-btn-secondary h-8 px-3 text-xs"
        >
          {t('camp.replay_first')}
        </button>
        <button
          type="button"
          onClick={() => { setPlaying(false); setPly((current) => Math.max(0, current - 1)); }}
          className="ui-btn-secondary h-8 px-3 text-xs"
        >
          {t('camp.replay_prev')}
        </button>
        <button
          type="button"
          onClick={() => {
            if (ply >= maxPly) setPly(0);
            setPlaying((current) => !current);
          }}
          className="ui-btn-primary h-8 px-4 text-xs"
        >
          {playing ? t('camp.replay_pause') : t('camp.replay_play')}
        </button>
        <button
          type="button"
          onClick={() => { setPlaying(false); setPly((current) => Math.min(maxPly, current + 1)); }}
          className="ui-btn-secondary h-8 px-3 text-xs"
        >
          {t('camp.replay_next')}
        </button>
        <button
          type="button"
          onClick={() => { setPlaying(false); setPly(maxPly); }}
          className="ui-btn-secondary h-8 px-3 text-xs"
        >
          {t('camp.replay_last')}
        </button>
      </div>
      <p className="text-center text-xs tabular-nums text-text-dim">
        {t('camp.replay_move', { current: ply, total: moves.length })}
      </p>
    </div>
  );
}

function TurningPointNote({
  turningPoint,
  campName,
  opponentName,
}: {
  turningPoint: CampBoutTurningPoint | null;
  campName: string;
  opponentName: string;
}) {
  const { t } = useTranslation();
  if (!turningPoint) {
    return <p className="text-text-dim">{t('camp.turning_point_none')}</p>;
  }
  const side = turningPoint.side === 'camp' ? campName : opponentName;
  const key = turningPoint.capturedType ? 'camp.turning_point_capture' : 'camp.turning_point_swing';
  return (
    <p className="text-text-dim">
      {t(key, { ply: turningPoint.ply, side })}
    </p>
  );
}

function ReportStat({ label, campValue, opponentValue }: { label: string; campValue: number; opponentValue: number }) {
  return (
    <div className="text-center">
      <p className="text-[11px] font-medium uppercase tracking-wide text-text-dim">{label}</p>
      <p className="mt-1 font-display text-lg font-semibold tabular-nums text-text-bright">
        {campValue}
        <span className="px-1 text-text-dim">–</span>
        {opponentValue}
      </p>
    </div>
  );
}

export default function CampBoutReport({ bout, campName }: { bout: CampBoutDto; campName: string }) {
  const { t } = useTranslation();
  const { report } = bout;
  const delta = bout.ratingAfter - bout.ratingBefore;

  return (
    <div className="ui-card space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold tracking-tight text-text-bright">{t('camp.report_title')}</h2>
          <p className="mt-0.5 text-xs text-text-dim">
            {campName} <span className="px-1">{t('camp.vs_opponent', { opponent: bout.opponentName })}</span>
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          {bout.mode === 'league' && (
            <span className="ui-chip">{t('camp.league_badge')}</span>
          )}
          <span className={`text-sm font-semibold ${outcomeTone(report.outcome)}`}>
            {t(campOutcomeLabelKey(report.outcome))}
          </span>
          <span
            className={`font-display text-xs font-semibold tabular-nums ${
              delta >= 0 ? 'text-primary-light' : 'text-danger'
            }`}
          >
            {t('camp.rating_shift', { delta: formatRatingDelta(bout.ratingBefore, bout.ratingAfter) })}
          </span>
          {typeof bout.trainingGained === 'number' && bout.trainingGained > 0 && (
            <span className="text-xs tabular-nums text-text-dim">
              +{t('camp.points_short', { points: bout.trainingGained })}
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 border-y border-border py-3">
        <ReportStat label={t('camp.stat_captures')} campValue={report.campStats.captures} opponentValue={report.opponentStats.captures} />
        <ReportStat label={t('camp.stat_checks')} campValue={report.campStats.checks} opponentValue={report.opponentStats.checks} />
        <ReportStat label={t('camp.stat_peak_lead')} campValue={report.campStats.maxMaterialLead} opponentValue={report.opponentStats.maxMaterialLead} />
      </div>

      <p className="text-xs tabular-nums text-text-dim">
        {t('camp.report_plies', { count: report.moveCount })}
      </p>

      {report.outcome === 'draw' && (
        <p className="text-xs text-text-dim">{t('camp.draw_note')}</p>
      )}

      <div className="text-sm">
        <p className="mb-1 font-medium text-text-bright">{t('camp.turning_point_title')}</p>
        <TurningPointNote turningPoint={report.turningPoint} campName={campName} opponentName={bout.opponentName} />
      </div>

      {report.moves.length > 0 && (
        <div className="border-t border-border pt-3">
          <p className="mb-2 text-sm font-medium text-text-bright">{t('camp.replay_title')}</p>
          <CampReplay moves={report.moves} campSide={bout.campSide} />
        </div>
      )}
    </div>
  );
}
