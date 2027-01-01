import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { findKing, getLegalMoves } from '@shared/engine';
import type { PieceColor, Position } from '@shared/types';
import {
  STUDY_LIMITS,
  STUDY_NAG_OPTIONS,
  canEditStudy,
  type StudyChapter,
  type StudyDetails,
  type StudyMoveNode,
} from '@shared/study';
import { useTranslation } from '../lib/i18n';
import { localizeMoveNotation } from '../lib/boardNotation';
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
  useDeleteChapterMutation,
  useReorderChaptersMutation,
} from '../queries/studies';
import { useStudyRoom } from '../hooks/useStudyRoom';
import AddChapterDialog from './StudyAddChapterDialog';
import StudyPageFrame from './StudyPageFrame';
import Board from './Board';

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

function EditorMessagePage({ children }: { children: ReactNode }) {
  return <StudyPageFrame mainClassName="ui-page py-10">{children}</StudyPageFrame>;
}

function EditorTopBar({
  title,
  studyName,
  saveStatus,
  saveStatusLabel,
  onRetry,
  online,
  studyId,
  chapterId,
}: {
  title: string;
  studyName: string;
  saveStatus: 'idle' | 'saving' | 'saved' | 'error' | 'conflict';
  saveStatusLabel: string | null;
  onRetry: () => void;
  online: Array<{ username: string }>;
  studyId: string;
  chapterId: string;
}) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="min-w-0">
        <h1 className="truncate text-xl font-bold text-text-bright">{title || studyName}</h1>
        <p className="text-xs text-text-dim">{studyName}</p>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-xs text-text-dim" aria-live="polite" data-testid="study-save-status">
          {saveStatusLabel}
        </span>
        {saveStatus === 'error' && (
          <button type="button" onClick={onRetry} className="ui-btn-secondary px-2.5 py-1 text-xs">
            {t('studies.editor_save_retry')}
          </button>
        )}
        {online.length > 0 && (
          <span className="text-xs text-text-dim">{t('studies.online')}: {online.map((m) => m.username || t('common.guest')).join(', ')}</span>
        )}
        <Link to={studyChapterRoute(studyId, chapterId)} className="ui-btn-secondary px-3 py-1.5 text-xs">
          {t('studies.view')}
        </Link>
      </div>
    </div>
  );
}

function ConflictBanner({
  remoteUpdate,
  onReloadLatest,
  onKeepDraftCopy,
}: {
  remoteUpdate: { username: string; chapterId: string } | null;
  onReloadLatest: () => void;
  onKeepDraftCopy: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="mt-3 flex flex-col gap-2 rounded-card border border-danger/50 bg-surface-alt p-3 text-sm" role="alert">
      <p className="font-semibold text-text-bright">
        {remoteUpdate ? t('studies.updated_by', { username: remoteUpdate.username }) : t('studies.editor_conflict_title')}
      </p>
      <p className="text-xs text-text-dim">{t('studies.editor_conflict_desc')}</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={onReloadLatest} className="ui-btn-secondary px-3 py-1.5 text-xs">
          {t('studies.reload_latest')}
        </button>
        <button type="button" onClick={onKeepDraftCopy} className="ui-btn-secondary px-3 py-1.5 text-xs">
          {t('studies.editor_keep_copy')}
        </button>
      </div>
    </div>
  );
}

