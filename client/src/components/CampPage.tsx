import { useEffect, useMemo, useState } from 'react';
import Header from './Header';
import Board from './Board';
import { useTranslation } from '../lib/i18n';
import {
  useCampBoutMutation,
  useCampQuery,
  useSaveCampMutation,
  type CampBoutDto,
  type CampDto,
  type CampProfileInput,
  type HouseOpponentDto,
} from '../queries/camp';
import {
  CAMP_ARCHETYPES,
  getCampArchetype,
  type CampArchetypeId,
  type CampStyle,
} from '@shared/campMode';
import { createInitialGameState, makeMove } from '@shared/engine';
import type { GameState, Move, PieceColor } from '@shared/types';

const ARCHETYPE_NAME_KEY: Record<CampArchetypeId, string> = {
  mat: 'camp.archetype_mat_name',
  tae: 'camp.archetype_tae_name',
  khao: 'camp.archetype_khao_name',
  fimeu: 'camp.archetype_fimeu_name',
};

const ARCHETYPE_TAGLINE_KEY: Record<CampArchetypeId, string> = {
  mat: 'camp.archetype_mat_tagline',
  tae: 'camp.archetype_tae_tagline',
  khao: 'camp.archetype_khao_tagline',
  fimeu: 'camp.archetype_fimeu_tagline',
};

const ARCHETYPE_ACCENT: Record<CampArchetypeId, string> = {
  mat: 'bg-danger/15 text-danger border-danger/40',
  tae: 'bg-primary/15 text-primary-light border-primary/40',
  khao: 'bg-accent/15 text-accent border-accent/40',
  fimeu: 'bg-surface-hover text-text-bright border-border',
};

function formatStyleValue(value: number): string {
  return value.toFixed(2);
}

