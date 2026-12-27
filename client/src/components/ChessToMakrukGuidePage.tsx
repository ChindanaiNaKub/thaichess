import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getLegalMoves, isInCheck, makeMove } from '@shared/engine';
import type { Board as BoardType, GameState, Position } from '@shared/types';
import Header from './Header';
import Footer from './Footer';
import ChessToMakrukAside from './ChessToMakrukAside';
import ChessToMakrukStepNav from './ChessToMakrukStepNav';
import ChessToMakrukStepPanels from './ChessToMakrukStepPanels';
import { useTranslation, type Language } from '../lib/i18n';
import { CHESS_TO_MAKRUK_COPY } from '../lib/chessToMakrukUiCopy';
import {
  GUIDE_QUIZ_CORRECT,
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

export default function ChessToMakrukGuidePage() {
  const { lang } = useTranslation();
  const navigate = useNavigate();
  const copy = CHESS_TO_MAKRUK_COPY[lang];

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
    clearSelection();
    markSolved(step.id);
  }, [challenge, clearSelection, feedback, gameState, markSolved, step.id]);

  const handleSquareClick = useCallback((pos: Position) => {
    if (!challenge || !gameState || feedback === 'success') return;

    if (selectedSquare && legalMoves.some((move) => move.row === pos.row && move.col === pos.col)) {
      attemptMove(selectedSquare, pos);
      return;
    }

    const piece = gameState.board[pos.row][pos.col];
    if (piece && piece.color === 'white') {
      setSelectedSquare(pos);
      setLegalMoves(getLegalMoves(gameState.board, pos));
      if (feedback === 'error') setFeedback('idle');
      return;
    }

    clearSelection();
  }, [attemptMove, challenge, clearSelection, feedback, gameState, legalMoves, selectedSquare]);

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

  const handleReset = () => {
    if (!challenge) return;
    setGameState(createGuideState(challenge.board));
    setFeedback('idle');
    clearSelection();
  };

  const progressPercent = Math.round(((stepIndex + 1) / GUIDE_STEPS.length) * 100);
  const boardSolved = feedback === 'success';
  const readyDoneCount = GUIDE_STEPS.filter(
    (guideStep) => doneSteps.has(guideStep.id) || guideStep.id === 'ready',
  ).length;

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

        <ChessToMakrukStepNav
          stepIndex={stepIndex}
          progressPercent={progressPercent}
          doneSteps={doneSteps}
          lang={lang}
          copy={copy}
          onSelect={setStepIndex}
        />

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

            <ChessToMakrukStepPanels
              stepId={step.id}
              lang={lang}
              copy={copy}
              quizSelected={quizSelected}
              quizResult={quizResult}
              countdown={countdown}
              readyDoneCount={readyDoneCount}
              onToggleQuiz={toggleQuizOption}
              onCheckQuiz={checkQuiz}
              onStartCountdown={() => setCountdown(16)}
              onNavigate={navigate}
            />

            {step.tip && (
              <p className="mt-5 border-l-2 border-gold-soft pl-4 text-sm leading-7 text-text-bright">
                {pick(step.tip, lang)}
              </p>
            )}

            {!isLastStep && (
              <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-surface-hover/60 pt-5">
                <button
                  type="button"
                  onClick={() => setStepIndex((index) => Math.max(index - 1, 0))}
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

          <aside className="lg:sticky lg:top-6">
            <ChessToMakrukAside
              stepId={step.id}
              challenge={challenge}
              gameState={gameState}
              legalMoves={legalMoves}
              selectedSquare={selectedSquare}
              feedback={feedback}
              boardSolved={boardSolved}
              lang={lang}
              copy={copy}
              initialBoard={initialBoard}
              onSquareClick={handleSquareClick}
              onPieceDrop={attemptMove}
              onReset={handleReset}
            />
          </aside>
        </div>
      </main>

      <Footer />
    </div>
  );
}
