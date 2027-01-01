import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { createEmptyBoard, createInitialBoard } from '@shared/engine';
import {
  COORDINATE_ROUND_DURATION_MS,
  clickCoordinateSquare,
  createIdleCoordinateRound,
  endCoordinateRound,
  startCoordinateRound,
  submitCoordinateName,
  tickCoordinateRound,
  type CoordinateTrainingMode,
  type CoordinateTrainingPreferences,
  type CoordinateTrainingRoundState,
  type CoordinateTrainingSide,
  type CoordinateTrainingTimeControl,
} from '@shared/coordinateTraining';
import {
  ENGLISH_BOARD_FILES,
  THAI_BOARD_FILES,
  formatFileLabel,
  formatSquareLabel,
} from '@shared/boardNotation';
import type { PieceColor, Position } from '@shared/types';
import type { SquareHighlight } from '../lib/boardTypes';
import Board from './Board';
import Header from './Header';
import { useAuth } from '../lib/auth';
import {
  DEFAULT_COORDINATE_PREFERENCES,
  applyCoordinateRoundResult,
  fetchRemoteCoordinateStats,
  mergeCoordinateStats,
  putRemoteCoordinateStats,
  readStoredCoordinatePreferences,
  readStoredCoordinateStats,
  writeStoredCoordinatePreferences,
  writeStoredCoordinateStats,
} from '../lib/coordinateTrainingProgress';
import { useTranslation, type TranslateFn } from '../lib/i18n';
import type { Language } from '../lib/i18nRuntime';

const CURRENT_HIGHLIGHT = 'rgba(98, 153, 36, 0.55)';
const NEXT_HIGHLIGHT = 'rgba(120, 120, 120, 0.4)';
const MISS_HIGHLIGHT = 'rgba(177, 51, 39, 0.55)';
const RANKS = ['1', '2', '3', '4', '5', '6', '7', '8'] as const;

function modeFromHash(hash: string): CoordinateTrainingMode | null {
  if (hash === '#name') return 'nameSquare';
  if (hash === '#find') return 'findSquare';
  return null;
}

function remainingMs(round: CoordinateTrainingRoundState, now: number): number {
  if (round.status !== 'playing' || round.timeControl !== 'thirtySeconds') {
    return COORDINATE_ROUND_DURATION_MS;
  }
  return Math.max(0, round.startedAt + COORDINATE_ROUND_DURATION_MS - now);
}

function formatTenths(ms: number): string {
  return (ms / 1000).toFixed(1);
}

function CoordinateBoardPanel({
  board,
  orientation,
  preferences,
  playing,
  highlights,
  missFlash,
  lang,
  elapsedRatio,
  onSquareClick,
}: {
  board: ReturnType<typeof createInitialBoard>;
  orientation: PieceColor;
  preferences: CoordinateTrainingPreferences;
  playing: Extract<CoordinateTrainingRoundState, { status: 'playing' }> | null;
  highlights: SquareHighlight[] | undefined;
  missFlash: boolean;
  lang: Language;
  elapsedRatio: number;
  onSquareClick: (pos: Position) => void;
}) {
  return (
    <section className="coordinate-board-frame relative mx-auto w-full min-w-0 max-w-[min(100%,35rem,calc(100dvh-12rem))]">
      <Board
        board={board}
        playerColor={orientation}
        isMyTurn={false}
        legalMoves={[]}
        selectedSquare={null}
        lastMove={null}
        isCheck={false}
        checkSquare={null}
        onSquareClick={onSquareClick}
        onPieceDrop={() => undefined}
        clickOnly
        showCoordinates={preferences.showCoordinates}
        coordinatesOnEverySquare={preferences.showCoordinatesOnEverySquare}
        squareHighlights={highlights}
      />
      {playing?.mode === 'findSquare' && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="flex flex-col items-center rounded-card border border-border bg-surface-alt/95 px-5 py-3 shadow-lg">
            <div className="text-5xl font-black tracking-tight text-text-bright" data-testid="coordinate-current">
              {formatSquareLabel(playing.current, lang)}
            </div>
            <div className="mt-1 text-sm font-semibold text-text-dim" data-testid="coordinate-next">
              {formatSquareLabel(playing.next, lang)}
            </div>
          </div>
        </div>
      )}
      {playing?.timeControl === 'thirtySeconds' && (
        <div className="mt-2 h-2 overflow-hidden rounded bg-surface-alt" data-testid="coordinate-progress">
          <div
            className={`h-full ${missFlash || playing.wrong > 0 ? 'bg-red-600' : 'bg-emerald-600'}`}
            style={{ width: `${elapsedRatio * 100}%` }}
          />
        </div>
      )}
    </section>
  );
}

