import { useState, useEffect, useCallback, useRef, useMemo, useLayoutEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import type { Position, PieceColor, Move, Board as BoardType } from '@shared/types';
import { createInitialBoard, createPositionState, posToAlgebraic } from '@shared/engine';
import { localizeMoveNotation } from '../lib/boardNotation';
import {
  GameAnalysis, AnalyzedMove,
  centipawnToWinPercent,
  getClassificationColor,
  AnalysisProgress,
} from '@shared/analysis';
import {
  cloneBoard,
  deserializeAnalysisPosition,
  serializeAnalysisPosition,
  type AnalysisPositionSnapshot,
} from '@shared/engineAdapter';
import { buildEditorAnalysisRoute, buildInlineAnalysisRoute, buildQuickAnalysisRoute, readInlineAnalysisPayload } from '../lib/analysis';
import { parseGamePgn, serializeGamePgn } from '@shared/gamePgn';
import { buildLoginRoute } from '../lib/loginReturn';
import { consumePendingStudySave, markPendingStudySave } from '../lib/studySaveIntent';
import { warmBrowserEngine } from '../lib/browserEngineAnalysis';
import { useTranslation } from '../lib/i18n';
import { useReviewCopy } from '../lib/reviewCopy';
import { resolveAnalysisRouteMode } from '../lib/analysisMode';
import { useBoardNavKeyboard } from './useBoardNavKeyboard';
import { usePostGameReview } from './usePostGameReview';
import { useReviewEngineAnalysis } from './useReviewEngineAnalysis';
import type { Arrow, SquareHighlight, SquareAnnotation } from '../components/Board';
import { ClassificationIcon } from '../components/ReviewOrnaments';
import {
  getEditorPositionStatus,
  movePieceOnBoard,
  parseEditorFen,
  withPieceAt,
  type EditorHistoryEntry,
  type EditorTool,
} from '../components/AnalysisEditorLogic';
import type { WorkerResponse } from '../workers/analysisWorker';
import { gameQueryOptions, type GameAnalysisData } from '../queries/analysis';
import { useAuth } from '../lib/auth';
import type { AnalysisMode } from '../components/analysisPageHelpers';
import {
  DEFAULT_EDITOR_TOOL,
  QUICK_ANALYSIS_MAIN_LINE,
  REVIEW_MOVETIME_MS,
  getAnalysisCacheKey,
  readCachedAnalysis,
  writeCachedAnalysis,
} from '../components/analysisPageHelpers';
import { AnalysisLoadingView, AnalysisErrorView } from '../components/AnalysisStatusViews';
import { AnalysisQuickView } from '../components/AnalysisQuickView';
import { AnalysisEditorView } from '../components/AnalysisEditorView';
import { AnalysisGameView } from '../components/AnalysisGameView';
import SaveToStudyDialog, { type SaveToStudyDraft } from '../components/SaveToStudyDialog';
import { buildStudyDraftFromGame, buildStudyDraftFromPosition } from '../lib/studyDrafts';

export function useAnalysisPageScreen() {
  const workerRef = useRef<Worker | null>(null);
  const analysisRunKeyRef = useRef<string | null>(null);
  const { gameId } = useParams<{ gameId: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { t, lang } = useTranslation();
  const reviewT = useReviewCopy();
  const { user, loading: authLoading } = useAuth();

  // TanStack Query for fetching game data from API
  const {
    data: apiGameData,
    isLoading: isLoadingApi,
    isError: isApiError,
    error: _apiError,
  } = useQuery(gameQueryOptions(gameId));

  const [gameData, setGameData] = useState<GameAnalysisData | null>(null);
  const [mode, setMode] = useState<AnalysisMode>('game');
  const [analysis, setAnalysis] = useState<GameAnalysis | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [gameAnalysisError, setGameAnalysisError] = useState<string | null>(null);
  const [progress, setProgress] = useState<AnalysisProgress | null>(null);
  const [analysisStartedAt, setAnalysisStartedAt] = useState<number | null>(null);
  const [analysisElapsedMs, setAnalysisElapsedMs] = useState(0);
  const [viewAs, setViewAs] = useState<PieceColor>('white');
  const [arrows, setArrows] = useState<Arrow[]>([]);
  const [showBestMove, setShowBestMove] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editorBoard, setEditorBoard] = useState<BoardType>(() => createInitialBoard());
  const [editorTurn, setEditorTurn] = useState<PieceColor>('white');
  const [editorTool, setEditorTool] = useState<EditorTool>(DEFAULT_EDITOR_TOOL);
  const [editorSelectedSquare, setEditorSelectedSquare] = useState<Position | null>(null);
  const [editorHistory, setEditorHistory] = useState<EditorHistoryEntry[]>([]);
  const [editorCopyFeedback, setEditorCopyFeedback] = useState<'position' | 'link' | 'failed' | null>(null);
  const [copyFeedback, setCopyFeedback] = useState<'fen' | 'pgn' | 'failed' | null>(null);
  const [saveToStudyDraft, setSaveToStudyDraft] = useState<SaveToStudyDraft | null>(null);
  const editorCopyTimerRef = useRef<number | null>(null);
  const copyFeedbackTimerRef = useRef<number | null>(null);
  const syncedEditorRouteRef = useRef<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const activeMoveRef = useRef<HTMLElement | null>(null);
  const setActiveMoveElement = useCallback((node: HTMLElement | null) => {
    activeMoveRef.current = node;
  }, []);

  useEffect(() => {
    warmBrowserEngine();
  }, []);

  // Load game from URL params (local) or API
  useEffect(() => {
    const routeMode = resolveAnalysisRouteMode({ gameId, searchParams });
    const currentRoute = `${window.location.pathname}${window.location.search}`;
    if (routeMode === 'editor' && syncedEditorRouteRef.current === currentRoute) {
      syncedEditorRouteRef.current = null;
      return;
    }

    workerRef.current?.terminate();
    workerRef.current = null;
    analysisRunKeyRef.current = null;
    setAnalysis(null);
    setAnalyzing(false);
    setGameAnalysisError(null);
    setProgress(null);
    setAnalysisStartedAt(null);
    setAnalysisElapsedMs(0);
    setError(null);
    setLoading(true);
    setGameData(null);
    setEditorSelectedSquare(null);
    setEditorTool(DEFAULT_EDITOR_TOOL);
    setEditorHistory([]);
    setEditorCopyFeedback(null);

    const localMoves = searchParams.get('moves');
    const inlinePayloadKey = searchParams.get('payload');
    const localResult = searchParams.get('result');
    const localReason = searchParams.get('reason');
    const localRules = searchParams.get('rules');
    const localRulesProfile = localRules === 'federation-2569' || localRules === 'legacy-playok' ? localRules : undefined;
    const encodedPosition = searchParams.get('position');
    const encodedCounting = searchParams.get('counting');

    if (routeMode === 'editor') {
      setMode('editor');
      const snapshot = encodedPosition
        ? deserializeAnalysisPosition(encodedPosition, encodedCounting)
        : null;
      setEditorBoard(snapshot ? cloneBoard(snapshot.board) : createInitialBoard());
      setEditorTurn(snapshot?.turn ?? 'white');
      setLoading(false);
      return;
    }

    if (routeMode === 'quick') {
      setMode('quick');
      setLoading(false);
      return;
    }

    const storedInlinePayload = inlinePayloadKey ? readInlineAnalysisPayload(inlinePayloadKey) : null;

    if (storedInlinePayload) {
      setMode('game');
      setGameData({
        id: gameId || storedInlinePayload.source,
        moves: storedInlinePayload.moves,
        result: storedInlinePayload.result || localResult || 'unknown',
        resultReason: storedInlinePayload.reason || localReason || 'unknown',
        rulesProfile: storedInlinePayload.rulesProfile ?? localRulesProfile,
        moveCount: storedInlinePayload.moves.length,
      });
      setLoading(false);
      return;
    }

    if (localMoves) {
      try {
        const moves = JSON.parse(localMoves) as Move[];
        setMode('game');
        setGameData({
          id: gameId || 'local',
          moves,
          result: localResult || 'unknown',
          resultReason: localReason || 'unknown',
          rulesProfile: localRulesProfile,
          moveCount: moves.length,
        });
        setLoading(false);
      } catch {
        setError(t('analysis.parse_failed'));
        setLoading(false);
      }
      return;
    }

    // Check if gameId is an inline source that requires sessionStorage data
    const inlineSources = ['bot', 'local'];
    if (gameId && inlineSources.includes(gameId)) {
      // Inline source but no sessionStorage data - show session expired error
      setError(t('analysis.session_expired'));
      setLoading(false);
      return;
    }

    if (gameId) {
      setMode('game');
      // Data will be set by the apiGameData effect below
    } else {
      setMode('editor');
      setLoading(false);
    }
  }, [gameId, searchParams, t, isLoadingApi, isApiError]);

  useEffect(() => {
    return () => {
      workerRef.current?.terminate();
      workerRef.current = null;
    };
  }, []);

  // Handle API game data from TanStack Query
  useEffect(() => {
    if (!gameId || mode !== 'game') return;

    if (isLoadingApi) {
      setLoading(true);
      return;
    }

    if (isApiError) {
      setError(t('analysis.game_not_found'));
      setLoading(false);
      return;
    }

    if (apiGameData) {
      if (apiGameData.moves) {
        setGameData({
          id: apiGameData.id,
          moves: apiGameData.moves,
          result: apiGameData.result || apiGameData.status || 'unknown',
          resultReason: apiGameData.resultReason || '',
          rulesProfile: apiGameData.rulesProfile,
          moveCount: apiGameData.moveCount || apiGameData.moves.length,
          whiteName: apiGameData.whiteName,
          blackName: apiGameData.blackName,
          finishedAt: apiGameData.finishedAt,
        });
      } else {
        setError(t('analysis.no_moves'));
      }
      setLoading(false);
    }
  }, [gameId, mode, apiGameData, isLoadingApi, isApiError, t]);

  // Run analysis when game data is loaded
  useEffect(() => {
    if (mode !== 'game' || !gameData || analysis) return;
    if (authLoading) return;

    const cacheKey = getAnalysisCacheKey(gameData, REVIEW_MOVETIME_MS);

    if (analysisRunKeyRef.current === cacheKey) return;
    analysisRunKeyRef.current = cacheKey;

    setAnalyzing(true);
    setGameAnalysisError(null);
    setProgress(null);
    setAnalysisStartedAt(Date.now());
    setAnalysisElapsedMs(0);
    const cached = readCachedAnalysis(cacheKey);
    if (cached) {
        setAnalysis(cached);
        setAnalyzing(false);
        setAnalysisStartedAt(null);
        return;
      }

    workerRef.current?.terminate();
    const worker = new Worker(new URL('../workers/analysisWorker.ts', import.meta.url), { type: 'module' });
    workerRef.current = worker;

    worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
      const message = event.data;
      if (message.type === 'progress') {
        setProgress({ ...message.progress });
        return;
      }

      if (message.type === 'result') {
        writeCachedAnalysis(cacheKey, message.analysis);
        setAnalysis(message.analysis);
        setAnalyzing(false);
        setGameAnalysisError(null);
        setProgress(null);
        setAnalysisStartedAt(null);
        worker.terminate();
        if (workerRef.current === worker) workerRef.current = null;
        return;
      }

      setGameAnalysisError(message.message || t('analysis.failed'));
      setAnalyzing(false);
      setProgress(null);
      setAnalysisStartedAt(null);
      worker.terminate();
      if (workerRef.current === worker) workerRef.current = null;
    };

    worker.postMessage({
      type: 'analyze',
      analysisId: gameData.id,
      moves: gameData.moves,
      movetimeMs: REVIEW_MOVETIME_MS,
      depth: 2,
      rulesProfile: gameData.rulesProfile,
    });

    return () => {
      worker.terminate();
      if (workerRef.current === worker) workerRef.current = null;
    };
  }, [analysis, authLoading, gameData, mode, t, user]);

  useEffect(() => {
    if (!analyzing || analysisStartedAt === null) {
      setAnalysisElapsedMs(0);
      return;
    }

    setAnalysisElapsedMs(Date.now() - analysisStartedAt);
    const timer = window.setInterval(() => {
      setAnalysisElapsedMs(Date.now() - analysisStartedAt);
    }, 1000);

    return () => {
      window.clearInterval(timer);
    };
  }, [analysisStartedAt, analyzing]);

  const quickInitialSnapshot = useMemo<AnalysisPositionSnapshot | null>(() => {
    if (mode !== 'quick') return null;
    const encodedPosition = searchParams.get('position');
    if (!encodedPosition) return null;
    return deserializeAnalysisPosition(encodedPosition, searchParams.get('counting'));
  }, [mode, searchParams]);
  const quickInitialState = useMemo(
    () => (quickInitialSnapshot
      ? createPositionState(quickInitialSnapshot.board, quickInitialSnapshot.turn, quickInitialSnapshot.counting)
      : null),
    [quickInitialSnapshot],
  );

  const review = usePostGameReview({
    enabled: (mode === 'game' && Boolean(gameData)) || mode === 'quick',
    mainLine: mode === 'quick' ? QUICK_ANALYSIS_MAIN_LINE : gameData?.moves ?? QUICK_ANALYSIS_MAIN_LINE,
    finalState: mode === 'quick' ? quickInitialState : null,
    rulesProfile: gameData?.rulesProfile,
  });

  useEffect(() => {
    if (mode !== 'quick' || review.mode === 'analysis') return;
    review.jumpToAnalysisRoot(-1);
  }, [mode, review]);

  const currentPlyIndex = review.selectedMainLineMoveIndex;
  const highlightedMainLineMoveIndex = review.mode === 'analysis'
    ? review.analysisRootMoveIndex ?? review.selectedMainLineMoveIndex
    : review.selectedMainLineMoveIndex;

  const navigateBackward = useCallback(() => {
    if (review.mode === 'analysis' && review.selectedAnalysisMoveIndex < 0) {
      const rootIndex = review.analysisRootMoveIndex ?? review.selectedMainLineMoveIndex;
      review.jumpToAnalysisRoot(rootIndex - 1);
      return;
    }

    review.stepBackward();
  }, [review]);

  const navigateForward = useCallback(() => {
    if (
      review.mode === 'analysis'
      && review.selectedAnalysisMoveIndex < 0
      && review.analysisLine.length === 0
    ) {
      const rootIndex = review.analysisRootMoveIndex ?? review.selectedMainLineMoveIndex;
      review.jumpToAnalysisRoot(rootIndex + 1);
      return;
    }

    review.stepForward();
  }, [review]);

  const navigateToStart = useCallback(() => {
    if (review.mode === 'analysis') {
      review.jumpToAnalysisRoot(-1);
      return;
    }

    review.jumpToStart();
  }, [review]);

  const navigateToEnd = useCallback(() => {
    if (review.mode === 'analysis') {
      review.jumpToAnalysisRoot((gameData?.moves.length ?? 0) - 1);
      return;
    }

    review.jumpToEnd();
  }, [gameData?.moves.length, review]);

  // Keyboard navigation
  const boardNavHandlers = useMemo(() => ({
    onBack: navigateBackward,
    onForward: navigateForward,
    onStart: navigateToStart,
    onEnd: navigateToEnd,
  }), [navigateBackward, navigateForward, navigateToEnd, navigateToStart]);

  useBoardNavKeyboard({
    enabled: mode === 'quick' || !!gameData,
    handlers: boardNavHandlers,
    capture: true,
    skipEditable: true,
    skipModified: true,
  });

  // Auto-scroll active move within the move list container only (never scroll the page).
  useLayoutEffect(() => {
    const container = scrollRef.current;
    if (!container) return;

    // When viewing the initial position, reset move list to top
    if (review.mode === 'mainLine' && currentPlyIndex < 0) {
      container.scrollTop = 0;
      return;
    }

    const el = activeMoveRef.current;
    if (!el) return;

    const frame = window.requestAnimationFrame(() => {
      // Use bounding boxes (not offsetTop) to avoid incorrect math when
      // grid/contents layout changes the offset parent.
      const elRect = el.getBoundingClientRect();
      const containerRect = container.getBoundingClientRect();

      const topDelta = elRect.top - containerRect.top;
      const bottomDelta = elRect.bottom - containerRect.bottom;

      if (topDelta < 0) {
        container.scrollTop += topDelta - 12;
      } else if (bottomDelta > 0) {
        container.scrollTop += bottomDelta + 12;
      }
    });

    return () => window.cancelAnimationFrame(frame);
  }, [
    currentPlyIndex,
    highlightedMainLineMoveIndex,
    review.analysisLine.length,
    review.mode,
    review.selectedAnalysisMoveIndex,
  ]);

  const currentReviewSnapshot = useMemo<AnalysisPositionSnapshot | null>(() => (
    gameData || mode === 'quick'
      ? {
          board: review.currentState.board,
          turn: review.currentState.turn,
          counting: review.currentState.counting,
        }
      : null
  ), [gameData, mode, review.currentState.board, review.currentState.counting, review.currentState.turn]);

  useEffect(() => {
    if (mode !== 'quick' || !currentReviewSnapshot) return;
    const serialized = serializeAnalysisPosition(currentReviewSnapshot);
    const currentPosition = searchParams.get('position') ?? '';
    const currentCounting = searchParams.get('counting') ?? '';
    if (serialized.position === currentPosition && (serialized.counting ?? '') === currentCounting) return;
    const next = new URLSearchParams(searchParams);
    next.set('position', serialized.position);
    if (serialized.counting) next.set('counting', serialized.counting);
    else next.delete('counting');
    setSearchParams(next, { replace: true });
  }, [mode, currentReviewSnapshot, searchParams, setSearchParams]);

  const {
    analysis: currentPositionAnalysis,
    analyzing: currentPositionAnalyzing,
    error: currentPositionError,
  } = useReviewEngineAnalysis({
    enabled: (mode === 'game' && Boolean(gameData) && !authLoading) || mode === 'quick',
    snapshot: currentReviewSnapshot,
    engineSource: 'browser-with-server-fallback',
    serverFallbackEnabled: Boolean(user) && !authLoading,
  });
  const currentEngineError = currentPositionError;

  const editorSnapshot = useMemo<AnalysisPositionSnapshot>(() => ({
    board: editorBoard,
    turn: editorTurn,
    counting: null,
  }), [editorBoard, editorTurn]);

  const handleOpenSaveToStudy = useCallback(() => {
    if (!user) {
      markPendingStudySave();
      const currentRoute = typeof window === 'undefined'
        ? '/analysis'
        : `${window.location.pathname}${window.location.search}`;
      void navigate(buildLoginRoute(currentRoute));
      return;
    }
    if (mode === 'editor') {
      setSaveToStudyDraft(buildStudyDraftFromPosition(editorSnapshot));
      return;
    }
    if (mode === 'game' && gameData) {
      setSaveToStudyDraft(buildStudyDraftFromGame({
        moves: gameData.moves,
        result: gameData.result,
        title: `Game ${gameData.id.slice(0, 8)}`,
      }));
      return;
    }
    setSaveToStudyDraft(buildStudyDraftFromPosition(currentReviewSnapshot ?? editorSnapshot));
  }, [user, navigate, mode, editorSnapshot, gameData, currentReviewSnapshot]);
  useEffect(() => {
    if (!user || loading) return;
    if (!consumePendingStudySave()) return;
    handleOpenSaveToStudy();
  }, [user, loading, handleOpenSaveToStudy]);

  const editorPositionStatus = useMemo(
    () => getEditorPositionStatus(editorBoard),
    [editorBoard],
  );
  const editorUrl = useMemo(() => {
    const route = buildEditorAnalysisRoute(editorSnapshot);
    return typeof window === 'undefined' ? route : new URL(route, window.location.origin).toString();
  }, [editorSnapshot]);

  useEffect(() => {
    if (mode !== 'editor' || loading) return;
    const route = buildEditorAnalysisRoute(editorSnapshot);
    const currentRoute = `${window.location.pathname}${window.location.search}`;
    if (currentRoute === route) return;
    syncedEditorRouteRef.current = route;
    void navigate(route, { replace: true });
  }, [editorSnapshot, loading, mode, navigate]);

  useEffect(() => {
    return () => {
      if (editorCopyTimerRef.current !== null) {
        window.clearTimeout(editorCopyTimerRef.current);
      }
    };
  }, []);

  const commitEditorChange = useCallback((nextBoard: BoardType, nextTurn: PieceColor) => {
    setEditorHistory((prev) => [
      ...prev.slice(-49),
      { board: cloneBoard(editorBoard), turn: editorTurn },
    ]);
    setEditorBoard(nextBoard);
    setEditorTurn(nextTurn);
    setEditorSelectedSquare(null);
  }, [editorBoard, editorTurn]);

  const handleEditorTurnChange = useCallback((color: PieceColor) => {
    if (color === editorTurn) return;
    commitEditorChange(editorBoard, color);
  }, [commitEditorChange, editorBoard, editorTurn]);

  const handleEditorBoardChange = useCallback((board: BoardType) => {
    commitEditorChange(board, editorTurn);
  }, [commitEditorChange, editorTurn]);

  const handleEditorUndo = useCallback(() => {
    if (editorHistory.length === 0) return;
    const previous = editorHistory[editorHistory.length - 1];
    setEditorHistory(editorHistory.slice(0, -1));
    setEditorBoard(cloneBoard(previous.board));
    setEditorTurn(previous.turn);
    setEditorSelectedSquare(null);
  }, [editorHistory]);

  const handleEditorFenSubmit = useCallback((fen: string) => {
    const snapshot = parseEditorFen(fen);
    if (!snapshot) return false;
    commitEditorChange(snapshot.board, snapshot.turn);
    return true;
  }, [commitEditorChange]);

  const handleAnalyzeEditorPosition = useCallback(() => {
    if (!editorPositionStatus.canAnalyze) return;
    void navigate(buildQuickAnalysisRoute(editorSnapshot));
  }, [editorPositionStatus.canAnalyze, editorSnapshot, navigate]);

  const handleEditorSquareClick = useCallback((pos: Position) => {
    if (editorTool === 'erase') {
      commitEditorChange(withPieceAt(editorBoard, pos, null), editorTurn);
      return;
    }

    if (editorTool !== 'move') {
      const [color, type] = editorTool.split(':') as ['white' | 'black', 'K' | 'M' | 'S' | 'R' | 'N' | 'P' | 'PM'];
      commitEditorChange(withPieceAt(editorBoard, pos, { color, type }), editorTurn);
      return;
    }

    if (!editorSelectedSquare) {
      setEditorSelectedSquare(editorBoard[pos.row][pos.col] ? pos : null);
      return;
    }

    commitEditorChange(movePieceOnBoard(editorBoard, editorSelectedSquare, pos), editorTurn);
  }, [commitEditorChange, editorBoard, editorSelectedSquare, editorTool, editorTurn]);

  const handleEditorSquareRightClick = useCallback((pos: Position) => {
    if (!editorBoard[pos.row][pos.col]) return;
    commitEditorChange(withPieceAt(editorBoard, pos, null), editorTurn);
  }, [commitEditorChange, editorBoard, editorTurn]);

  const handleEditorPieceDrop = useCallback((from: Position, to: Position) => {
    commitEditorChange(movePieceOnBoard(editorBoard, from, to), editorTurn);
    setEditorTool(DEFAULT_EDITOR_TOOL);
  }, [commitEditorChange, editorBoard, editorTurn]);

  const reportEditorCopy = useCallback((target: 'position' | 'link' | 'failed') => {
    setEditorCopyFeedback(target);
    if (editorCopyTimerRef.current !== null) {
      window.clearTimeout(editorCopyTimerRef.current);
    }
    editorCopyTimerRef.current = window.setTimeout(() => {
      setEditorCopyFeedback(null);
      editorCopyTimerRef.current = null;
    }, 2000);
  }, []);

  const handleCopyEditorPosition = useCallback(async () => {
    try {
      const serialized = serializeAnalysisPosition(editorSnapshot);
      await navigator.clipboard.writeText(serialized.position);
      reportEditorCopy('position');
    } catch {
      reportEditorCopy('failed');
    }
  }, [editorSnapshot, reportEditorCopy]);

  const handleCopyEditorLink = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(editorUrl);
      reportEditorCopy('link');
    } catch {
      reportEditorCopy('failed');
    }
  }, [editorUrl, reportEditorCopy]);

  const reportCopy = useCallback((target: 'fen' | 'pgn' | 'failed') => {
    setCopyFeedback(target);
    if (copyFeedbackTimerRef.current !== null) {
      window.clearTimeout(copyFeedbackTimerRef.current);
    }
    copyFeedbackTimerRef.current = window.setTimeout(() => {
      setCopyFeedback(null);
      copyFeedbackTimerRef.current = null;
    }, 2000);
  }, []);

  useEffect(() => {
    return () => {
      if (copyFeedbackTimerRef.current !== null) {
        window.clearTimeout(copyFeedbackTimerRef.current);
      }
    };
  }, []);

  const currentPositionFen = useMemo(() => {
    const snapshot = currentReviewSnapshot ?? editorSnapshot;
    return serializeAnalysisPosition(snapshot).position;
  }, [currentReviewSnapshot, editorSnapshot]);

  const handleCopyFen = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(currentPositionFen);
      reportCopy('fen');
    } catch {
      reportCopy('failed');
    }
  }, [currentPositionFen, reportCopy]);

  const handleCopyGamePgn = useCallback(async () => {
    if (mode !== 'game' || !gameData) return;
    try {
      await navigator.clipboard.writeText(serializeGamePgn({ moves: gameData.moves, result: gameData.result }));
      reportCopy('pgn');
    } catch {
      reportCopy('failed');
    }
  }, [gameData, mode, reportCopy]);

  const handleImportPgn = useCallback((pgn: string) => {
    const parsed = parseGamePgn(pgn);
    if (!parsed) return false;
    void navigate(buildInlineAnalysisRoute({
      source: 'local',
      moves: parsed.moves,
      result: parsed.result ?? undefined,
    }));
    return true;
  }, [navigate]);

  const analysisArrows = useMemo((): Arrow[] => {
    if (review.mode !== 'mainLine' || !analysis || currentPlyIndex < 0 || currentPlyIndex >= analysis.moves.length) return [];
    const analyzed = analysis.moves[currentPlyIndex];
    const result: Arrow[] = [];

    if (showBestMove && analyzed.bestMove) {
      const cls = analyzed.classification;
      if (cls === 'inaccuracy' || cls === 'mistake' || cls === 'blunder') {
        result.push({
          from: analyzed.bestMove.from,
          to: analyzed.bestMove.to,
          color: '#56b33080',
        });
      }
    }

    return result;
  }, [analysis, currentPlyIndex, review.mode, showBestMove]);

  const currentBestMoveArrow = useMemo((): Arrow[] => (
    currentPositionAnalysis?.bestMove
      ? [{
          from: currentPositionAnalysis.bestMove.from,
          to: currentPositionAnalysis.bestMove.to,
          color: '#56b33080',
        }]
      : []
  ), [currentPositionAnalysis?.bestMove]);

  const analysisHighlights = useMemo((): SquareHighlight[] => {
    if (review.mode !== 'mainLine' || !analysis || currentPlyIndex < 0 || currentPlyIndex >= analysis.moves.length) return [];
    const analyzed = analysis.moves[currentPlyIndex];
    const color = getClassificationColor(analyzed.classification);

    return [
      { pos: analyzed.move.to, color: `${color}40` },
      { pos: analyzed.move.from, color: `${color}25` },
    ];
  }, [analysis, currentPlyIndex, review.mode]);

  const analysisAnnotations = useMemo((): SquareAnnotation[] => {
    if (review.mode !== 'mainLine' || !analysis || currentPlyIndex < 0 || currentPlyIndex >= analysis.moves.length) return [];
    const analyzed = analysis.moves[currentPlyIndex];
    const cls = analyzed.classification;

    return [{
      pos: analyzed.move.to,
      icon: <ClassificationIcon classification={cls} className="h-[62%] w-[62%]" strokeWidth={1.75} />,
      bgColor: getClassificationColor(cls),
    }];
  }, [analysis, currentPlyIndex, review.mode]);

  const currentAnalyzedMove = useMemo((): AnalyzedMove | null => {
    if (review.mode !== 'mainLine' || !analysis || currentPlyIndex < 0 || currentPlyIndex >= analysis.moves.length) return null;
    return analysis.moves[currentPlyIndex];
  }, [analysis, currentPlyIndex, review.mode]);

  const fallbackEval = useMemo((): number => {
    if (!analysis) return 0;
    const evalIdx = currentPlyIndex + 1;
    if (evalIdx < 0 || evalIdx >= analysis.evaluations.length) return 0;
    return analysis.evaluations[evalIdx];
  }, [analysis, currentPlyIndex]);

  const currentEval = currentPositionAnalysis?.evaluation ?? fallbackEval;
  const currentMate = currentPositionAnalysis?.mate ?? null;
  const currentWinningChances = useMemo(() => {
    const white = Math.round(centipawnToWinPercent(currentEval));
    return {
      white,
      black: 100 - white,
    };
  }, [currentEval]);
  const currentBestMoveText = currentPositionAnalysis?.bestMove
    ? localizeMoveNotation(`${posToAlgebraic(currentPositionAnalysis.bestMove.from)}-${posToAlgebraic(currentPositionAnalysis.bestMove.to)}`, lang)
    : t('analysis.editor.none');

  const analysisElapsedSeconds = Math.max(1, Math.floor(analysisElapsedMs / 1000));
  const reviewIsProvisional = analysis?.engine?.confidence === 'provisional';

  const handleMoveClick = useCallback((index: number) => {
    if (review.mode === 'analysis') {
      review.jumpToAnalysisRoot(index);
      return;
    }

    review.jumpToMainLine(index);
  }, [review]);

  const handleResetQuickAnalysis = useCallback(() => {
    review.resetAnalysis();
    review.jumpToAnalysisRoot(-1);
  }, [review]);

  if (loading) {
    return <AnalysisLoadingView t={t} />;
  }

  if (error) {
    return <AnalysisErrorView t={t} error={error} onBackHome={() => navigate('/')} />;
  }

  if (mode === 'quick') {
    return (
      <>
        <AnalysisQuickView
          t={t}
          reviewT={reviewT}
          review={review}
          viewAs={viewAs}
          currentEval={currentEval}
          currentMate={currentMate}
          currentWinningChances={currentWinningChances}
          currentBestMoveText={currentBestMoveText}
          currentBestMoveArrow={currentBestMoveArrow}
          arrows={arrows}
          currentPositionAnalysis={currentPositionAnalysis}
          currentPositionAnalyzing={currentPositionAnalyzing}
          currentEngineError={currentEngineError}
          analysisElapsedSeconds={analysisElapsedSeconds}
          onViewAsChange={setViewAs}
          onArrowsChange={setArrows}
          onNavigateToStart={navigateToStart}
          onNavigateBackward={navigateBackward}
          onNavigateForward={navigateForward}
          onNavigateToEnd={navigateToEnd}
          onResetQuickAnalysis={handleResetQuickAnalysis}
          onOpenEditor={() => navigate(buildEditorAnalysisRoute())}
          onSaveToStudy={handleOpenSaveToStudy}
          currentFen={currentPositionFen}
          copyFeedback={copyFeedback}
          onCopyFen={handleCopyFen}
          onImportPgn={handleImportPgn}
        />
        <SaveToStudyDialog
          open={Boolean(saveToStudyDraft)}
          draft={saveToStudyDraft}
          onClose={() => setSaveToStudyDraft(null)}
        />
      </>
    );
  }

  if (mode === 'editor') {
    return (
      <>
        <AnalysisEditorView
          t={t}
          viewAs={viewAs}
          editorBoard={editorBoard}
          editorTurn={editorTurn}
          editorTool={editorTool}
          editorSelectedSquare={editorSelectedSquare}
          editorSnapshot={editorSnapshot}
          editorPositionStatus={editorPositionStatus}
          editorUrl={editorUrl}
          editorCopyFeedback={editorCopyFeedback}
          canUndo={editorHistory.length > 0}
          arrows={arrows}
          onViewAsChange={setViewAs}
          onEditorTurnChange={handleEditorTurnChange}
          onEditorToolChange={setEditorTool}
          onEditorBoardChange={handleEditorBoardChange}
          onEditorSquareClick={handleEditorSquareClick}
          onEditorSquareRightClick={handleEditorSquareRightClick}
          onEditorPieceDrop={handleEditorPieceDrop}
          onEditorUndo={handleEditorUndo}
          onEditorFenSubmit={handleEditorFenSubmit}
          onArrowsChange={setArrows}
          onAnalyzePosition={handleAnalyzeEditorPosition}
          onCopyPosition={handleCopyEditorPosition}
          onCopyLink={handleCopyEditorLink}
          onBackHome={() => navigate('/')}
          onSaveToStudy={handleOpenSaveToStudy}
          onImportPgn={handleImportPgn}
        />
        <SaveToStudyDialog
          open={Boolean(saveToStudyDraft)}
          draft={saveToStudyDraft}
          onClose={() => setSaveToStudyDraft(null)}
        />
      </>
    );
  }

  if (!gameData) return null;

  return (
    <>
      <AnalysisGameView
        t={t}
        reviewT={reviewT}
        review={review}
        gameData={gameData}
        analysis={analysis}
        analyzing={analyzing}
        gameAnalysisError={gameAnalysisError}
        progress={progress}
        viewAs={viewAs}
        showBestMove={showBestMove}
        currentPlyIndex={currentPlyIndex}
        highlightedMainLineMoveIndex={highlightedMainLineMoveIndex}
        currentEval={currentEval}
        currentMate={currentMate}
        currentWinningChances={currentWinningChances}
        currentBestMoveText={currentBestMoveText}
        currentPositionAnalysis={currentPositionAnalysis}
        currentPositionAnalyzing={currentPositionAnalyzing}
        currentEngineError={currentEngineError}
        currentAnalyzedMove={currentAnalyzedMove}
        reviewIsProvisional={reviewIsProvisional}
        analysisElapsedSeconds={analysisElapsedSeconds}
        analysisArrows={analysisArrows}
        analysisHighlights={analysisHighlights}
        analysisAnnotations={analysisAnnotations}
        arrows={arrows}
        scrollRef={scrollRef}
        setActiveMoveElement={setActiveMoveElement}
        onViewAsChange={setViewAs}
        onShowBestMoveChange={setShowBestMove}
        onArrowsChange={setArrows}
        onMoveClick={handleMoveClick}
        onNavigateToStart={navigateToStart}
        onNavigateBackward={navigateBackward}
        onNavigateForward={navigateForward}
        onNavigateToEnd={navigateToEnd}
        onSaveToStudy={handleOpenSaveToStudy}
        onCopyPgn={handleCopyGamePgn}
        onCopyFen={handleCopyFen}
        copyFeedback={copyFeedback}
      />
      <SaveToStudyDialog
        open={Boolean(saveToStudyDraft)}
        draft={saveToStudyDraft}
        onClose={() => setSaveToStudyDraft(null)}
      />
    </>
  );
}
