import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { createInitialGameState, findKing, getLegalMoves } from '@shared/engine';
import { serializeAnalysisPosition } from '@shared/engineAdapter';
import { getMakrukPositionValidationErrors } from '@shared/makrukPositionValidation';
import type { Board as BoardType, Move, PieceColor, PieceType, Position } from '@shared/types';
import {
  STUDY_LIMITS,
  STUDY_NAG_OPTIONS,
  canEditStudy,
  getInitialStudyPosition,
  type StudyChapter,
} from '@shared/study';
import {
  createEmptyEditorBoard,
  getEditorPositionStatus,
  movePieceOnBoard,
  parseEditorFen,
  withPieceAt,
  type EditorPieceTool,
  type EditorTool,
} from '../components/AnalysisEditorLogic';
import { EditorPieceBank } from '../components/AnalysisEditorTools';
import { useTranslation } from '../lib/i18n';
import { useAuth } from '../lib/auth';
import {
  routes,
  studyChapterEditRoute,
  studyChapterRoute,
  studyRoute,
} from '../lib/routes';
import {
  createStudyEditorState,
  deleteStudyNode,
  getSelectedNode,
  getSelectedNodePath,
  playStudyMove,
  promoteVariation,
  selectStudyNode,
  setNodeArrows,
  setNodeComment,
  toggleNodeCircle,
  toggleNodeNag,
  updateStudyEditorMeta,
  type StudyEditorState,
} from '../lib/studyEditor';
import {
  buildStudyTreeFromMoves,
  flattenStudyTree,
  getChapterStartingTurn,
  getMoveNumberAtPly,
  getStateAtPath,
  pathsEqual,
  toBoardArrows,
  toBoardHighlights,
} from '../lib/studyTree';
import {
  StudyApiError,
  studyDetailsQueryOptions,
  updateStudyChapterRequest,
  useCreateChapterMutation,
  useDeleteChapterMutation,
  useImportPgnMutation,
  useReorderChaptersMutation,
} from '../queries/studies';
import { useStudyRoom } from '../hooks/useStudyRoom';
import Board from './Board';
import Header from './Header';

function serializeEditorState(state: StudyEditorState): string {
  return JSON.stringify({
    title: state.title,
    position: state.position,
    counting: state.counting,
    orientation: state.orientation,
    tags: state.tags,
    hideMoves: state.hideMoves,
    tree: state.tree,
  });
}

function chapterToEditorSnapshot(chapter: StudyChapter): { state: StudyEditorState; snapshot: string } {
  const state = createStudyEditorState(chapter);
  return { state, snapshot: serializeEditorState(state) };
}

interface GameSearchResult {
  id: string;
  white_name: string;
  black_name: string;
  result: string;
  finished_at: number;
}

interface GameDetail {
  id: string;
  moves: Move[];
  result?: string;
}