function ChapterSidebar({
  chapters,
  activeChapterId,
  onAddChapter,
  onSelectChapter,
  onReorder,
  onDelete,
}: {
  chapters: StudyChapter[];
  activeChapterId: string;
  onAddChapter: () => void;
  onSelectChapter: (chapterId: string) => void;
  onReorder: (chapterId: string, direction: -1 | 1) => void;
  onDelete: (chapter: StudyChapter) => void;
}) {
  const { t } = useTranslation();
  return (
    <aside className="ui-card flex flex-col gap-3 p-3" aria-label={t('studies.tab_chapters')}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-text-bright">{t('studies.tab_chapters')}</h2>
        <button
          type="button"
          onClick={onAddChapter}
          disabled={chapters.length >= STUDY_LIMITS.chaptersMax}
          className="ui-btn-secondary px-2 py-1 text-xs"
        >
          + {t('studies.editor_add_chapter')}
        </button>
      </div>
      <ol className="flex flex-col gap-1 text-sm">
        {chapters.map((chapter) => (
          <li key={chapter.id} className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onSelectChapter(chapter.id)}
              aria-current={chapter.id === activeChapterId ? 'true' : undefined}
              className={`flex-1 truncate rounded px-2 py-1.5 text-left ${
                chapter.id === activeChapterId
                  ? 'bg-primary/20 font-semibold text-primary-light'
                  : 'text-text-bright hover:bg-surface-hover'
              }`}
            >
              {chapter.title}
            </button>
            <button
              type="button"
              aria-label={t('studies.editor_move_chapter_up')}
              onClick={() => onReorder(chapter.id, -1)}
              className="ui-btn-secondary px-1.5 py-0.5 text-[0.625rem]"
            >
              ↑
            </button>
            <button
              type="button"
              aria-label={t('studies.editor_move_chapter_down')}
              onClick={() => onReorder(chapter.id, 1)}
              className="ui-btn-secondary px-1.5 py-0.5 text-[0.625rem]"
            >
              ↓
            </button>
            <button
              type="button"
              aria-label={t('studies.editor_delete_chapter')}
              onClick={() => onDelete(chapter)}
              disabled={chapters.length <= 1}
              className="ui-btn-secondary px-1.5 py-0.5 text-[0.625rem]"
            >
              ✕
            </button>
          </li>
        ))}
      </ol>
    </aside>
  );
}