function CoordinateScorePanel({
  t,
  score,
  missFlash,
  playing,
  idle,
  orientation,
  remaining,
  timeUrgent,
  bestScore,
  currentTarget,
}: {
  t: TranslateFn;
  score: number;
  missFlash: boolean;
  playing: Extract<CoordinateTrainingRoundState, { status: 'playing' }> | null;
  idle: boolean;
  orientation: PieceColor;
  remaining: number;
  timeUrgent: boolean;
  bestScore: number;
  currentTarget: string | null;
}) {
  return (
    <div className="rounded-card border border-border bg-surface-alt p-4">
      <div className="text-sm text-text-dim">{t('coordinate.score')}</div>
      <div
        className={`text-4xl font-bold ${missFlash ? 'text-red-500' : 'text-text-bright'}`}
        data-testid="coordinate-score"
      >
        {score}
      </div>
      <div className="mt-1 text-sm text-text-dim">
        {t('coordinate.best')}: <span data-testid="coordinate-best">{bestScore}</span>
      </div>
      {playing?.mode === 'findSquare' && currentTarget && (
        <p className="mt-3 rounded-control border border-border bg-surface px-3 py-2 text-sm font-semibold text-text-bright" data-testid="coordinate-prompt">
          {t('coordinate.target', { square: currentTarget })}
        </p>
      )}
      {playing?.timeControl === 'thirtySeconds' && (
        <div className="mt-3">
          <div className="text-xs uppercase tracking-wide text-text-dim">{t('coordinate.time_left')}</div>
          <div className={`text-2xl font-semibold ${timeUrgent ? 'text-orange-500' : 'text-text-bright'}`} data-testid="coordinate-time">
            {formatTenths(remaining)}
          </div>
        </div>
      )}
      {!idle && (
        <p className="mt-2 text-sm text-text-dim">
          {orientation === 'white' ? t('coordinate.play_white') : t('coordinate.play_black')}
        </p>
      )}
    </div>
  );
}