function AddChapterDialog({
  studyId,
  onClose,
  onCreated,
}: {
  studyId: string;
  onClose: () => void;
  onCreated: (chapterId: string) => void;
}) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const createChapter = useCreateChapterMutation(studyId);
  const importPgn = useImportPgnMutation(studyId);
  const [source, setSource] = useState<'init' | 'edit' | 'fen' | 'pgn' | 'game'>('init');
  const [title, setTitle] = useState('');
  const [positionInput, setPositionInput] = useState('');
  const [pgnInput, setPgnInput] = useState('');
  const [editorBoard, setEditorBoard] = useState<BoardType>(() => createEmptyEditorBoard());
  const [editorTurn, setEditorTurn] = useState<PieceColor>('white');
  const [editorTool, setEditorTool] = useState<EditorTool>('white:K');
  const [selectedGameId, setSelectedGameId] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const gamesQuery = useQuery({
    queryKey: ['study', 'games', user?.id ?? ''],
    enabled: source === 'game' && Boolean(user),
    staleTime: 1000 * 60,
    queryFn: async () => {
      const player = user?.username ?? user?.name ?? '';
      const response = await fetch(`/api/games/search?player=${encodeURIComponent(player)}&limit=10&page=1`);
      if (!response.ok) throw new Error(t('studies.editor_game_empty'));
      return await response.json() as { games: GameSearchResult[] };
    },
  });

  const editorStatus = useMemo(() => getEditorPositionStatus(editorBoard), [editorBoard]);

  const handleEditorSquareClick = (pos: Position) => {
    if (editorTool === 'erase') {
      setEditorBoard((board) => withPieceAt(board, pos, null));
      return;
    }
    if (editorTool === 'move') return;
    const [color, type] = editorTool.split(':');
    if (!color || !type) return;
    setEditorBoard((board) => withPieceAt(board, pos, { color: color as PieceColor, type: type as PieceType }));
  };

  const validateFen = (input: string): { position: string } | { error: string } => {
    const parts = input.trim().split(/\s+/);
    if (parts.length !== 2) {
      return { error: t('studies.editor_invalid_position') };
    }
    const snapshot = parseEditorFen(input.trim());
    if (!snapshot) {
      return { error: t('studies.editor_invalid_position') };
    }
    const errors = getMakrukPositionValidationErrors(snapshot.board);
    if (errors.length > 0) {
      return { error: errors[0] };
    }
    const serialized = serializeAnalysisPosition({ board: snapshot.board, turn: snapshot.turn, counting: null });
    return { position: serialized.position };
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const chapterTitle = title.trim() || t('studies.chapter_title_default');
    setError('');
    setBusy(true);
    try {
      if (source === 'pgn') {
        if (!pgnInput.trim()) {
          setError(t('studies.editor_invalid_position'));
          return;
        }
        const result = await importPgn.mutateAsync({ pgn: pgnInput });
        const first = result.chapters[result.chapters.length - 1];
        if (first) onCreated(first.id);
        return;
      }

      if (source === 'init') {
        const defaults = getInitialStudyPosition();
        const created = await createChapter.mutateAsync({
          title: chapterTitle,
          source: 'init',
          position: defaults.position,
          counting: defaults.counting,
          orientation: 'white',
        });
        onCreated(created.chapter.id);
        return;
      }

      if (source === 'edit') {
        if (!editorStatus.canAnalyze) {
          setError(editorStatus.errors[0] ?? t('studies.editor_invalid_position'));
          return;
        }
        const serialized = serializeAnalysisPosition({ board: editorBoard, turn: editorTurn, counting: null });
        const created = await createChapter.mutateAsync({
          title: chapterTitle,
          source: 'edit',
          position: serialized.position,
          counting: serialized.counting,
          orientation: 'white',
        });
        onCreated(created.chapter.id);
        return;
      }

      if (source === 'fen') {
        const validated = validateFen(positionInput);
        if ('error' in validated) {
          setError(validated.error);
          return;
        }
        const created = await createChapter.mutateAsync({
          title: chapterTitle,
          source: 'fen',
          position: validated.position,
          counting: null,
          orientation: 'white',
        });
        onCreated(created.chapter.id);
        return;
      }

      if (source === 'game') {
        if (!selectedGameId) {
          setError(t('studies.editor_game_empty'));
          return;
        }
        const response = await fetch(`/api/game/${encodeURIComponent(selectedGameId)}`);
        if (!response.ok) {
          setError(t('studies.error'));
          return;
        }
        const game = await response.json() as GameDetail;
        const startState = createInitialGameState(0, 0);
        const tree = buildStudyTreeFromMoves(game.moves ?? [], startState);
        const defaults = getInitialStudyPosition();
        const created = await createChapter.mutateAsync({
          title: chapterTitle,
          source: 'game',
          position: defaults.position,
          counting: null,
          orientation: 'white',
          tags: game.result ? { Result: game.result } : {},
          tree,
        });
        onCreated(created.chapter.id);
      }
    } catch (err) {
      if (err instanceof StudyApiError) {
        if (err.errors?.length) {
          setError(`${err.errors[0].message}${err.errors[0].moveIndex ? ` (move ${err.errors[0].moveIndex})` : ''}`);
        } else {
          setError(err.message);
        }
      } else {
        setError(t('studies.error'));
      }
    } finally {
      setBusy(false);
    }
  };

  // avoid unused import while keeping Palette helpers typed
  const sources: Array<{ value: typeof source; label: string }> = [
    { value: 'init', label: t('studies.editor_source_init') },
    { value: 'edit', label: t('studies.editor_source_edit') },
    { value: 'fen', label: t('studies.editor_source_fen') },
    { value: 'pgn', label: t('studies.editor_source_pgn') },
    { value: 'game', label: t('studies.editor_source_game') },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="presentation">
      <div role="dialog" aria-modal="true" aria-labelledby="add-chapter-title" className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-border bg-surface p-5 shadow-2xl">
        <div className="flex items-center justify-between gap-2">
          <h2 id="add-chapter-title" className="text-lg font-semibold text-text-bright">{t('studies.editor_add_chapter_title')}</h2>
          <button type="button" onClick={onClose} className="ui-btn-secondary px-2 py-1 text-xs" aria-label={t('common.close')}>✕</button>
        </div>

        <form onSubmit={(event) => void handleSubmit(event)} className="mt-4 flex flex-col gap-3">
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-text-bright">{t('studies.editor_setup_chapter_title')}</span>
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={STUDY_LIMITS.chapterTitleMax}
              placeholder={t('studies.chapter_title_default')}
              className="ui-input"
            />
          </label>

          <label className="flex flex-col gap-1 text-sm">
            <span className="text-text-bright">{t('studies.editor_source_label')}</span>
            <select value={source} onChange={(event) => setSource(event.target.value as typeof source)} className="ui-input">
              {sources.map((item) => (
                <option key={item.value} value={item.value}>{item.label}</option>
              ))}
            </select>
          </label>

          {source === 'fen' && (
            <div className="flex flex-col gap-1 text-sm">
              <label className="flex flex-col gap-1">
                <span className="text-text-bright">{t('studies.editor_position_label')}</span>
                <textarea
                  value={positionInput}
                  onChange={(event) => setPositionInput(event.target.value)}
                  rows={2}
                  spellCheck={false}
                  className="ui-input font-mono text-xs"
                  placeholder={t('studies.editor_position_placeholder')}
                />
              </label>
              <p className="text-xs text-text-dim">{t('studies.editor_fen_hint')}</p>
            </div>
          )}

          {source === 'pgn' && (
            <label className="flex flex-col gap-1 text-sm">
              <span className="text-text-bright">{t('studies.editor_pgn_label')}</span>
              <textarea
                value={pgnInput}
                onChange={(event) => setPgnInput(event.target.value)}
                rows={6}
                spellCheck={false}
                className="ui-input font-mono text-xs"
                placeholder={t('studies.editor_pgn_placeholder')}
              />
            </label>
          )}

          {source === 'edit' && (
            <div className="flex flex-col gap-2">
              <p className="text-xs text-text-dim">{t('studies.editor_board_editor_help')}</p>
              <div className="mx-auto w-full max-w-[320px]">
                <Board
                  board={editorBoard}
                  playerColor="white"
                  isMyTurn={false}
                  legalMoves={[]}
                  selectedSquare={null}
                  lastMove={null}
                  isCheck={false}
                  checkSquare={null}
                  allowAnyPieceDrag
                  onSquareClick={handleEditorSquareClick}
                  onPieceDrop={(from, to) => setEditorBoard((board) => movePieceOnBoard(board, from, to))}
                />
              </div>
              <div className="flex flex-col gap-2">
                <EditorPieceBank color="white" selectedTool={editorTool} onSelectTool={(tool: EditorPieceTool) => setEditorTool(tool)} />
                <EditorPieceBank color="black" selectedTool={editorTool} onSelectTool={(tool: EditorPieceTool) => setEditorTool(tool)} />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditorTool('erase')}
                    aria-pressed={editorTool === 'erase'}
                    className={`ui-btn-secondary px-3 py-1.5 text-xs ${editorTool === 'erase' ? 'border-primary/50 text-primary-light' : ''}`}
                  >
                    {t('studies.editor_erase_tool')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditorBoard(createEmptyEditorBoard())}
                    className="ui-btn-secondary px-3 py-1.5 text-xs"
                  >
                    {t('studies.editor_clear_board')}
                  </button>
                  <label className="ml-auto flex items-center gap-2 text-xs text-text-dim">
                    {t('studies.editor_side_to_move')}
                    <select
                      value={editorTurn}
                      onChange={(event) => setEditorTurn(event.target.value as PieceColor)}
                      className="ui-input text-xs"
                    >
                      <option value="white">{t('studies.editor_white')}</option>
                      <option value="black">{t('studies.editor_black')}</option>
                    </select>
                  </label>
                </div>
                {!editorStatus.canAnalyze && (
                  <p className="text-xs text-danger" role="alert">{editorStatus.errors[0]}</p>
                )}
              </div>
            </div>
          )}

          {source === 'game' && (
            <div className="flex flex-col gap-1 text-sm">
              {gamesQuery.isPending && <p className="text-xs text-text-dim">{t('studies.editor_game_loading')}</p>}
              {gamesQuery.isError && <p className="text-xs text-danger">{t('studies.error')}</p>}
              {gamesQuery.data && gamesQuery.data.games.length === 0 && (
                <p className="text-xs text-text-dim">{t('studies.editor_game_empty')}</p>
              )}
              {gamesQuery.data && gamesQuery.data.games.length > 0 && (
                <label className="flex flex-col gap-1">
                  <span className="text-text-bright">{t('studies.editor_game_label')}</span>
                  <select
                    value={selectedGameId}
                    onChange={(event) => setSelectedGameId(event.target.value)}
                    className="ui-input"
                  >
                    <option value="">—</option>
                    {gamesQuery.data.games.map((game) => (
                      <option key={game.id} value={game.id}>
                        {game.white_name} vs {game.black_name} · {game.result}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>
          )}

          {error && <p className="text-sm text-danger" role="alert">{error}</p>}

          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className="ui-btn-secondary px-4 py-2 text-sm">{t('common.cancel')}</button>
            <button type="submit" disabled={busy || createChapter.isPending || importPgn.isPending} className="button-accent-contrast px-4 py-2 text-sm font-semibold">
              {busy ? t('studies.creating') : t('studies.editor_create_chapter')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function StudyEditorPage() {
  const { t } = useTranslation();
  const params = useParams<{ studyId: string; chapterId?: string }>();
  const studyId = params.studyId ?? '';
  const chapterIdParam = params.chapterId;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const query = useQuery(studyDetailsQueryOptions(studyId));
  const details = query.data;

  const [editorState, setEditorState] = useState<StudyEditorState | null>(null);
  const [savedSnapshot, setSavedSnapshot] = useState('');
  const [revision, setRevision] = useState(1);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error' | 'conflict'>('idle');
  const [remoteUpdate, setRemoteUpdate] = useState<{ username: string; chapterId: string } | null>(null);
  const [addChapterOpen, setAddChapterOpen] = useState(false);
  const [selectedSquare, setSelectedSquare] = useState<Position | null>(null);
  const [legalMoves, setLegalMoves] = useState<Position[]>([]);
  const [circleMode, setCircleMode] = useState(false);
  const [circleColor, setCircleColor] = useState<'green' | 'red' | 'blue' | 'yellow'>('green');
  const loadedChapterIdRef = useRef<string | null>(null);
  const savingRef = useRef(false);
  const dirtyRef = useRef(false);

  const deleteChapter = useDeleteChapterMutation(studyId);
  const reorderChapters = useReorderChaptersMutation(studyId);

  const activeChapter = useMemo<StudyChapter | null>(() => {
    if (!details) return null;
    if (chapterIdParam) {
      const matched = details.chapters.find((chapter) => chapter.id === chapterIdParam);
      if (matched) return matched;
    }
    return details.chapters[0] ?? null;
  }, [details, chapterIdParam]);

  useEffect(() => {
    if (!details || !activeChapter) return;
    if (chapterIdParam !== activeChapter.id) {
      void navigate(studyChapterEditRoute(studyId, activeChapter.id), { replace: true });
    }
  }, [details, activeChapter, chapterIdParam, navigate, studyId]);

  useEffect(() => {
    if (!details || !activeChapter) return;
    if (loadedChapterIdRef.current === activeChapter.id) return;
    loadedChapterIdRef.current = activeChapter.id;
    const { state, snapshot } = chapterToEditorSnapshot(activeChapter);
    setEditorState(state);
    setSavedSnapshot(snapshot);
    setRevision(details.revision);
    setSaveStatus('idle');
    setRemoteUpdate(null);
    setSelectedSquare(null);
    setLegalMoves([]);
  }, [details, activeChapter]);

  const editorSnapshot = editorState ? serializeEditorState(editorState) : '';
  const dirty = Boolean(editorState && editorSnapshot !== savedSnapshot);

  useEffect(() => {
    dirtyRef.current = dirty;
  }, [dirty]);

  const { online } = useStudyRoom({
    studyId,
    enabled: Boolean(details) && canEditStudy(details?.callerRole ?? null),
    onRemoteUpdate: (update) => {
      if (update.chapterId !== activeChapter?.id) {
        void queryClient.invalidateQueries({ queryKey: ['study', studyId] });
        return;
      }
      if (dirtyRef.current) {
        setRemoteUpdate({ username: update.actor.username, chapterId: update.chapterId });
        return;
      }
      const { state, snapshot } = chapterToEditorSnapshot(update.chapter);
      setEditorState(state);
      setSavedSnapshot(snapshot);
      setRevision(update.revision);
      setSaveStatus('idle');
    },
  });

  const saveNow = useCallback(async (stateToSave?: StudyEditorState) => {
    const state = stateToSave ?? editorState;
    if (!state || savingRef.current) return;
    if (saveStatus === 'conflict') return;
    savingRef.current = true;
    setSaveStatus('saving');
    const snapshot = serializeEditorState(state);
    try {
      const result = await updateStudyChapterRequest(studyId, state.chapterId, {
        title: state.title,
        position: state.position,
        counting: state.counting,
        orientation: state.orientation,
        tags: state.tags,
        tree: state.tree,
        hideMoves: state.hideMoves,
        expectedRevision: revision,
      });
      setRevision(result.revision);
      setSavedSnapshot(snapshot);
      setSaveStatus('saved');
      void queryClient.invalidateQueries({ queryKey: ['study', studyId] });
    } catch (error) {
      if (error instanceof StudyApiError && error.status === 409) {
        setSaveStatus('conflict');
      } else {
        setSaveStatus('error');
      }
    } finally {
      savingRef.current = false;
    }
  }, [editorState, queryClient, revision, saveStatus, studyId]);

  useEffect(() => {
    if (!editorState || !dirty || saveStatus === 'conflict' || saveStatus === 'saving' || saveStatus === 'error') {
      return;
    }
    const timeout = setTimeout(() => {
      void saveNow();
    }, 800);
    return () => clearTimeout(timeout);
  }, [editorState, dirty, saveStatus, saveNow]);

  useEffect(() => {
    if (!dirty) return;
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);

  const handleReloadLatest = async () => {
    const fresh = await query.refetch();
    const freshChapter = fresh.data?.chapters.find((chapter) => chapter.id === activeChapter?.id);
    if (!freshChapter || !fresh.data) return;
    const { state, snapshot } = chapterToEditorSnapshot(freshChapter);
    setEditorState(state);
    setSavedSnapshot(snapshot);
    setRevision(fresh.data.revision);
    setSaveStatus('idle');
    setRemoteUpdate(null);
  };

  const handleKeepDraftCopy = async () => {
    if (!editorState) return;
    try {
      const response = await fetch(`/api/studies/${encodeURIComponent(studyId)}/chapters`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: `${editorState.title} (copy)`.slice(0, STUDY_LIMITS.chapterTitleMax),
          source: 'edit',
          position: editorState.position,
          counting: editorState.counting,
          orientation: editorState.orientation,
          tags: editorState.tags,
          tree: editorState.tree,
          hideMoves: editorState.hideMoves,
        }),
      });
      if (!response.ok) throw new Error('copy failed');
      const data = await response.json() as { chapter: StudyChapter };
      setSaveStatus('idle');
      setRemoteUpdate(null);
      loadedChapterIdRef.current = null;
      void queryClient.invalidateQueries({ queryKey: ['study', studyId] });
      void navigate(studyChapterEditRoute(studyId, data.chapter.id));
    } catch {
      setSaveStatus('error');
    }
  };

  if (query.isPending) {
    return (
      <div className="min-h-screen bg-surface">
        <Header active="studies" />
        <main id="main-content" className="ui-page py-6" aria-live="polite">
          <div className="ui-card h-40 animate-pulse bg-surface-alt" />
          <span className="sr-only">{t('studies.loading')}</span>
        </main>
      </div>
    );
  }

  if (query.isError || !details) {
    return (
      <div className="min-h-screen bg-surface">
        <Header active="studies" />
        <main id="main-content" className="ui-page py-10">
          <div className="ui-card max-w-lg" role="alert">
            <h1 className="text-lg font-semibold text-text-bright">{t('studies.not_found_title')}</h1>
            <Link to={routes.studies} className="ui-btn-secondary mt-3 inline-flex px-3 py-1.5 text-sm">
              {t('studies.back_to_studies')}
            </Link>
          </div>
        </main>
      </div>
    );
  }

  if (!canEditStudy(details.callerRole)) {
    return (
      <div className="min-h-screen bg-surface">
        <Header active="studies" />
        <main id="main-content" className="ui-page py-10">
          <div className="ui-card max-w-lg">
            <p className="text-sm text-text-bright">{t('studies.not_found_desc')}</p>
            <Link to={studyRoute(studyId)} className="ui-btn-secondary mt-3 inline-flex px-3 py-1.5 text-sm">
              {t('studies.view')}
            </Link>
          </div>
        </main>
      </div>
    );
  }

  if (!activeChapter || !editorState) {
    return (
      <div className="min-h-screen bg-surface">
        <Header active="studies" />
        <main id="main-content" className="ui-page py-10">
          <p className="text-sm text-text-dim">{t('studies.editor_no_chapter')}</p>
        </main>
      </div>
    );
  }

  const selectedPath = getSelectedNodePath(editorState) ?? [];
  const selectedNode = getSelectedNode(editorState);
  const replay = getStateAtPath({
    position: editorState.position,
    counting: editorState.counting,
    tree: editorState.tree,
  }, selectedPath);
  const gameState = replay.state;
  const startingTurn = getChapterStartingTurn(editorState.position);
  const flat = flattenStudyTree(editorState.tree, startingTurn);
  const checkSquare = gameState.isCheck ? findKing(gameState.board, gameState.turn) : null;
  const boardArrows = toBoardArrows(selectedNode?.arrows);
  const boardHighlights = toBoardHighlights(selectedNode?.circles);

  const handleSquareClick = (pos: Position) => {
    if (circleMode) {
      if (!selectedNode) return;
      setEditorState(toggleNodeCircle(editorState, selectedNode.id, pos, circleColor));
      return;
    }
    const piece = gameState.board[pos.row]?.[pos.col];
    if (selectedSquare) {
      const isTarget = legalMoves.some((move) => move.row === pos.row && move.col === pos.col);
      if (isTarget) {
        setEditorState(playStudyMove(editorState, selectedSquare, pos));
        setSelectedSquare(null);
        setLegalMoves([]);
        return;
      }
      if (piece && piece.color === gameState.turn) {
        setSelectedSquare(pos);
        setLegalMoves(getLegalMoves(gameState.board, pos));
        return;
      }
      setSelectedSquare(null);
      setLegalMoves([]);
      return;
    }
    if (piece && piece.color === gameState.turn) {
      setSelectedSquare(pos);
      setLegalMoves(getLegalMoves(gameState.board, pos));
    }
  };

  const handlePieceDrop = (from: Position, to: Position) => {
    const next = playStudyMove(editorState, from, to);
    setEditorState(next);
    setSelectedSquare(null);
    setLegalMoves([]);
  };

  const handleArrowsChange = (arrows: Array<{ from: Position; to: Position }>) => {
    if (!selectedNode) return;
    setEditorState(setNodeArrows(
      editorState,
      selectedNode.id,
      arrows.map((arrow) => ({ from: arrow.from, to: arrow.to, color: 'green' as const })),
    ));
  };

  const handleChapterReorder = (chapterId: string, direction: -1 | 1) => {
    const ids = details.chapters.map((chapter) => chapter.id);
    const index = ids.indexOf(chapterId);
    const target = index + direction;
    if (index === -1 || target < 0 || target >= ids.length) return;
    const next = [...ids];
    [next[index], next[target]] = [next[target], next[index]];
    reorderChapters.mutate(next);
  };

  const handleChapterDelete = (chapter: StudyChapter) => {
    if (details.chapters.length <= 1) return;
    if (!window.confirm(t('studies.editor_delete_chapter_confirm'))) return;
    deleteChapter.mutate(chapter.id, {
      onSuccess: () => {
        if (chapter.id === activeChapter.id) {
          const next = details.chapters.find((item) => item.id !== chapter.id);
          loadedChapterIdRef.current = null;
          if (next) {
            void navigate(studyChapterEditRoute(studyId, next.id), { replace: true });
          }
        }
      },
    });
  };

  const handleTagsChange = (tags: Record<string, string>) => {
    setEditorState(updateStudyEditorMeta(editorState, { tags }));
  };

  const addTag = () => {
    let index = 1;
    let key = `Tag ${index}`;
    while (key in editorState.tags) {
      index += 1;
      key = `Tag ${index}`;
    }
    handleTagsChange({ ...editorState.tags, [key]: '' });
  };

  const renameTagKey = (oldKey: string, newKey: string) => {
    const next: Record<string, string> = {};
    for (const [key, value] of Object.entries(editorState.tags)) {
      next[key === oldKey ? newKey : key] = value;
    }
    handleTagsChange(next);
  };

  const removeTag = (key: string) => {
    const next = { ...editorState.tags };
    delete next[key];
    handleTagsChange(next);
  };

  const saveStatusLabel = saveStatus === 'saving'
    ? t('studies.editor_save_saving')
    : saveStatus === 'saved'
      ? t('studies.editor_save_saved')
      : saveStatus === 'error'
        ? t('studies.editor_save_error')
        : null;

  return (
    <div className="min-h-screen bg-surface">
      <Header active="studies" />
      <main id="main-content" className="ui-page py-4 lg:py-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <h1 className="truncate text-xl font-bold text-text-bright">{editorState.title || details.name}</h1>
            <p className="text-xs text-text-dim">{details.name}</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-text-dim" aria-live="polite" data-testid="study-save-status">
              {saveStatusLabel}
            </span>
            {saveStatus === 'error' && (
              <button type="button" onClick={() => void saveNow()} className="ui-btn-secondary px-2.5 py-1 text-xs">
                {t('studies.editor_save_retry')}
              </button>
            )}
            {online.length > 0 && (
              <span className="text-xs text-text-dim">{t('studies.online')}: {online.map((m) => m.username || t('common.guest')).join(', ')}</span>
            )}
            <Link to={studyChapterRoute(studyId, activeChapter.id)} className="ui-btn-secondary px-3 py-1.5 text-xs">
              {t('studies.view')}
            </Link>
          </div>
        </div>

        {(saveStatus === 'conflict' || remoteUpdate) && (
          <div className="mt-3 flex flex-col gap-2 rounded-xl border border-danger/50 bg-surface-alt p-3 text-sm" role="alert">
            <p className="font-semibold text-text-bright">
              {remoteUpdate ? t('studies.updated_by', { username: remoteUpdate.username }) : t('studies.editor_conflict_title')}
            </p>
            <p className="text-xs text-text-dim">{t('studies.editor_conflict_desc')}</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => void handleReloadLatest()} className="ui-btn-secondary px-3 py-1.5 text-xs">
                {t('studies.reload_latest')}
              </button>
              <button type="button" onClick={() => void handleKeepDraftCopy()} className="ui-btn-secondary px-3 py-1.5 text-xs">
                {t('studies.editor_keep_copy')}
              </button>
            </div>
          </div>
        )}

        <div className="mt-4 grid gap-4 lg:grid-cols-[240px_minmax(0,1fr)_320px]">
          <aside className="ui-card flex flex-col gap-3 p-3" aria-label={t('studies.tab_chapters')}>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-text-bright">{t('studies.tab_chapters')}</h2>
              <button
                type="button"
                onClick={() => setAddChapterOpen(true)}
                disabled={details.chapters.length >= STUDY_LIMITS.chaptersMax}
                className="ui-btn-secondary px-2 py-1 text-xs"
              >
                + {t('studies.editor_add_chapter')}
              </button>
            </div>
            <ol className="flex flex-col gap-1 text-sm">
              {details.chapters.map((chapter) => (
                <li key={chapter.id} className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      loadedChapterIdRef.current = null;
                      void navigate(studyChapterEditRoute(studyId, chapter.id));
                    }}
                    aria-current={chapter.id === activeChapter.id ? 'true' : undefined}
                    className={`flex-1 truncate rounded px-2 py-1.5 text-left ${
                      chapter.id === activeChapter.id
                        ? 'bg-primary/20 font-semibold text-primary-light'
                        : 'text-text-bright hover:bg-surface-hover'
                    }`}
                  >
                    {chapter.title}
                  </button>
                  <button
                    type="button"
                    aria-label={t('studies.editor_move_chapter_up')}
                    onClick={() => handleChapterReorder(chapter.id, -1)}
                    className="ui-btn-secondary px-1.5 py-0.5 text-[10px]"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    aria-label={t('studies.editor_move_chapter_down')}
                    onClick={() => handleChapterReorder(chapter.id, 1)}
                    className="ui-btn-secondary px-1.5 py-0.5 text-[10px]"
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    aria-label={t('studies.editor_delete_chapter')}
                    onClick={() => handleChapterDelete(chapter)}
                    disabled={details.chapters.length <= 1}
                    className="ui-btn-secondary px-1.5 py-0.5 text-[10px]"
                  >
                    ✕
                  </button>
                </li>
              ))}
            </ol>
          </aside>

          <section className="flex flex-col gap-3">
            <div className="mx-auto w-full max-w-[560px]">
              <Board
                board={gameState.board}
                playerColor={editorState.orientation}
                draggableColor={circleMode ? null : editorState.orientation}
                isMyTurn={!circleMode}
                legalMoves={legalMoves}
                selectedSquare={selectedSquare}
                lastMove={replay.lastMove}
                isCheck={gameState.isCheck}
                checkSquare={checkSquare}
                onSquareClick={handleSquareClick}
                onPieceDrop={handlePieceDrop}
                arrows={boardArrows}
                onArrowsChange={handleArrowsChange}
                squareHighlights={boardHighlights}
              />
            </div>
            <p className="text-center text-xs text-text-dim">
              {circleMode ? t('studies.editor_circle_mode_help') : t('studies.editor_arrow_help')}
            </p>

            <div className="ui-card p-3">
              <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-text-dim">{t('studies.moves')}</h2>
              <ol className="flex max-h-56 flex-col gap-0.5 overflow-y-auto text-sm">
                {flat.length === 0 && <li className="text-xs text-text-dim">{t('studies.no_chapters')}</li>}
                {flat.map((entry) => {
                  const isCurrent = pathsEqual(entry.path, selectedPath);
                  const moveNumber = getMoveNumberAtPly(entry.ply, startingTurn);
                  return (
                    <li key={entry.node.id} style={{ marginLeft: `${entry.depth * 14}px` }}>
                      <button
                        type="button"
                        onClick={() => {
                          setEditorState(selectStudyNode(editorState, entry.node.id));
                          setSelectedSquare(null);
                          setLegalMoves([]);
                        }}
                        aria-current={isCurrent ? 'true' : undefined}
                        className={`rounded px-1.5 py-0.5 text-left ${
                          isCurrent
                            ? 'bg-primary/20 font-semibold text-primary-light'
                            : 'text-text-bright hover:bg-surface-hover'
                        }`}
                      >
                        {entry.isWhiteMove ? `${moveNumber}. ` : `${moveNumber}... `}{entry.node.san}
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>
          </section>

          <aside className="ui-card flex flex-col gap-4 p-4" aria-label={t('studies.editor_title')}>
            <div className="flex flex-col gap-1 text-sm">
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold uppercase tracking-wide text-text-dim">{t('studies.editor_setup_chapter_title')}</span>
                <input
                  value={editorState.title}
                  onChange={(event) => setEditorState(updateStudyEditorMeta(editorState, { title: event.target.value }))}
                  maxLength={STUDY_LIMITS.chapterTitleMax}
                  className="ui-input text-sm"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2 text-sm">
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold uppercase tracking-wide text-text-dim">{t('studies.editor_orientation')}</span>
                <select
                  value={editorState.orientation}
                  onChange={(event) => setEditorState(updateStudyEditorMeta(editorState, { orientation: event.target.value as PieceColor }))}
                  className="ui-input text-sm"
                >
                  <option value="white">{t('studies.editor_white')}</option>
                  <option value="black">{t('studies.editor_black')}</option>
                </select>
              </label>
              <label className="flex flex-col justify-end gap-1">
                <span className="text-xs font-semibold uppercase tracking-wide text-text-dim">{t('studies.editor_hide_moves')}</span>
                <span className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={editorState.hideMoves}
                    onChange={(event) => setEditorState(updateStudyEditorMeta(editorState, { hideMoves: event.target.checked }))}
                  />
                  <span className="text-xs text-text-dim">{t('studies.editor_hide_moves_help')}</span>
                </span>
              </label>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-text-dim">{t('studies.editor_tags')}</h3>
                <button
                  type="button"
                  onClick={addTag}
                  disabled={Object.keys(editorState.tags).length >= STUDY_LIMITS.tagsMax}
                  className="ui-btn-secondary px-2 py-0.5 text-[10px]"
                >
                  {t('studies.editor_add_tag')}
                </button>
              </div>
              <div className="mt-1 flex flex-col gap-1">
                {Object.entries(editorState.tags).map(([key, value]) => (
                  <div key={key} className="flex items-center gap-1">
                    <input
                      aria-label={t('studies.editor_tag_key')}
                      value={key}
                      onChange={(event) => renameTagKey(key, event.target.value)}
                      maxLength={STUDY_LIMITS.tagKeyMax}
                      className="ui-input w-24 text-xs"
                    />
                    <input
                      aria-label={t('studies.editor_tag_value')}
                      value={value}
                      onChange={(event) => handleTagsChange({ ...editorState.tags, [key]: event.target.value })}
                      maxLength={STUDY_LIMITS.tagValueMax}
                      className="ui-input flex-1 text-xs"
                    />
                    <button
                      type="button"
                      aria-label={t('studies.editor_remove_tag')}
                      onClick={() => removeTag(key)}
                      className="ui-btn-secondary px-1.5 py-0.5 text-[10px]"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t border-border pt-3">
              {!selectedNode ? (
                <p className="text-xs text-text-dim">{t('studies.editor_select_node_hint')}</p>
              ) : (
                <div className="flex flex-col gap-3">
                  <label className="flex flex-col gap-1 text-sm">
                    <span className="text-xs font-semibold uppercase tracking-wide text-text-dim">{t('studies.editor_node_comment')}</span>
                    <textarea
                      value={selectedNode.comment ?? ''}
                      onChange={(event) => setEditorState(setNodeComment(editorState, selectedNode.id, event.target.value))}
                      maxLength={STUDY_LIMITS.commentMax}
                      rows={3}
                      placeholder={t('studies.editor_node_comment_placeholder')}
                      className="ui-input text-xs"
                    />
                  </label>

                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-text-dim">{t('studies.editor_nags')}</h3>
                    <div className="mt-1 flex flex-wrap gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditorState((current) => {
                            if (!current) return current;
                            return (selectedNode.nags ?? []).reduce(
                              (acc, nag) => toggleNodeNag(acc, selectedNode.id, nag),
                              current,
                            );
                          });
                        }}
                        className="ui-btn-secondary px-2 py-0.5 text-xs"
                      >
                        {t('studies.editor_nag_none')}
                      </button>
                      {STUDY_NAG_OPTIONS.map((nag) => (
                        <button
                          key={nag}
                          type="button"
                          aria-pressed={selectedNode.nags?.includes(nag) ?? false}
                          onClick={() => setEditorState(toggleNodeNag(editorState, selectedNode.id, nag))}
                          className={`ui-btn-secondary px-2 py-0.5 text-xs ${selectedNode.nags?.includes(nag) ? 'border-primary/50 text-primary-light' : ''}`}
                        >
                          {nag}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-text-dim">{t('studies.editor_annotations')}</h3>
                    <div className="mt-1 flex items-center gap-2">
                      <button
                        type="button"
                        aria-pressed={circleMode}
                        onClick={() => setCircleMode((current) => !current)}
                        className={`ui-btn-secondary px-2 py-1 text-xs ${circleMode ? 'border-primary/50 text-primary-light' : ''}`}
                      >
                        {t('studies.editor_circle_mode')}
                      </button>
                      {(['green', 'red', 'blue', 'yellow'] as const).map((color) => (
                        <button
                          key={color}
                          type="button"
                          aria-label={color}
                          aria-pressed={circleColor === color}
                          onClick={() => setCircleColor(color)}
                          className={`h-5 w-5 rounded-full border ${circleColor === color ? 'ring-2 ring-primary' : 'border-border'}`}
                          style={{ backgroundColor: color === 'yellow' ? '#e68f00' : color }}
                        />
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => setEditorState(deleteStudyNode(editorState, selectedNode.id))}
                      className="ui-btn-secondary mt-2 mr-2 px-2 py-1 text-xs"
                    >
                      {t('studies.editor_delete_node')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditorState(promoteVariation(editorState, selectedNode.id))}
                      className="ui-btn-secondary mt-2 px-2 py-1 text-xs"
                    >
                      {t('studies.editor_promote_variation')}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </aside>
        </div>
      </main>

      {addChapterOpen && (
        <AddChapterDialog
          studyId={studyId}
          onClose={() => setAddChapterOpen(false)}
          onCreated={(chapterId) => {
            setAddChapterOpen(false);
            loadedChapterIdRef.current = null;
            void queryClient.invalidateQueries({ queryKey: ['study', studyId] });
            void navigate(studyChapterEditRoute(studyId, chapterId));
          }}
        />
      )}
    </div>
  );
}
