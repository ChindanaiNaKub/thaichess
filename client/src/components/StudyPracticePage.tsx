import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { findKing, getLegalMoves, makeMove } from '@shared/engine';
import type { GameState, Position } from '@shared/types';
import type { StudyChapter, StudyMoveNode, StudySummary } from '@shared/study';
import { useTranslation } from '../lib/i18n';
import { localizeMoveNotation } from '../lib/boardNotation';
import { routes, studyChapterRoute, studyRoute } from '../lib/routes';
import { studyDetailsQueryOptions } from '../queries/studies';
import {
  getMainlineNodes,
  getStudyStartState,
  toBoardArrows,
  toBoardHighlights,
} from '../lib/studyTree';
import StudyPageFrame from './StudyPageFrame';
import Board from './Board';

function replayMainline(startState: GameState, moves: StudyMoveNode[], count: number): { state: GameState; lastMove: GameState['lastMove'] } {
  let state = startState;
  let lastMove: GameState['lastMove'] = null;
  for (let index = 0; index < count; index += 1) {
    const move = moves[index];
    const next = makeMove(state, move.from, move.to);
    if (!next) break;
    state = next;
    lastMove = next.lastMove;
  }
  return { state, lastMove };
}

function PracticeCompletePanel({
  studyId,
  nextChapter,
  solvedCount,
  attempts,
  hints,
  onReset,
}: {
  studyId: string;
  nextChapter: StudyChapter | null;
  solvedCount: number;
  attempts: number;
  hints: number;
  onReset: () => void;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  return (
    <div data-testid="study-practice-complete">
      <h2 className="text-lg font-semibold text-text-bright">{t('studies.practice_complete_title')}</h2>
      <p className="mt-1 text-sm text-text-dim">{t('studies.practice_complete_desc')}</p>
      <p className="mt-3 text-sm text-text-bright">
        {t('studies.practice_summary', { solved: solvedCount, attempts, hints })}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" onClick={onReset} className="ui-btn-secondary px-3 py-1.5 text-sm">
          {t('studies.play_again')}
        </button>
        {nextChapter && (
          <button
            type="button"
            onClick={() => void navigate(studyChapterRoute(studyId, nextChapter.id))}
            className="button-accent-contrast px-3 py-1.5 text-sm font-semibold"
          >
            {t('studies.practice_next_chapter')}
          </button>
        )}
        <Link to={studyRoute(studyId)} className="ui-btn-secondary px-3 py-1.5 text-sm">
          {t('studies.practice_back_to_study')}
        </Link>
      </div>
    </div>
  );
}

function PracticePromptPanel({
  currentIndex,
  totalMoves,
  attempts,
  feedback,
  lastSolved,
  showHintLine,
  hintSan,
  onShowHint,
  onReset,
}: {
  currentIndex: number;
  totalMoves: number;
  attempts: number;
  feedback: { tone: 'success' | 'error'; message: string } | null;
  lastSolved: StudyMoveNode | null;
  showHintLine: boolean;
  hintSan: string | null;
  onShowHint: () => void;
  onReset: () => void;
}) {
  const { t, lang } = useTranslation();
  const hasComment = Boolean(lastSolved && (lastSolved.comment || lastSolved.arrows?.length || lastSolved.circles?.length));
  return (
    <>
      <p className="text-sm font-medium text-text-bright">
        {t('studies.practice_prompt')} ({currentIndex + 1}/{totalMoves})
      </p>
      <p className="text-sm text-text-dim">
        {t('studies.practice_attempts', { count: attempts })} · {t('studies.practice_solved', { count: currentIndex })}
      </p>
      <div aria-live="polite">
        {feedback && (
          <p className={`text-sm ${feedback.tone === 'success' ? 'text-primary-light' : 'text-danger'}`} role={feedback.tone === 'error' ? 'alert' : 'status'}>
            {feedback.message}
          </p>
        )}
      </div>
      {hasComment && lastSolved && (
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-text-dim">{t('studies.comment')}</p>
          <p className="mt-1 whitespace-pre-line text-sm text-text-bright">{lastSolved.comment}</p>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={onShowHint} className="ui-btn-secondary px-3 py-1.5 text-sm">
          {t('studies.practice_hint')}
        </button>
        <button type="button" onClick={onReset} className="ui-btn-secondary px-3 py-1.5 text-sm">
          {t('studies.play_again')}
        </button>
      </div>
      {showHintLine && hintSan && (
        <p className="text-xs text-text-dim" data-testid="study-practice-hint">
          {t('studies.practice_your_move')}: {localizeMoveNotation(hintSan, lang)}
        </p>
      )}
    </>
  );
}

function PracticeUnavailablePanel({ studyId, chapterId }: { studyId: string; chapterId: string }) {
  const { t } = useTranslation();
  return (
    <div className="ui-card max-w-lg">
      <h1 className="text-lg font-semibold text-text-bright">{t('studies.practice_not_available')}</h1>
      <p className="mt-1 text-sm text-text-dim">{t('studies.practice_not_available_desc')}</p>
      <Link to={studyChapterRoute(studyId, chapterId)} className="ui-btn-secondary mt-3 inline-flex px-3 py-1.5 text-sm">
        {t('studies.practice_back_to_study')}
      </Link>
    </div>
  );
}

function PracticeNotFoundPanel() {
  const { t } = useTranslation();
  return (
    <div className="ui-card max-w-lg" role="alert">
      <h1 className="text-lg font-semibold text-text-bright">{t('studies.not_found_title')}</h1>
      <Link to={routes.studies} className="ui-btn-secondary mt-3 inline-flex px-3 py-1.5 text-sm">
        {t('studies.back_to_studies')}
      </Link>
    </div>
  );
}

export default function StudyPracticePage() {
  const params = useParams<{ studyId: string; chapterId: string }>();
  const studyId = params.studyId ?? '';
  const chapterId = params.chapterId ?? '';
  const query = useQuery(studyDetailsQueryOptions(studyId));
  const details = query.data;
  const chapter = useMemo(
    () => details?.chapters.find((item) => item.id === chapterId) ?? null,
    [details, chapterId],
  );

  if (query.isPending) {
    return (
      <StudyPageFrame ariaLive="polite">
        <div className="ui-card h-40 animate-pulse bg-surface-alt" />
      </StudyPageFrame>
    );
  }

  if (query.isError || !details || !chapter) {
    return (
      <StudyPageFrame mainClassName="ui-page py-10">
        <PracticeNotFoundPanel />
      </StudyPageFrame>
    );
  }

  if (!chapter.hideMoves) {
    return (
      <StudyPageFrame mainClassName="ui-page py-10">
        <PracticeUnavailablePanel studyId={studyId} chapterId={chapterId} />
      </StudyPageFrame>
    );
  }

  return (
    <PracticeSession
      key={chapter.id}
      studyId={studyId}
      chapterId={chapterId}
      chapter={chapter}
      study={details}
    />
  );
}

function PracticeSession({
  studyId,
  chapterId,
  chapter,
  study,
}: {
  studyId: string;
  chapterId: string;
  chapter: StudyChapter;
  study: StudySummary & { chapters: StudyChapter[] };
}) {
  const { t } = useTranslation();
  const mainline = useMemo(() => getMainlineNodes(chapter.tree), [chapter]);
  const startState = useMemo(() => getStudyStartState(chapter), [chapter]);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [hints, setHints] = useState(0);
  const [hintedIndex, setHintedIndex] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; message: string } | null>(null);
  const [selectedSquare, setSelectedSquare] = useState<Position | null>(null);
  const [legalMoves, setLegalMoves] = useState<Position[]>([]);
  const [lastSolved, setLastSolved] = useState<StudyMoveNode | null>(null);

  const complete = currentIndex >= mainline.length;
  const expectedNode = complete ? null : mainline[currentIndex] ?? null;
  const replay = replayMainline(startState, mainline, currentIndex);
  const boardState = replay.state;
  const checkSquare = boardState.isCheck ? findKing(boardState.board, boardState.turn) : null;
  const hintArrow = expectedNode && hintedIndex === currentIndex
    ? [{ from: expectedNode.from, to: expectedNode.to, color: '#e68f00cc' }]
    : [];
  const arrows = hintArrow.length > 0 ? hintArrow : toBoardArrows(lastSolved?.arrows);
  const highlights = toBoardHighlights(lastSolved?.circles);

  const chapterIndex = study.chapters.findIndex((item) => item.id === chapter.id);
  const nextChapter = study.chapters[chapterIndex + 1] ?? null;

  const reset = () => {
    setCurrentIndex(0);
    setAttempts(0);
    setHints(0);
    setHintedIndex(null);
    setFeedback(null);
    setSelectedSquare(null);
    setLegalMoves([]);
    setLastSolved(null);
  };

  const attemptMove = (from: Position, to: Position) => {
    if (!expectedNode) return;
    setAttempts((count) => count + 1);
    setSelectedSquare(null);
    setLegalMoves([]);
    if (from.row === expectedNode.from.row && from.col === expectedNode.from.col
      && to.row === expectedNode.to.row && to.col === expectedNode.to.col) {
      setCurrentIndex((index) => index + 1);
      setLastSolved(expectedNode);
      setFeedback({ tone: 'success', message: t('studies.practice_correct') });
    } else {
      setFeedback({ tone: 'error', message: t('studies.practice_wrong') });
    }
  };

  const handleSquareClick = (pos: Position) => {
    if (complete) return;
    const piece = boardState.board[pos.row]?.[pos.col];
    if (selectedSquare) {
      const isTarget = legalMoves.some((move) => move.row === pos.row && move.col === pos.col);
      if (isTarget) {
        attemptMove(selectedSquare, pos);
        return;
      }
      if (piece && piece.color === boardState.turn) {
        setSelectedSquare(pos);
        setLegalMoves(getLegalMoves(boardState.board, pos));
        return;
      }
      setSelectedSquare(null);
      setLegalMoves([]);
      return;
    }
    if (piece && piece.color === boardState.turn) {
      setSelectedSquare(pos);
      setLegalMoves(getLegalMoves(boardState.board, pos));
    }
  };

  const handlePieceDrop = (from: Position, to: Position) => {
    const legal = getLegalMoves(boardState.board, from).some((move) => move.row === to.row && move.col === to.col);
    if (!legal) {
      setSelectedSquare(null);
      setLegalMoves([]);
      return;
    }
    attemptMove(from, to);
  };

  const showHint = () => {
    if (hintedIndex !== currentIndex) {
      setHints((count) => count + 1);
      setHintedIndex(currentIndex);
    }
  };

  return (
    <StudyPageFrame mainClassName="ui-page py-4 lg:py-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold text-text-bright">{chapter.title}</h1>
          <p className="text-xs text-text-dim">
            {t('studies.practice_title')} · {study.name}
          </p>
        </div>
        <Link to={studyChapterRoute(studyId, chapterId)} className="ui-btn-secondary px-3 py-1.5 text-xs">
          {t('studies.practice_back_to_study')}
        </Link>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,560px)_minmax(0,1fr)]">
        <section className="mx-auto w-full">
          <Board
            board={boardState.board}
            playerColor={chapter.orientation}
            isMyTurn={!complete}
            legalMoves={legalMoves}
            selectedSquare={selectedSquare}
            lastMove={replay.lastMove}
            isCheck={boardState.isCheck}
            checkSquare={checkSquare}
            onSquareClick={handleSquareClick}
            onPieceDrop={handlePieceDrop}
            arrows={arrows}
            squareHighlights={highlights}
            disabled={complete}
          />
        </section>

        <section className="ui-card flex flex-col gap-3 p-4">
          {complete ? (
            <PracticeCompletePanel
              studyId={studyId}
              nextChapter={nextChapter}
              solvedCount={mainline.length}
              attempts={attempts}
              hints={hints}
              onReset={reset}
            />
          ) : (
            <PracticePromptPanel
              currentIndex={currentIndex}
              totalMoves={mainline.length}
              attempts={attempts}
              feedback={feedback}
              lastSolved={lastSolved}
              showHintLine={hintedIndex === currentIndex && Boolean(expectedNode)}
              hintSan={expectedNode?.san ?? null}
              onShowHint={showHint}
              onReset={reset}
            />
          )}
        </section>
      </div>
    </StudyPageFrame>
  );
}