function CampForm({
  initial,
  saving,
  onSave,
  onCancel,
}: {
  initial?: CampDto | null;
  saving: boolean;
  onSave: (profile: CampProfileInput) => void;
  onCancel?: () => void;
}) {
  const { t } = useTranslation();
  const initialArchetype: CampArchetypeId = initial?.archetype ?? 'fimeu';
  const initialStyle = initial?.style ?? getCampArchetype(initialArchetype).defaults;
  const [name, setName] = useState(initial?.name ?? '');
  const [archetype, setArchetype] = useState<CampArchetypeId>(initialArchetype);
  const [style, setStyle] = useState<CampStyle>(initialStyle);
  const [error, setError] = useState<string | null>(null);

  const selectArchetype = (next: CampArchetypeId) => {
    setArchetype(next);
    setStyle(getCampArchetype(next).defaults);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setError(t('camp.name_too_short'));
      return;
    }
    setError(null);
    onSave({
      name: trimmed,
      archetype,
      aggression: style.aggression,
      caution: style.caution,
      trickiness: style.trickiness,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="rounded-card border border-border bg-surface-alt/80 p-4 sm:p-6 space-y-5">
      <div>
        <label htmlFor="camp-name" className="block text-sm font-semibold text-text-bright mb-2">
          {t('camp.name_label')}
        </label>
        <input
          id="camp-name"
          type="text"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={24}
          placeholder={t('camp.name_placeholder')}
          className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-text-bright placeholder:text-text-dim/70 focus:border-primary focus:outline-none"
        />
      </div>

      <div>
        <span className="block text-sm font-semibold text-text-bright mb-2">{t('camp.archetype_label')}</span>
        <div className="grid gap-2 sm:grid-cols-2">
          {CAMP_ARCHETYPES.map((definition) => {
            const selected = definition.id === archetype;
            return (
              <button
                type="button"
                key={definition.id}
                onClick={() => selectArchetype(definition.id)}
                className={`rounded-lg border px-3 py-3 text-left transition-colors ${
                  selected
                    ? ARCHETYPE_ACCENT[definition.id]
                    : 'border-border bg-surface text-text-dim hover:border-primary/30 hover:text-text-bright'
                }`}
                aria-pressed={selected}
              >
                <span className="block text-sm font-bold">{t(ARCHETYPE_NAME_KEY[definition.id])}</span>
                <span className="mt-1 block text-xs opacity-80">{t(ARCHETYPE_TAGLINE_KEY[definition.id])}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-4">
        {([
          ['aggression', 'camp.slider_aggression'],
          ['caution', 'camp.slider_caution'],
          ['trickiness', 'camp.slider_trickiness'],
        ] as const).map(([key, labelKey]) => (
          <div key={key}>
            <div className="flex items-center justify-between text-sm">
              <label htmlFor={`camp-${key}`} className="font-semibold text-text-bright">
                {t(labelKey)}
              </label>
              <span className="font-mono text-xs text-text-dim">{formatStyleValue(style[key])}</span>
            </div>
            <input
              id={`camp-${key}`}
              type="range"
              min={0}
              max={2}
              step={0.05}
              value={style[key]}
              onChange={(event) => setStyle((previous) => ({ ...previous, [key]: Number(event.target.value) }))}
              className="mt-2 w-full accent-primary"
            />
          </div>
        ))}
      </div>

      {error && (
        <p className="text-sm text-danger" role="alert">{error}</p>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 rounded-lg bg-primary text-white text-sm font-semibold hover:bg-primary-light transition-colors disabled:opacity-60"
        >
          {saving ? t('camp.saving') : initial ? t('camp.save') : t('camp.create')}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2.5 rounded-lg border border-border bg-surface text-sm font-semibold text-text-bright hover:bg-surface-hover transition-colors"
          >
            {t('camp.cancel')}
          </button>
        )}
      </div>
    </form>
  );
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

function BoutReport({ bout, campName }: { bout: CampBoutDto; campName: string }) {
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

function OpponentCard({
  opponent,
  pending,
  onSpar,
}: {
  opponent: HouseOpponentDto;
  pending: boolean;
  onSpar: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface px-3 py-2.5">
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-text-bright">{opponent.name}</p>
        <p className="text-xs text-text-dim">
          {t('camp.opponent_meta', { level: opponent.level, rating: opponent.rating })}
        </p>
      </div>
      <button
        type="button"
        onClick={onSpar}
        disabled={pending}
        className="shrink-0 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary-light transition-colors disabled:opacity-60"
      >
        {pending ? t('camp.sparring') : t('camp.spar')}
      </button>
    </div>
  );
}

export default function CampPage() {
  const { t } = useTranslation();
  const { data, isLoading, isError } = useCampQuery();
  const saveCamp = useSaveCampMutation();
  const playBout = useCampBoutMutation();
  const [editing, setEditing] = useState(false);
  const [selectedBoutId, setSelectedBoutId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const camp = data?.camp ?? null;
  const opponents = data?.opponents ?? [];
  const bouts = data?.bouts ?? [];
  const selectedBout = bouts.find((bout) => bout.id === selectedBoutId) ?? bouts[0] ?? null;

  const handleSave = (profile: CampProfileInput) => {
    setActionError(null);
    saveCamp.mutate(profile, {
      onSuccess: () => setEditing(false),
      onError: (error) => setActionError(error instanceof Error ? error.message : t('camp.error_generic')),
    });
  };

  const handleSpar = (opponent: HouseOpponentDto) => {
    setActionError(null);
    playBout.mutate(opponent.level, {
      onSuccess: (result) => setSelectedBoutId(result.bout.id),
      onError: (error) => setActionError(error instanceof Error ? error.message : t('camp.error_generic')),
    });
  };

  return (
    <div className="min-h-screen bg-surface flex flex-col">
      <Header active="camp" subtitle={t('camp.title')} />

      <main id="main-content" className="flex-1 max-w-5xl mx-auto px-4 sm:px-6 py-4 sm:py-6 w-full">
        <div className="rounded-card border border-border bg-surface-alt/80 px-4 py-4 sm:px-5 sm:py-5 mb-6">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-primary-light">{t('camp.eyebrow')}</p>
          <h1 className="text-2xl sm:text-3xl font-bold text-text-bright mt-2">{t('camp.title')}</h1>
          <p className="text-sm text-text-dim mt-2 max-w-2xl">{t('camp.desc')}</p>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-12">
            <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : isError ? (
          <div className="text-center py-16 rounded-card border border-danger/30 bg-danger/10 px-6">
            <p className="text-danger">{t('camp.error_generic')}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 px-4 py-2 bg-primary text-white rounded-lg"
            >
              {t('common.retry')}
            </button>
          </div>
        ) : !camp ? (
          <CampForm saving={saveCamp.isPending} onSave={handleSave} />
        ) : (
          <div className="grid gap-4 lg:grid-cols-[minmax(0,260px)_minmax(0,1fr)]">
            <div className="space-y-4">
              <div className="rounded-card border border-border bg-surface-alt/80 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-bold text-text-bright truncate">{camp.name}</h2>
                  <span className={`shrink-0 px-2 py-0.5 rounded-full border text-[11px] font-bold ${ARCHETYPE_ACCENT[camp.archetype]}`}>
                    {t(ARCHETYPE_NAME_KEY[camp.archetype])}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div>
                    <p className="text-[11px] uppercase tracking-wide text-text-dim">{t('camp.stats_rating')}</p>
                    <p className="text-sm font-bold text-text-bright">{camp.rating}</p>
                  </div>
                  <div>
                    <p className="text-[11px] uppercase tracking-wide text-text-dim">{t('camp.stats_level')}</p>
                    <p className="text-sm font-bold text-text-bright">{camp.level}</p>
                  </div>
                  <div>
                    <p className="text-[11px] uppercase tracking-wide text-text-dim">{t('camp.stats_record')}</p>
                    <p className="text-sm font-bold text-text-bright">
                      {t('camp.record_value', { wins: camp.wins, losses: camp.losses, draws: camp.draws })}
                    </p>
                  </div>
                </div>
                <div className="pt-2 border-t border-border">
                  <p className="text-xs font-semibold text-text-bright mb-1">{t('camp.style_title')}</p>
                  <p className="text-xs text-text-dim">
                    {t('camp.style_summary', {
                      aggression: formatStyleValue(camp.style.aggression),
                      caution: formatStyleValue(camp.style.caution),
                      trickiness: formatStyleValue(camp.style.trickiness),
                    })}
                  </p>
                </div>
                {!editing && (
                  <button
                    type="button"
                    onClick={() => setEditing(true)}
                    className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs font-semibold text-text-bright hover:bg-surface-hover transition-colors"
                  >
                    {t('camp.edit_style')}
                  </button>
                )}
              </div>

              {editing && (
                <CampForm
                  initial={camp}
                  saving={saveCamp.isPending}
                  onSave={handleSave}
                  onCancel={() => setEditing(false)}
                />
              )}
            </div>

            <div className="space-y-4">
              {actionError && (
                <div className="rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger" role="alert">
                  {actionError}
                </div>
              )}

              {selectedBout && (
                <BoutReport bout={selectedBout} campName={camp.name} />
              )}

              <div className="rounded-card border border-border bg-surface-alt/80 p-4 sm:p-5 space-y-3">
                <div>
                  <h2 className="text-base font-bold text-text-bright">{t('camp.opponents_title')}</h2>
                  <p className="text-xs text-text-dim mt-1">{t('camp.opponents_desc')}</p>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  {opponents.map((opponent) => (
                    <OpponentCard
                      key={opponent.botId}
                      opponent={opponent}
                      pending={playBout.isPending && playBout.variables === opponent.level}
                      onSpar={() => handleSpar(opponent)}
                    />
                  ))}
                </div>
              </div>

              <div className="rounded-card border border-border bg-surface-alt/80 p-4 sm:p-5 space-y-2">
                <h2 className="text-base font-bold text-text-bright">{t('camp.recent_title')}</h2>
                {bouts.length === 0 ? (
                  <p className="text-sm text-text-dim">{t('camp.recent_empty')}</p>
                ) : (
                  <ul className="space-y-1.5">
                    {bouts.map((bout) => (
                      <li key={bout.id}>
                        <button
                          type="button"
                          onClick={() => setSelectedBoutId(bout.id)}
                          className={`flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-sm transition-colors ${
                            selectedBout?.id === bout.id
                              ? 'border-primary/40 bg-primary/10'
                              : 'border-border bg-surface hover:bg-surface-hover'
                          }`}
                        >
                          <span className="truncate text-text-bright">
                            <span className="font-semibold">
                              {bout.outcome === 'win' ? t('camp.bout_win') : bout.outcome === 'loss' ? t('camp.bout_loss') : t('camp.bout_draw')}
                            </span>
                            {' '}{t('camp.vs_opponent', { opponent: bout.opponentName })}
                          </span>
                          <span className="shrink-0 text-xs text-text-dim">
                            {`${bout.ratingBefore} → ${bout.ratingAfter}`}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