function CoordinatePreferencesPanel({
  t,
  preferences,
  files,
  onMode,
  onPreferences,
  onToggleAxis,
  onStart,
  active,
}: {
  t: TranslateFn;
  preferences: CoordinateTrainingPreferences;
  files: readonly string[];
  onMode: (mode: CoordinateTrainingMode) => void;
  onPreferences: (updater: (current: CoordinateTrainingPreferences) => CoordinateTrainingPreferences) => void;
  onToggleAxis: (axis: 'files' | 'ranks', index: number) => void;
  onStart: () => void;
  active: boolean;
}) {
  const selectedFiles = new Set(preferences.files ?? []);
  const selectedRanks = new Set(preferences.ranks ?? []);
  return (
    <div className="flex flex-col gap-3 rounded-card border border-border bg-surface-alt p-4">
      <fieldset>
        <legend className="mb-2 text-sm font-semibold text-text-bright">{t('coordinate.mode')}</legend>
        <div className="flex flex-wrap gap-2">
          <button type="button" aria-pressed={preferences.mode === 'findSquare'} className={`ui-btn-secondary min-h-11 px-3 py-2 text-sm ${preferences.mode === 'findSquare' ? 'ring-2 ring-accent' : ''}`} onClick={() => onMode('findSquare')} title={t('coordinate.find_help')}>
            {t('coordinate.find')}
          </button>
          <button type="button" aria-pressed={preferences.mode === 'nameSquare'} className={`ui-btn-secondary min-h-11 px-3 py-2 text-sm ${preferences.mode === 'nameSquare' ? 'ring-2 ring-accent' : ''}`} onClick={() => onMode('nameSquare')} title={t('coordinate.name_help')}>
            {t('coordinate.name')}
          </button>
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-2 text-sm font-semibold text-text-bright">{t('coordinate.time')}</legend>
        <div className="flex flex-wrap gap-2">
          {(['untimed', 'thirtySeconds'] as CoordinateTrainingTimeControl[]).map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={preferences.timeControl === value}
              className={`ui-btn-secondary min-h-11 px-3 py-2 text-sm ${preferences.timeControl === value ? 'ring-2 ring-accent' : ''}`}
              onClick={() => onPreferences((current) => ({ ...current, timeControl: value }))}
            >
              {value === 'untimed' ? '∞' : '0:30'}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-2 text-sm font-semibold text-text-bright">{t('coordinate.side')}</legend>
        <div className="flex flex-wrap gap-2">
          {(['white', 'random', 'black'] as CoordinateTrainingSide[]).map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={preferences.side === value}
              className={`ui-btn-secondary min-h-11 px-3 py-2 text-sm ${preferences.side === value ? 'ring-2 ring-accent' : ''}`}
              onClick={() => onPreferences((current) => ({ ...current, side: value }))}
            >
              {t(`coordinate.side_${value}`)}
            </button>
          ))}
        </div>
      </fieldset>
      {preferences.mode === 'findSquare' && (
        <label className="flex items-center gap-2 text-sm text-text-bright">
          <input
            type="checkbox"
            checked={preferences.files !== null || preferences.ranks !== null}
            onChange={(event) => onPreferences((current) => ({
              ...current,
              files: event.target.checked ? [] : null,
              ranks: event.target.checked ? [] : null,
            }))}
          />
          {t('coordinate.practice_files')}
        </label>
      )}
      {preferences.mode === 'findSquare' && (preferences.files !== null || preferences.ranks !== null) && (
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap gap-1">
            {files.map((file, index) => (
              <button
                key={file}
                type="button"
                className={`ui-btn-secondary min-h-11 px-2 py-1 text-sm ${selectedFiles.has(index) ? 'ring-2 ring-accent' : ''}`}
                onClick={() => onToggleAxis('files', index)}
              >
                {file}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-1">
            {RANKS.map((rank, index) => (
              <button
                key={rank}
                type="button"
                className={`ui-btn-secondary min-h-11 px-2 py-1 text-sm ${selectedRanks.has(index) ? 'ring-2 ring-accent' : ''}`}
                onClick={() => onToggleAxis('ranks', index)}
              >
                {rank}
              </button>
            ))}
          </div>
        </div>
      )}
      <label className="flex items-center gap-2 text-sm text-text-bright">
        <input
          type="checkbox"
          checked={preferences.showCoordinates}
          onChange={(event) => onPreferences((current) => ({
            ...current,
            showCoordinates: event.target.checked,
            showCoordinatesOnEverySquare: event.target.checked ? current.showCoordinatesOnEverySquare : false,
          }))}
        />
        {t('coordinate.show_coordinates')}
      </label>
      <label className="flex items-center gap-2 text-sm text-text-bright">
        <input
          type="checkbox"
          checked={preferences.showCoordinatesOnEverySquare}
          disabled={!preferences.showCoordinates}
          onChange={(event) => onPreferences((current) => ({
            ...current,
            showCoordinatesOnEverySquare: event.target.checked,
          }))}
        />
        {t('coordinate.coords_every_square')}
      </label>
      <label className="flex items-center gap-2 text-sm text-text-bright">
        <input
          type="checkbox"
          checked={preferences.showPieces}
          onChange={(event) => onPreferences((current) => ({ ...current, showPieces: event.target.checked }))}
        />
        {t('coordinate.show_pieces')}
      </label>
      <button type="button" className="ui-btn-primary min-h-11 px-4 py-2" onClick={onStart} data-testid="coordinate-start">
        {active ? t('coordinate.restart') : t('coordinate.start')}
      </button>
    </div>
  );
}

function CoordinateNamePanel({
  t,
  lang,
  idle,
  nameInput,
  inputRef,
  onNameChange,
  onStart,
  onFileButton,
  onRankButton,
}: {
  t: TranslateFn;
  lang: Language;
  idle: boolean;
  nameInput: string;
  inputRef: RefObject<HTMLInputElement | null>;
  onNameChange: (value: string) => void;
  onStart: () => void;
  onFileButton: (file: string) => void;
  onRankButton: (rank: string) => void;
}) {
  const files = lang === 'th' ? THAI_BOARD_FILES : ENGLISH_BOARD_FILES;
  return (
    <div className="flex flex-col gap-2 rounded-card border border-border bg-surface-alt p-4">
      {idle && <p className="text-sm text-text-dim">{t('coordinate.press_enter')}</p>}
      <input
        ref={inputRef}
        value={nameInput}
        onChange={(event) => onNameChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && idle) onStart();
        }}
        className="rounded border border-border bg-surface px-3 py-2 text-lg"
        aria-label={t('coordinate.name_input')}
        data-testid="coordinate-name-input"
        autoCapitalize="off"
        autoCorrect="off"
      />
      <div className="flex flex-wrap gap-1">
        {files.map((file, index) => (
          <button key={file} type="button" className="ui-btn-secondary min-h-11 px-2 py-1 text-sm" onClick={() => onFileButton(file)}>
            {formatFileLabel(index, lang)}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-1">
        {RANKS.map((rank) => (
          <button key={rank} type="button" className="ui-btn-secondary min-h-11 px-2 py-1 text-sm" onClick={() => onRankButton(rank)}>
            {rank}
          </button>
        ))}
      </div>
    </div>
  );
}

function useCoordinateTrainingScreen() {
  const { t, lang } = useTranslation();
  const { user } = useAuth();
  const [preferences, setPreferences] = useState<CoordinateTrainingPreferences>(() => {
    const stored = typeof window === 'undefined' ? DEFAULT_COORDINATE_PREFERENCES : readStoredCoordinatePreferences();
    const hashed = typeof window === 'undefined' ? null : modeFromHash(window.location.hash);
    return hashed ? { ...stored, mode: hashed } : stored;
  });
  const [stats, setStats] = useState(() => readStoredCoordinateStats());
  const recordedRound = useRef<string | null>(null);
  const [round, setRound] = useState<CoordinateTrainingRoundState>(createIdleCoordinateRound);
  const [now, setNow] = useState(() => Date.now());
  const [missFlash, setMissFlash] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [announcement, setAnnouncement] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const pendingFile = useRef<string | null>(null);
  const missTimer = useRef<number | null>(null);

  const playing = round.status === 'playing' ? round : null;
  const delaying = round.status === 'delaying';
  const idle = round.status === 'idle' || round.status === 'ended';
  const orientation = round.status === 'idle' ? 'white' : round.orientation;
  const board = preferences.showPieces ? createInitialBoard() : createEmptyBoard();
  const files = lang === 'th' ? THAI_BOARD_FILES : ENGLISH_BOARD_FILES;

  const flashMiss = useCallback(() => {
    setMissFlash(true);
    if (missTimer.current !== null) window.clearTimeout(missTimer.current);
    missTimer.current = window.setTimeout(() => setMissFlash(false), 500);
  }, []);

  const applyRound = useCallback((next: CoordinateTrainingRoundState, previous: CoordinateTrainingRoundState) => {
    setRound(next);
    if (next.status === 'ended' && previous.status !== 'ended') {
      setAnnouncement(t('coordinate.round_end', { score: next.result.correct }));
    }
    if (next.status === 'playing' && previous.status !== 'playing') {
      setAnnouncement(t('coordinate.target', { square: formatSquareLabel(next.current, lang) }));
    }
  }, [lang, t]);

  useEffect(() => {
    writeStoredCoordinatePreferences(preferences);
  }, [preferences]);

  useEffect(() => {
    if (!user) return undefined;
    let cancelled = false;
    void fetchRemoteCoordinateStats().then((remote) => {
      if (cancelled || !remote) return;
      setStats((local) => {
        const merged = mergeCoordinateStats(local, remote);
        writeStoredCoordinateStats(merged);
        void putRemoteCoordinateStats(merged);
        return merged;
      });
    });
    return () => {
      cancelled = true;
    };
  }, [user]);

  useEffect(() => {
    if (round.status !== 'delaying' && round.status !== 'playing') return undefined;
    const timer = window.setInterval(() => {
      const stamp = Date.now();
      setNow(stamp);
      setRound((current) => tickCoordinateRound(current, stamp, Math.random));
    }, 50);
    const onVisible = () => {
      const stamp = Date.now();
      setNow(stamp);
      setRound((current) => tickCoordinateRound(current, stamp, Math.random));
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [round.status]);

  useEffect(() => {
    if (round.status !== 'ended') return;
    const stamp = `${round.result.mode}:${round.result.correct}:${round.result.wrong}:${round.result.durationMs}`;
    if (recordedRound.current === stamp) return;
    recordedRound.current = stamp;
    setStats((current) => {
      const next = applyCoordinateRoundResult(current, round.result, Date.now());
      writeStoredCoordinateStats(next);
      if (user) void putRemoteCoordinateStats(next);
      return next;
    });
  }, [round, user]);

  useEffect(() => {
    if (playing?.mode === 'nameSquare') inputRef.current?.focus();
  }, [playing?.mode, playing?.current.row, playing?.current.col]);

  useEffect(() => () => {
    if (missTimer.current !== null) window.clearTimeout(missTimer.current);
  }, []);

  const startRound = () => {
    const stamp = Date.now();
    const next = startCoordinateRound(round, preferences, stamp, Math.random);
    applyRound(next, round);
    setNameInput('');
    pendingFile.current = null;
    setMissFlash(false);
    window.history.replaceState(null, '', preferences.mode === 'nameSquare' ? '#name' : '#find');
  };

  const endRound = () => {
    applyRound(endCoordinateRound(round, Date.now()), round);
  };

  const onSquareClick = (pos: Position) => {
    if (!playing || playing.mode !== 'findSquare') return;
    const next = clickCoordinateSquare(playing, pos, Date.now(), Math.random);
    if (next.status === 'playing' && next.wrong > playing.wrong) {
      flashMiss();
      setAnnouncement(t('coordinate.incorrect'));
    } else if (next.status === 'playing' && next.correct > playing.correct) {
      setAnnouncement(t('coordinate.correct', { square: formatSquareLabel(next.current, lang) }));
    }
    applyRound(next, playing);
  };

  const submitName = (raw: string) => {
    if (!playing || playing.mode !== 'nameSquare') return;
    const next = submitCoordinateName(playing, raw, lang, Date.now(), Math.random);
    setNameInput('');
    pendingFile.current = null;
    if (next.status === 'playing' && next.wrong > playing.wrong) {
      flashMiss();
      setAnnouncement(t('coordinate.incorrect'));
    } else if (next.status === 'playing' && next.correct > playing.correct) {
      setAnnouncement(t('coordinate.correct', { square: formatSquareLabel(next.current, lang) }));
    }
    applyRound(next, playing);
  };

  const onNameChange = (value: string) => {
    setNameInput(value);
    if (value.trim().length >= 2) submitName(value);
  };

  const onFileButton = (file: string) => {
    pendingFile.current = file;
    setNameInput(file);
  };

  const onRankButton = (rank: string) => {
    if (!pendingFile.current) return;
    submitName(`${pendingFile.current}${rank}`);
  };

  const highlights = useMemo(() => {
    if (!playing || playing.mode !== 'nameSquare') return undefined;
    return [
      { pos: playing.next, color: NEXT_HIGHLIGHT },
      { pos: playing.current, color: missFlash ? MISS_HIGHLIGHT : CURRENT_HIGHLIGHT },
    ];
  }, [missFlash, playing]);

  const score = playing ? playing.correct : round.status === 'ended' ? round.result.correct : 0;
  const remaining = remainingMs(round, now);
  const elapsedRatio = playing && playing.timeControl === 'thirtySeconds'
    ? Math.min(1, (COORDINATE_ROUND_DURATION_MS - remaining) / COORDINATE_ROUND_DURATION_MS)
    : 0;
  const timeUrgent = remaining <= 5000;

  const setMode = (mode: CoordinateTrainingMode) => {
    setPreferences((current) => ({ ...current, mode }));
    window.history.replaceState(null, '', mode === 'nameSquare' ? '#name' : '#find');
  };

  const toggleAxis = (axis: 'files' | 'ranks', index: number) => {
    setPreferences((current) => {
      const selected = new Set(current[axis] ?? []);
      if (selected.has(index)) selected.delete(index);
      else selected.add(index);
      const next = [...selected].sort((left, right) => left - right);
      return { ...current, [axis]: next.length === 0 ? null : next };
    });
  };

  return {
    t,
    lang,
    preferences,
    setPreferences,
    playing,
    delaying,
    idle,
    orientation,
    board,
    files,
    highlights,
    missFlash,
    elapsedRatio,
    score,
    remaining,
    timeUrgent,
    bestScore: preferences.mode === 'findSquare' ? stats.bestFindSquareTimedScore : stats.bestNameSquareTimedScore,
    ended: round.status === 'ended',
    result: round.status === 'ended' ? round.result : null,
    currentTarget: playing ? formatSquareLabel(playing.current, lang) : null,
    nameInput,
    inputRef,
    announcement,
    startRound,
    endRound,
    onSquareClick,
    onNameChange,
    onFileButton,
    onRankButton,
    setMode,
    toggleAxis,
  };
}

function CoordinateResultPanel({
  t,
  correct,
  wrong,
  bestScore,
  onPlayAgain,
}: {
  t: TranslateFn;
  correct: number;
  wrong: number;
  bestScore: number;
  onPlayAgain: () => void;
}) {
  const total = correct + wrong;
  const accuracy = total === 0 ? 0 : Math.round((correct / total) * 100);
  return (
    <div className="rounded-card border border-border bg-surface-alt p-4" data-testid="coordinate-result">
      <h2 className="text-base font-bold text-text-bright">{t('coordinate.round_result')}</h2>
      <dl className="mt-2 grid grid-cols-2 gap-2 text-sm">
        <dt className="text-text-dim">{t('coordinate.score')}</dt>
        <dd className="text-right font-semibold text-text-bright">{correct}</dd>
        <dt className="text-text-dim">{t('coordinate.accuracy')}</dt>
        <dd className="text-right font-semibold text-text-bright">{accuracy}%</dd>
        <dt className="text-text-dim">{t('coordinate.best')}</dt>
        <dd className="text-right font-semibold text-text-bright">{bestScore}</dd>
      </dl>
      <button type="button" className="ui-btn-primary mt-3 min-h-11 w-full px-4 py-2" onClick={onPlayAgain}>
        {t('coordinate.play_again')}
      </button>
    </div>
  );
}

export default function CoordinateTrainingPage() {
  const screen = useCoordinateTrainingScreen();
  return (
    <div className="flex min-h-screen flex-col bg-surface">
      <Header active="puzzles" subtitle={screen.t('coordinate.title')} />
      <main id="main-content" className="coordinate-grid mx-auto grid w-full max-w-5xl flex-1 grid-cols-1 items-start gap-5 px-4 py-6 md:grid-cols-[minmax(0,1fr)_20rem] lg:grid-cols-[minmax(0,1fr)_24rem]">
        <CoordinateBoardPanel
          board={screen.board}
          orientation={screen.orientation}
          preferences={screen.preferences}
          playing={screen.playing}
          highlights={screen.highlights}
          missFlash={screen.missFlash}
          lang={screen.lang}
          elapsedRatio={screen.elapsedRatio}
          onSquareClick={screen.onSquareClick}
        />
        <aside className="coordinate-aside flex w-full min-w-0 flex-col gap-4">
          <CoordinateScorePanel
            t={screen.t}
            score={screen.score}
            missFlash={screen.missFlash}
            playing={screen.playing}
            idle={screen.idle}
            orientation={screen.orientation}
            remaining={screen.remaining}
            timeUrgent={screen.timeUrgent}
            bestScore={screen.bestScore}
            currentTarget={screen.currentTarget}
          />
          {screen.ended && screen.result && (
            <CoordinateResultPanel
              t={screen.t}
              correct={screen.result.correct}
              wrong={screen.result.wrong}
              bestScore={screen.bestScore}
              onPlayAgain={screen.startRound}
            />
          )}
          {!screen.idle && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="ui-btn-secondary min-h-11 flex-1 px-4 py-2"
                onClick={screen.endRound}
                data-testid="coordinate-stop"
              >
                {screen.t('coordinate.stop')}
              </button>
              <button
                type="button"
                className="ui-btn-secondary min-h-11 flex-1 px-4 py-2"
                onClick={screen.startRound}
                data-testid="coordinate-restart"
              >
                {screen.t('coordinate.restart')}
              </button>
            </div>
          )}
          <CoordinatePreferencesPanel
            t={screen.t}
            preferences={screen.preferences}
            files={screen.files}
            onMode={screen.setMode}
            onPreferences={screen.setPreferences}
            onToggleAxis={screen.toggleAxis}
            onStart={screen.startRound}
            active={!screen.idle}
          />
          {(screen.idle || screen.playing?.mode === 'nameSquare' || screen.delaying) && screen.preferences.mode === 'nameSquare' && (
            <CoordinateNamePanel
              t={screen.t}
              lang={screen.lang}
              idle={screen.idle}
              nameInput={screen.nameInput}
              inputRef={screen.inputRef}
              onNameChange={screen.onNameChange}
              onStart={screen.startRound}
              onFileButton={screen.onFileButton}
              onRankButton={screen.onRankButton}
            />
          )}
        </aside>
      </main>
      <div className="sr-only" aria-live="polite">{screen.announcement}</div>
    </div>
  );
}
