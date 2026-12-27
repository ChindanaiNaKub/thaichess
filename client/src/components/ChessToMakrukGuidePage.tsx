import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getLegalMoves, isInCheck, makeMove } from '@shared/engine';
import type { Board as BoardType, GameState, Position } from '@shared/types';
import Header from './Header';
import Footer from './Footer';
import Board from './Board';
import PieceSVG from './PieceSVG';
import { routes } from '../lib/routes';
import { useTranslation, type Language } from '../lib/i18n';
import {
  GUIDE_COUNTING_LIMITS,
  GUIDE_PIECE_TRANSLATIONS,
  GUIDE_QUIZ_CORRECT,
  GUIDE_QUIZ_OPTIONS,
  GUIDE_STEPS,
  getGuideInitialBoard,
  type Localized,
} from '../lib/chessToMakrukGuide';

function pick(value: Localized, lang: Language): string {
  return value[lang];
}

function createGuideState(board: BoardType): GameState {
  return {
    board: board.map((row) => row.map((piece) => (piece ? { ...piece } : null))),
    turn: 'white',
    moveHistory: [],
    lastMove: null,
    isCheck: isInCheck(board, 'white'),
    isCheckmate: false,
    isStalemate: false,
    isDraw: false,
    gameOver: false,
    winner: null,
    resultReason: null,
    counting: null,
    whiteTime: 0,
    blackTime: 0,
    lastMoveTime: Date.now(),
    moveCount: 0,
  };
}

const COPY = {
  en: {
    eyebrow: 'Chess → Makruk',
    title: 'From chess to Thai chess',
    intro:
      'You already know most of this game. This interactive guide skips the basics you bring from chess and teaches only what changes in Makruk, with a board to try each piece.',
    badges: ['Interactive board', '6 short steps', 'About 6 minutes'],
    progress: 'Guide progress',
    stepLabel: 'Step {current} of {total}',
    boardTitle: 'Try it on the board',
    boardWhite: 'You are White',
    boardDone: 'Move played',
    reset: 'Reset position',
    back: 'Back',
    next: 'Next step',
    finish: 'I’m ready — play',
    refTitle: 'Chess → Makruk cheat sheet',
    refNote: 'Everything that changes, on one card.',
    introCaption: 'Starting position — pawns on rank 3',
    quizTitle: 'Which three do not exist in Makruk?',
    quizSelected: '{count} selected',
    quizCheck: 'Check answer',
    quizCorrect: 'Exactly. No castling, no en passant, no two-square pawn leaps.',
    quizWrong: 'Not quite. Three of the five are chess-only moves.',
    quizTryAgain: 'Choose again',
    countingTableTitle: 'Maximum moves for the stronger side',
    countingTableNote: 'Counting starts when no pawns remain on the board.',
    countingStart: 'Start 16-move countdown',
    countingDemoText: 'One rook gives the stronger side 16 moves. Press start to watch the clock run.',
    countingRunning: '{moves} moves left',
    countingDone: 'Count expired — if there is no checkmate, the game is a draw.',
    countingAgain: 'Run it again',
    completed: 'Completed',
    readyPlayBot: 'Play vs bot',
    readyLessons: 'Try the lesson course',
    readyOnline: 'Play online',
    readyProgress: '{done} of {total} guide steps completed',
    backToGuide: 'Back to guide',
  },
  th: {
    eyebrow: 'หมากรุกสากล → หมากรุกไทย',
    title: 'จากหมากรุกสากลสู่หมากรุกไทย',
    intro:
      'คุณรู้จักเกมนี้ไปแล้วเกือบทั้งหมด หน้านี้จะข้ามพื้นฐานที่คุณมีอยู่แล้ว และสอนเฉพาะสิ่งที่เปลี่ยนไปในหมากรุกไทย พร้อมกระดานให้ลองเดินจริงทุกตัว',
    badges: ['กระดานแบบโต้ตอบ', '6 ขั้นสั้น ๆ', 'ประมาณ 6 นาที'],
    progress: 'ความคืบหน้าของคู่มือ',
    stepLabel: 'ขั้น {current} จาก {total}',
    boardTitle: 'ลองเดินบนกระดาน',
    boardWhite: 'คุณเล่นฝ่ายขาว',
    boardDone: 'เดินแล้ว',
    reset: 'เริ่มตำแหน่งใหม่',
    back: 'ย้อนกลับ',
    next: 'ขั้นถัดไป',
    finish: 'พร้อมแล้ว — ไปเล่น',
    refTitle: 'สรุป หมากรุกสากล → หมากรุกไทย',
    refNote: 'ทุกความต่างที่ต้องรู้ ในการ์ดเดียว',
    introCaption: 'ตำแหน่งเริ่มต้น — เบี้ยอยู่แถว 3',
    quizTitle: 'ข้อไหนไม่มีในหมากรุกไทย เลือก 3 ข้อ',
    quizSelected: 'เลือกแล้ว {count} ข้อ',
    quizCheck: 'ตรวจคำตอบ',
    quizCorrect: 'ถูกต้อง ไม่มีการเข้าป้อม ไม่มี en passant และไม่มีเบี้ยเดินสองช่อง',
    quizWrong: 'ยังไม่ถูก — ในห้าข้อนี้มีสามอย่างที่ไม่มีในหมากรุกไทย',
    quizTryAgain: 'เลือกใหม่อีกครั้ง',
    countingTableTitle: 'จำนวนตาเดินสูงสุดของฝ่ายที่แข็งกว่า',
    countingTableNote: 'การนับเริ่มเมื่อไม่มีเบี้ยเหลือบนกระดาน',
    countingStart: 'เริ่มนับถอยหลัง 16 ตา',
    countingDemoText: 'เรือหนึ่งตัวให้ฝ่ายที่แข็งกว่าเดินได้ 16 ตา กดเริ่มเพื่อดูการนับถอยหลัง',
    countingRunning: 'เหลือ {moves} ตา',
    countingDone: 'ครบ 16 ตาแล้ว — ถ้ายังไม่รุกจน เกมจะเสมอ',
    countingAgain: 'ลองอีกครั้ง',
    completed: 'ผ่านแล้ว',
    readyPlayBot: 'เล่นกับบอท',
    readyLessons: 'เข้าสู่บทเรียน',
    readyOnline: 'เล่นออนไลน์',
    readyProgress: 'ผ่านแล้ว {done} จาก {total} ขั้นของคู่มือ',
    backToGuide: 'กลับไปที่คู่มือ',
  },
} as const;