function EditorMovesPanel({
  flat,
  selectedPath,
  startingTurn,
  onSelectNode,
}: {
  flat: ReturnType<typeof flattenStudyTree>;
  selectedPath: number[];
  startingTurn: PieceColor;
  onSelectNode: (nodeId: string) => void;
}) {
  const { t, lang } = useTranslation();
  return (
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
                onClick={() => onSelectNode(entry.node.id)}
                aria-current={isCurrent ? 'true' : undefined}
                className={`rounded px-1.5 py-0.5 text-left ${
                  isCurrent
                    ? 'bg-primary/20 font-semibold text-primary-light'
                    : 'text-text-bright hover:bg-surface-hover'
                }`}
              >
                {entry.isWhiteMove ? `${moveNumber}. ` : `${moveNumber}... `}{localizeMoveNotation(entry.node.san, lang)}
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function EditorTagsSection({
  tags,
  onChange,
}: {
  tags: Record<string, string>;
  onChange: (tags: Record<string, string>) => void;
}) {
  const { t } = useTranslation();

  const addTag = () => {
    let index = 1;
    let key = `Tag ${index}`;
    while (key in tags) {
      index += 1;
      key = `Tag ${index}`;
    }
    onChange({ ...tags, [key]: '' });
  };

  const renameTagKey = (oldKey: string, newKey: string) => {
    const next: Record<string, string> = {};
    for (const [key, value] of Object.entries(tags)) {
      next[key === oldKey ? newKey : key] = value;
    }
    onChange(next);
  };

  const removeTag = (key: string) => {
    const next = { ...tags };
    delete next[key];
    onChange(next);
  };

  return (
    <div>
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-text-dim">{t('studies.editor_tags')}</h3>
        <button
          type="button"
          onClick={addTag}
          disabled={Object.keys(tags).length >= STUDY_LIMITS.tagsMax}
          className="ui-btn-secondary px-2 py-0.5 text-[0.625rem]"
        >
          {t('studies.editor_add_tag')}
        </button>
      </div>
      <div className="mt-1 flex flex-col gap-1">
        {Object.entries(tags).map(([key, value]) => (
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
              onChange={(event) => onChange({ ...tags, [key]: event.target.value })}
              maxLength={STUDY_LIMITS.tagValueMax}
              className="ui-input flex-1 text-xs"
            />
            <button
              type="button"
              aria-label={t('studies.editor_remove_tag')}
              onClick={() => removeTag(key)}
              className="ui-btn-secondary px-1.5 py-0.5 text-[0.625rem]"
            >
              ✕
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function EditorNodePanel({
  editorState,
  setEditorState,
  selectedNode,
  circleMode,
  onToggleCircleMode,
  circleColor,
  onSelectCircleColor,
}: {
  editorState: StudyEditorState;
  setEditorState: Dispatch<SetStateAction<StudyEditorState>>;
  selectedNode: StudyMoveNode | null;
  circleMode: boolean;
  onToggleCircleMode: () => void;
  circleColor: 'green' | 'red' | 'blue' | 'yellow';
  onSelectCircleColor: (color: 'green' | 'red' | 'blue' | 'yellow') => void;
}) {
  const { t } = useTranslation();
  if (!selectedNode) {
    return <p className="text-xs text-text-dim">{t('studies.editor_select_node_hint')}</p>;
  }
  return (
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
              setEditorState((current) => (selectedNode.nags ?? []).reduce(
                (acc, nag) => toggleNodeNag(acc, selectedNode.id, nag),
                current,
              ));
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
            onClick={onToggleCircleMode}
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
              onClick={() => onSelectCircleColor(color)}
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
  );
}

function EditorSettingsPanel({
  editorState,
  setEditorState,
  selectedNode,
  circleMode,
  onToggleCircleMode,
  circleColor,
  onSelectCircleColor,
}: {
  editorState: StudyEditorState;
  setEditorState: Dispatch<SetStateAction<StudyEditorState>>;
  selectedNode: StudyMoveNode | null;
  circleMode: boolean;
  onToggleCircleMode: () => void;
  circleColor: 'green' | 'red' | 'blue' | 'yellow';
  onSelectCircleColor: (color: 'green' | 'red' | 'blue' | 'yellow') => void;
}) {
  const { t } = useTranslation();
  return (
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

      <EditorTagsSection
        tags={editorState.tags}
        onChange={(tags) => setEditorState(updateStudyEditorMeta(editorState, { tags }))}
      />

      <div className="border-t border-border pt-3">
        <EditorNodePanel
          editorState={editorState}
          setEditorState={setEditorState}
          selectedNode={selectedNode}
          circleMode={circleMode}
          onToggleCircleMode={onToggleCircleMode}
          circleColor={circleColor}
          onSelectCircleColor={onSelectCircleColor}
        />
      </div>
    </aside>
  );
}

function EditorBoardSection({
  editorState,
  replay,
  gameState,
  checkSquare,
  selectedSquare,
  legalMoves,
  boardArrows,
  boardHighlights,
  circleMode,
  onSquareClick,
  onPieceDrop,
  onArrowsChange,
}: {
  editorState: StudyEditorState;
  replay: ReturnType<typeof getStateAtPath>;
  gameState: { board: EditorBoardSectionBoard; isCheck: boolean; turn: PieceColor };
  checkSquare: Position | null;
  selectedSquare: Position | null;
  legalMoves: Position[];
  boardArrows: ReturnType<typeof toBoardArrows>;
  boardHighlights: ReturnType<typeof toBoardHighlights>;
  circleMode: boolean;
  onSquareClick: (pos: Position) => void;
  onPieceDrop: (from: Position, to: Position) => void;
  onArrowsChange: (arrows: Array<{ from: Position; to: Position }>) => void;
}) {
  const { t } = useTranslation();
  return (
    <>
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
          onSquareClick={onSquareClick}
          onPieceDrop={onPieceDrop}
          arrows={boardArrows}
          onArrowsChange={onArrowsChange}
          squareHighlights={boardHighlights}
        />
      </div>
      <p className="text-center text-xs text-text-dim">
        {circleMode ? t('studies.editor_circle_mode_help') : t('studies.editor_arrow_help')}
      </p>
    </>
  );
}

type EditorBoardSectionBoard = Parameters<typeof Board>[0]['board'];

function EditorCanvas({
  editorState,
  setEditorState,
}: {
  editorState: StudyEditorState;
  setEditorState: Dispatch<SetStateAction<StudyEditorState>>;
}) {
  const [selectedSquare, setSelectedSquare] = useState<Position | null>(null);
  const [legalMoves, setLegalMoves] = useState<Position[]>([]);
  const [circleMode, setCircleMode] = useState(false);
  const [circleColor, setCircleColor] = useState<'green' | 'red' | 'blue' | 'yellow'>('green');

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
    setEditorState(playStudyMove(editorState, from, to));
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

  return (
    <>
      <section className="flex flex-col gap-3">
        <EditorBoardSection
          editorState={editorState}
          replay={replay}
          gameState={gameState}
          checkSquare={checkSquare}
          selectedSquare={selectedSquare}
          legalMoves={legalMoves}
          boardArrows={boardArrows}
          boardHighlights={boardHighlights}
          circleMode={circleMode}
          onSquareClick={handleSquareClick}
          onPieceDrop={handlePieceDrop}
          onArrowsChange={handleArrowsChange}
        />
        <EditorMovesPanel
          flat={flat}
          selectedPath={selectedPath}
          startingTurn={startingTurn}
          onSelectNode={(nodeId) => {
            setEditorState(selectStudyNode(editorState, nodeId));
            setSelectedSquare(null);
            setLegalMoves([]);
          }}
        />
      </section>

      <EditorSettingsPanel
        editorState={editorState}
        setEditorState={setEditorState}
        selectedNode={selectedNode}
        circleMode={circleMode}
        onToggleCircleMode={() => setCircleMode((current) => !current)}
        circleColor={circleColor}
        onSelectCircleColor={setCircleColor}
      />
    </>
  );
}

function StudyEditorWorkspace({
  studyId,
  details,
  activeChapter,
  refetch,
}: {
  studyId: string;
  details: StudyDetails;
  activeChapter: StudyChapter;
  refetch: () => Promise<{ data?: StudyDetails }>;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [initialSnapshot] = useState(() => chapterToEditorSnapshot(activeChapter));
  const [editorState, setEditorState] = useState<StudyEditorState>(initialSnapshot.state);
  const [savedSnapshot, setSavedSnapshot] = useState(initialSnapshot.snapshot);
  const [revision, setRevision] = useState(details.revision);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error' | 'conflict'>('idle');
  const [remoteUpdate, setRemoteUpdate] = useState<{ username: string; chapterId: string } | null>(null);
  const [addChapterOpen, setAddChapterOpen] = useState(false);
  const savingRef = useRef(false);
  const dirtyRef = useRef(false);

  const deleteChapter = useDeleteChapterMutation(studyId);
  const reorderChapters = useReorderChaptersMutation(studyId);

  const editorSnapshot = serializeEditorState(editorState);
  const dirty = editorSnapshot !== savedSnapshot;

  useEffect(() => {
    dirtyRef.current = dirty;
  }, [dirty]);

  const { online } = useStudyRoom({
    studyId,
    enabled: Boolean(details) && canEditStudy(details?.callerRole ?? null),
    onRemoteUpdate: (update) => {
      if (update.chapterId !== activeChapter.id) {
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
    const fresh = await refetch();
    const freshChapter = fresh.data?.chapters.find((chapter) => chapter.id === activeChapter.id);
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
      void queryClient.invalidateQueries({ queryKey: ['study', studyId] });
      void navigate(studyChapterEditRoute(studyId, data.chapter.id));
    } catch {
      setSaveStatus('error');
    }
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
          if (next) {
            void navigate(studyChapterEditRoute(studyId, next.id), { replace: true });
          }
        }
      },
    });
  };

  const saveStatusLabel = saveStatus === 'saving'
    ? t('studies.editor_save_saving')
    : saveStatus === 'saved'
      ? t('studies.editor_save_saved')
      : saveStatus === 'error'
        ? t('studies.editor_save_error')
        : null;

  return (
    <>
      <StudyPageFrame mainClassName="ui-page py-4 lg:py-6">
        <EditorTopBar
          title={editorState.title}
          studyName={details.name}
          saveStatus={saveStatus}
          saveStatusLabel={saveStatusLabel}
          onRetry={() => void saveNow()}
          online={online}
          studyId={studyId}
          chapterId={activeChapter.id}
        />

        {(saveStatus === 'conflict' || remoteUpdate) && (
          <ConflictBanner
            remoteUpdate={remoteUpdate}
            onReloadLatest={() => void handleReloadLatest()}
            onKeepDraftCopy={() => void handleKeepDraftCopy()}
          />
        )}

        <div className="mt-4 grid gap-4 lg:grid-cols-[240px_minmax(0,1fr)_320px]">
          <ChapterSidebar
            chapters={details.chapters}
            activeChapterId={activeChapter.id}
            onAddChapter={() => setAddChapterOpen(true)}
            onSelectChapter={(chapterId) => {
              void navigate(studyChapterEditRoute(studyId, chapterId));
            }}
            onReorder={handleChapterReorder}
            onDelete={handleChapterDelete}
          />

          <EditorCanvas editorState={editorState} setEditorState={setEditorState} />
        </div>
      </StudyPageFrame>

      {addChapterOpen && (
        <AddChapterDialog
          studyId={studyId}
          onClose={() => setAddChapterOpen(false)}
          onCreated={(chapterId) => {
            setAddChapterOpen(false);
            void queryClient.invalidateQueries({ queryKey: ['study', studyId] });
            void navigate(studyChapterEditRoute(studyId, chapterId));
          }}
        />
      )}
    </>
  );
}

export default function StudyEditorPage() {
  const { t } = useTranslation();
  const params = useParams<{ studyId: string; chapterId?: string }>();
  const studyId = params.studyId ?? '';
  const chapterIdParam = params.chapterId;
  const navigate = useNavigate();
  const query = useQuery(studyDetailsQueryOptions(studyId));
  const details = query.data;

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

  if (query.isPending) {
    return (
      <EditorMessagePage>
        <div className="ui-card h-40 animate-pulse bg-surface-alt" />
        <span className="sr-only">{t('studies.loading')}</span>
      </EditorMessagePage>
    );
  }

  if (query.isError || !details) {
    return (
      <EditorMessagePage>
        <div className="ui-card max-w-lg" role="alert">
          <h1 className="text-lg font-semibold text-text-bright">{t('studies.not_found_title')}</h1>
          <Link to={routes.studies} className="ui-btn-secondary mt-3 inline-flex px-3 py-1.5 text-sm">
            {t('studies.back_to_studies')}
          </Link>
        </div>
      </EditorMessagePage>
    );
  }

  if (!canEditStudy(details.callerRole)) {
    return (
      <EditorMessagePage>
        <div className="ui-card max-w-lg">
          <p className="text-sm text-text-bright">{t('studies.not_found_desc')}</p>
          <Link to={studyRoute(studyId)} className="ui-btn-secondary mt-3 inline-flex px-3 py-1.5 text-sm">
            {t('studies.view')}
          </Link>
        </div>
      </EditorMessagePage>
    );
  }

  if (!activeChapter) {
    return (
      <EditorMessagePage>
        <p className="text-sm text-text-dim">{t('studies.editor_no_chapter')}</p>
      </EditorMessagePage>
    );
  }

  return (
    <StudyEditorWorkspace
      key={activeChapter.id}
      studyId={studyId}
      details={details}
      activeChapter={activeChapter}
      refetch={query.refetch}
    />
  );
}