function interpolate(template: string, params: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(params[key] ?? ''));
}

export default function ChessToMakrukGuidePage() {
  const { lang } = useTranslation();
  const navigate = useNavigate();
  const copy = COPY[lang];

  const [stepIndex, setStepIndex] = useState(0);
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [selectedSquare, setSelectedSquare] = useState<Position | null>(null);
  const [legalMoves, setLegalMoves] = useState<Position[]>([]);
  const [feedback, setFeedback] = useState<'idle' | 'success' | 'error'>('idle');
  const [solvedSteps, setSolvedSteps] = useState<Set<string>>(new Set());
  const [doneSteps, setDoneSteps] = useState<Set<string>>(new Set());
  const [quizSelected, setQuizSelected] = useState<Set<number>>(new Set());
  const [quizResult, setQuizResult] = useState<'idle' | 'success' | 'error'>('idle');
  const [countdown, setCountdown] = useState<number | null>(null);

  const step = GUIDE_STEPS[stepIndex];
  const challenge = step.challenge;
  const initialBoard = useMemo(() => getGuideInitialBoard(), []);

  const clearSelection = useCallback(() => {
    setSelectedSquare(null);
    setLegalMoves([]);
  }, []);

  useEffect(() => {
    setFeedback('idle');
    clearSelection();
    setQuizSelected(new Set());
    setQuizResult('idle');
    setCountdown(null);
    setGameState(challenge ? createGuideState(challenge.board) : null);
  }, [stepIndex, challenge, clearSelection]);

  useEffect(() => {
    if (countdown === null || countdown <= 0) return;
    const timer = window.setTimeout(() => {
      setCountdown((current) => (current === null ? null : current - 1));
    }, 170);
    return () => window.clearTimeout(timer);
  }, [countdown]);

  const markSolved = useCallback((id: string) => {
    setSolvedSteps((previous) => {
      if (previous.has(id)) return previous;
      const next = new Set(previous);
      next.add(id);
      return next;
    });
  }, []);

  const attemptMove = useCallback((from: Position, to: Position) => {
    if (!challenge || !gameState || feedback === 'success') return;

    const piece = gameState.board[from.row][from.col];
    if (!piece || piece.color !== 'white') return;

    const isLegal = getLegalMoves(gameState.board, from).some(
      (move) => move.row === to.row && move.col === to.col,
    );
    if (!isLegal) {
      setFeedback('error');
      clearSelection();
      return;
    }

    const matchesTarget =
      piece.type === challenge.target.type
      && from.row === challenge.target.from.row
      && from.col === challenge.target.from.col
      && (!challenge.target.to || (to.row === challenge.target.to.row && to.col === challenge.target.to.col));

    if (!matchesTarget) {
      setFeedback('error');
      clearSelection();
      return;
    }

    const nextState = makeMove(gameState, from, to);
    if (!nextState) {
      setFeedback('error');
      clearSelection();
      return;
    }

    setGameState(nextState);
    setFeedback('success');
    setSelectedSquare(null);
    setLegalMoves([]);
    markSolved(step.id);
  }, [challenge, clearSelection, feedback, gameState, markSolved, step.id]);

  const handleSquareClick = useCallback((pos: Position) => {
    if (!challenge || !gameState || feedback === 'success') return;

    const alreadySelected = selectedSquare;
    if (alreadySelected && legalMoves.some((move) => move.row === pos.row && move.col === pos.col)) {
      attemptMove(alreadySelected, pos);
      return;
    }

    const piece = gameState.board[pos.row][pos.col];
    if (piece && piece.color === 'white') {
      setSelectedSquare(pos);
      setLegalMoves(getLegalMoves(gameState.board, pos));
      if (feedback === 'error') setFeedback('idle');
      return;
    }

    setSelectedSquare(null);
    setLegalMoves([]);
  }, [attemptMove, challenge, feedback, gameState, legalMoves, selectedSquare]);

  const handlePieceDrop = useCallback((from: Position, to: Position) => {
    attemptMove(from, to);
  }, [attemptMove]);

  const toggleQuizOption = (index: number) => {
    if (quizResult === 'success') return;
    setQuizSelected((previous) => {
      const next = new Set(previous);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
    setQuizResult('idle');
  };

  const checkQuiz = () => {
    const correct = quizSelected.size === GUIDE_QUIZ_CORRECT.size
      && [...quizSelected].every((index) => GUIDE_QUIZ_CORRECT.has(index));
    if (correct) {
      setQuizResult('success');
      markSolved('quiz');
    } else {
      setQuizResult('error');
    }
  };

  const requiresSolve = Boolean(challenge) || step.id === 'quiz';
  const canAdvance = !requiresSolve || solvedSteps.has(step.id);
  const isLastStep = stepIndex === GUIDE_STEPS.length - 1;

  const goNext = () => {
    if (!canAdvance || isLastStep) return;
    setDoneSteps((previous) => new Set(previous).add(step.id));
    setStepIndex((index) => Math.min(index + 1, GUIDE_STEPS.length - 1));
  };

  const goBack = () => {
    if (stepIndex === 0) return;
    setStepIndex((index) => Math.max(index - 1, 0));
  };

  const handleReset = () => {
    if (!challenge) return;
    setGameState(createGuideState(challenge.board));
    setFeedback('idle');
    clearSelection();
  };

  const progressPercent = Math.round(((stepIndex + 1) / GUIDE_STEPS.length) * 100);
  const boardSolved = feedback === 'success';

  const renderStepBody = () => {
    if (step.id === 'quiz') {
      return (
        <div className="mt-6">
          <p className="text-sm font-semibold text-text-bright">{copy.quizTitle}</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {GUIDE_QUIZ_OPTIONS.map((option, index) => {
              const selected = quizSelected.has(index);
              const showCorrect = quizResult === 'success' && selected;
              const showWrong = quizResult === 'error' && selected && !GUIDE_QUIZ_CORRECT.has(index);
              return (
                <button
                  key={option.en}
                  type="button"
                  onClick={() => toggleQuizOption(index)}
                  aria-pressed={selected}
                  className={[
                    'flex min-h-12 items-center gap-3 rounded-lg border px-3 py-2.5 text-left text-sm transition-colors',
                    showCorrect
                      ? 'border-emerald-400/60 bg-emerald-400/10 text-emerald-200'
                      : showWrong
                        ? 'border-red-400/60 bg-red-400/10 text-red-200'
                        : selected
                          ? 'border-accent/60 bg-accent/10 text-text-bright'
                          : 'border-surface-hover/70 bg-surface/60 text-text hover:border-accent/35 hover:bg-surface-hover/40',
                  ].join(' ')}
                >
                  <span
                    aria-hidden
                    className={[
                      'flex h-5 w-5 shrink-0 items-center justify-center rounded border text-[11px] font-bold',
                      selected ? 'border-accent bg-accent text-surface' : 'border-surface-hover bg-surface',
                    ].join(' ')}
                  >
                    {selected ? '✓' : ''}
                  </span>
                  <span>{pick(option, lang)}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={checkQuiz}
              disabled={quizSelected.size === 0 || quizResult === 'success'}
              className="button-accent-contrast rounded-md px-5 py-2.5 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-40"
            >
              {quizResult === 'error' ? copy.quizTryAgain : copy.quizCheck}
            </button>
            <span className="text-xs text-text-dim">
              {interpolate(copy.quizSelected, { count: quizSelected.size })}
            </span>
          </div>

          {quizResult === 'success' && (
            <div role="status" className="mt-4 rounded-lg border border-emerald-400/40 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-100">
              {copy.quizCorrect}
            </div>
          )}
          {quizResult === 'error' && (
            <div role="alert" className="mt-4 rounded-lg border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm text-red-100">
              {copy.quizWrong}
            </div>
          )}
        </div>
      );
    }

    if (step.id === 'counting') {
      const countdownDone = countdown === 0;
      return (
        <div className="mt-6">
          <div className="overflow-hidden rounded-xl border border-surface-hover/70">
            <div className="border-b border-surface-hover/60 bg-surface/60 px-4 py-3">
              <p className="text-sm font-semibold text-text-bright">{copy.countingTableTitle}</p>
              <p className="mt-0.5 text-xs text-text-dim">{copy.countingTableNote}</p>
            </div>
            <ul className="grid grid-cols-2 divide-surface-hover/50 sm:grid-cols-3 sm:divide-x">
              {GUIDE_COUNTING_LIMITS.map((entry) => (
                <li key={entry.moves} className="flex items-baseline justify-between gap-2 px-4 py-3">
                  <span className="text-xs leading-5 text-text">{pick(entry.pieces, lang)}</span>
                  <span className="font-display text-lg font-bold text-text-bright">{entry.moves}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-5 rounded-xl border border-surface-hover/70 bg-surface/40 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm font-semibold text-text-bright">
                {countdown === null
                  ? copy.countingDemoText
                  : countdownDone
                    ? copy.countingDone
                    : interpolate(copy.countingRunning, { moves: countdown })}
              </p>
              <button
                type="button"
                onClick={() => setCountdown(16)}
                className="ui-btn-secondary px-4 py-2 text-xs"
              >
                {countdown === null ? copy.countingStart : countdownDone ? copy.countingAgain : copy.countingStart}
              </button>
            </div>
            <div className="mt-4 grid grid-cols-[repeat(16,minmax(0,1fr))] gap-1" aria-hidden>
              {Array.from({ length: 16 }, (_, index) => (
                <span
                  key={index}
                  className={[
                    'h-2.5 rounded-full transition-colors duration-150',
                    countdown === null || index < countdown
                      ? 'bg-accent/75'
                      : 'bg-surface-hover/80',
                  ].join(' ')}
                />
              ))}
            </div>
          </div>
        </div>
      );
    }

    if (step.id === 'ready') {
      return (
        <div className="mt-6">
          <p className="text-sm text-text-dim">
            {interpolate(copy.readyProgress, {
              done: GUIDE_STEPS.filter((guideStep) => doneSteps.has(guideStep.id) || guideStep.id === 'ready').length,
              total: GUIDE_STEPS.length,
            })}
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => navigate(routes.bot)}
              className="button-accent-contrast rounded-md px-5 py-3 text-sm font-bold"
            >
              {copy.readyPlayBot}
            </button>
            <button
              type="button"
              onClick={() => navigate(routes.lessons)}
              className="ui-btn-secondary px-5 py-3 text-sm"
            >
              {copy.readyLessons}
            </button>
            <button
              type="button"
              onClick={() => navigate(routes.quickPlay)}
              className="ui-btn-secondary px-5 py-3 text-sm"
            >
              {copy.readyOnline}
            </button>
          </div>
        </div>
      );
    }

    return null;
  };

  const renderAside = () => {
    if (challenge && gameState) {
      return (
        <div className="ui-card p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-text-bright">{copy.boardTitle}</p>
              <p className="text-xs text-text-dim">{copy.boardWhite}</p>
            </div>
            <button
              type="button"
              onClick={handleReset}
              className="text-xs font-medium text-text-dim underline-offset-4 transition-colors hover:text-text-bright hover:underline"
            >
              {copy.reset}
            </button>
          </div>

          <div className="mx-auto w-full max-w-[400px]">
            <Board
              board={gameState.board}
              playerColor="white"
              draggableColor="white"
              isMyTurn={!boardSolved}
              legalMoves={legalMoves}
              selectedSquare={selectedSquare}
              lastMove={gameState.lastMove}
              isCheck={gameState.isCheck}
              checkSquare={null}
              onSquareClick={handleSquareClick}
              onPieceDrop={handlePieceDrop}
              disabled={boardSolved}
              squareHighlights={
                challenge.highlight && !boardSolved
                  ? [{ pos: challenge.highlight, color: 'rgba(232, 184, 84, 0.36)' }]
                  : undefined
              }
            />
          </div>

          <p className="mt-4 text-center text-sm leading-6 text-text">{pick(challenge.hint, lang)}</p>

          {feedback === 'success' && (
            <div role="status" className="mt-3 rounded-lg border border-emerald-400/40 bg-emerald-400/10 px-4 py-3 text-sm leading-6 text-emerald-100">
              {pick(challenge.success, lang)}
            </div>
          )}
          {feedback === 'error' && (
            <div role="alert" className="mt-3 rounded-lg border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm leading-6 text-red-100">
              {pick(challenge.error, lang)}
            </div>
          )}
          {feedback === 'success' && (
            <p className="mt-2 text-center text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-300/80">
              {copy.boardDone}
            </p>
          )}
        </div>
      );
    }

    if (step.id === 'counting') {
      return (
        <div className="ui-card p-4 sm:p-5">
          <p className="text-sm font-semibold text-text-bright">{copy.refTitle}</p>
          <p className="mt-1 text-xs leading-5 text-text-dim">{copy.refNote}</p>
          <PieceTranslationList lang={lang} />
        </div>
      );
    }

    return (
      <div className="space-y-4">
        <div className="ui-card p-4 sm:p-5">
          <p className="text-sm font-semibold text-text-bright">{copy.refTitle}</p>
          <p className="mt-1 text-xs leading-5 text-text-dim">{copy.refNote}</p>
          <PieceTranslationList lang={lang} />
        </div>
        <figure className="overflow-hidden rounded-[18px] border border-surface-hover/60 bg-surface-alt/60 p-3">
          <div className="mx-auto w-full max-w-[260px]">
            <Board
              board={initialBoard}
              playerColor="white"
              isMyTurn={false}
              legalMoves={[]}
              selectedSquare={null}
              lastMove={null}
              isCheck={false}
              checkSquare={null}
              onSquareClick={() => {}}
              onPieceDrop={() => {}}
              disabled
            />
          </div>
          <figcaption className="mt-2 text-center text-xs text-text-dim">{copy.introCaption}</figcaption>
        </figure>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-surface flex flex-col">
      <Header active="lessons" subtitle={copy.eyebrow} />

      <main id="main-content" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <header className="max-w-3xl">
          <p className="ui-eyebrow text-accent-text">{copy.eyebrow}</p>
          <h1 className="ui-title mt-2 font-display text-3xl font-bold tracking-tight text-text-bright sm:text-4xl">
            {copy.title}
          </h1>
          <p className="ui-body mt-3 max-w-2xl text-sm leading-7 sm:text-base">{copy.intro}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {copy.badges.map((badge) => (
              <span
                key={badge}
                className="rounded-full border border-surface-hover/70 bg-surface-alt/70 px-3 py-1 text-xs font-medium text-text-dim"
              >
                {badge}
              </span>
            ))}
          </div>
        </header>

        <section className="mt-7">
          <div className="flex items-center justify-between gap-3 text-xs text-text-dim">
            <span>{interpolate(copy.stepLabel, { current: stepIndex + 1, total: GUIDE_STEPS.length })}</span>
            <span>{progressPercent}%</span>
          </div>
          <div
            role="progressbar"
            aria-label={copy.progress}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progressPercent}
            className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-surface-hover/70"
          >
            <div
              className="h-full rounded-full bg-accent transition-[width] duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          <nav aria-label={copy.progress} className="mt-4 flex gap-2 overflow-x-auto pb-1">
            {GUIDE_STEPS.map((guideStep, index) => {
              const active = index === stepIndex;
              const done = doneSteps.has(guideStep.id);
              return (
                <button
                  key={guideStep.id}
                  type="button"
                  onClick={() => setStepIndex(index)}
                  aria-current={active ? 'step' : undefined}
                  className={[
                    'flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
                    active
                      ? 'border-accent/60 bg-accent/12 text-text-bright'
                      : done
                        ? 'border-emerald-400/35 bg-emerald-400/8 text-emerald-200/90'
                        : 'border-surface-hover/70 bg-surface-alt/60 text-text-dim hover:border-accent/35 hover:text-text',
                  ].join(' ')}
                >
                  <span
                    aria-hidden
                    className={[
                      'flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-bold',
                      done ? 'bg-emerald-400/20 text-emerald-200' : active ? 'bg-accent text-surface' : 'bg-surface-hover/70 text-text-dim',
                    ].join(' ')}
                  >
                    {done ? '✓' : index + 1}
                  </span>
                  {pick(guideStep.rail, lang)}
                </button>
              );
            })}
          </nav>
        </section>

        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(320px,420px)] lg:items-start">
          <section className="ui-card p-5 sm:p-7">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-accent/30 bg-accent/10 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.14em] text-accent-text">
                {stepIndex + 1}/{GUIDE_STEPS.length}
              </span>
              {(solvedSteps.has(step.id) || doneSteps.has(step.id)) && (
                <span className="rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200">
                  {copy.completed}
                </span>
              )}
            </div>

            <h2 className="mt-3 font-display text-2xl font-bold tracking-tight text-text-bright sm:text-3xl">
              {pick(step.title, lang)}
            </h2>

            <div className="mt-4 space-y-3 text-[15px] leading-7 text-text sm:text-base">
              {step.body.map((paragraph) => (
                <p key={paragraph.en}>{pick(paragraph, lang)}</p>
              ))}
            </div>

            {step.bullets && (
              <ul className="mt-5 divide-y divide-surface-hover/50 border-y border-surface-hover/50">
                {step.bullets.map((bullet) => (
                  <li key={bullet.en} className="flex items-start gap-3 py-2.5 text-sm leading-6 text-text sm:text-[15px]">
                    <span aria-hidden className="mt-[0.55rem] h-1.5 w-1.5 shrink-0 rotate-45 bg-accent/70" />
                    <span>{pick(bullet, lang)}</span>
                  </li>
                ))}
              </ul>
            )}

            {renderStepBody()}

            {step.tip && (
              <p className="mt-5 border-l-2 border-gold-soft pl-4 text-sm leading-7 text-text-bright">
                {pick(step.tip, lang)}
              </p>
            )}

            {step.id === 'quiz' && quizResult === 'idle' && (
              <p className="mt-4 text-xs text-text-dim">{copy.quizSelected.replace('{count}', String(quizSelected.size))}</p>
            )}

            {!isLastStep && (
              <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-surface-hover/60 pt-5">
                <button
                  type="button"
                  onClick={goBack}
                  disabled={stepIndex === 0}
                  className="ui-btn-secondary px-4 py-2.5 text-sm disabled:cursor-not-allowed disabled:opacity-35"
                >
                  {copy.back}
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  disabled={!canAdvance}
                  className="button-accent-contrast rounded-md px-5 py-2.5 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {copy.next}
                </button>
              </div>
            )}
          </section>

          <aside className="lg:sticky lg:top-6">{renderAside()}</aside>
        </div>
      </main>

      <Footer />
    </div>
  );
}

function PieceTranslationList({ lang }: { lang: Language }) {
  return (
    <ul className="mt-4 space-y-2.5">
      {GUIDE_PIECE_TRANSLATIONS.map((entry) => (
        <li key={entry.piece} className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-surface">
            <PieceSVG type={entry.piece} color="white" size={30} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold text-text-bright">
              {pick(entry.from, lang)} → {pick(entry.to, lang)}
            </span>
            <span className="block text-xs leading-5 text-text-dim">{pick(entry.move, lang)}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
