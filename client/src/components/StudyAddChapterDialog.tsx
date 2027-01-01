import { useEffect, useMemo, useRef, useState, type Dispatch, type FormEvent, type SetStateAction } from 'react';
import { useQuery } from '@tanstack/react-query';
import { createInitialGameState } from '@shared/engine';
import { serializeAnalysisPosition } from '@shared/engineAdapter';
import { getMakrukPositionValidationErrors } from '@shared/makrukPositionValidation';
import type { Board as BoardType, Move, PieceColor, PieceType, Position } from '@shared/types';
import { STUDY_LIMITS, getInitialStudyPosition } from '@shared/study';
import {
  createEmptyEditorBoard,
  getEditorPositionStatus,
  movePieceOnBoard,
  parseEditorFen,
  withPieceAt,
  type EditorPieceTool,
  type EditorTool,
} from './AnalysisEditorLogic';
import { EditorPieceBank } from './AnalysisEditorTools';
import { useTranslation } from '../lib/i18n';
import { useAuth } from '../lib/auth';
import { StudyApiError, useCreateChapterMutation, useImportPgnMutation } from '../queries/studies';
import { buildStudyTreeFromMoves } from '../lib/studyTree';
import Board from './Board';

type ChapterSource = 'init' | 'edit' | 'fen' | 'pgn' | 'game';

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
  rulesProfile?: import('@shared/types').MakrukRulesProfile;
}

interface EditorStatus {
  canAnalyze: boolean;
  errors: string[];
}

interface CreateChapterParams {
  source: ChapterSource;
  chapterTitle: string;
  positionInput: string;
  pgnInput: string;
  editorBoard: BoardType;
  editorTurn: PieceColor;
  editorStatus: EditorStatus;
  selectedGameId: string;
  createChapter: ReturnType<typeof useCreateChapterMutation>;
  importPgn: ReturnType<typeof useImportPgnMutation>;
  t: (key: string) => string;
}

type CreateChapterResult = { ok: true; chapterId: string } | { ok: false; error: string };

function validateFen(input: string, t: (key: string) => string): { position: string } | { error: string } {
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
}

async function createChapterFromSource(params: CreateChapterParams): Promise<CreateChapterResult> {
  const { source, chapterTitle, createChapter, importPgn, t } = params;
  try {
    if (source === 'pgn') {
      if (!params.pgnInput.trim()) {
        return { ok: false, error: t('studies.editor_invalid_position') };
      }
      const result = await importPgn.mutateAsync({ pgn: params.pgnInput });
      const first = result.chapters[result.chapters.length - 1];
      return first ? { ok: true, chapterId: first.id } : { ok: false, error: t('studies.error') };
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
      return { ok: true, chapterId: created.chapter.id };
    }

    if (source === 'edit') {
      if (!params.editorStatus.canAnalyze) {
        return { ok: false, error: params.editorStatus.errors[0] ?? t('studies.editor_invalid_position') };
      }
      const serialized = serializeAnalysisPosition({ board: params.editorBoard, turn: params.editorTurn, counting: null });
      const created = await createChapter.mutateAsync({
        title: chapterTitle,
        source: 'edit',
        position: serialized.position,
        counting: serialized.counting,
        orientation: 'white',
      });
      return { ok: true, chapterId: created.chapter.id };
    }

    if (source === 'fen') {
      const validated = validateFen(params.positionInput, t);
      if ('error' in validated) return { ok: false, error: validated.error };
      const created = await createChapter.mutateAsync({
        title: chapterTitle,
        source: 'fen',
        position: validated.position,
        counting: null,
        orientation: 'white',
      });
      return { ok: true, chapterId: created.chapter.id };
    }

    if (!params.selectedGameId) {
      return { ok: false, error: t('studies.editor_game_empty') };
    }
    const response = await fetch(`/api/game/${encodeURIComponent(params.selectedGameId)}`);
    if (!response.ok) {
      return { ok: false, error: t('studies.error') };
    }
    const game = await response.json() as GameDetail;
    const startState = createInitialGameState(0, 0, game.rulesProfile ?? 'legacy-playok');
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
    return { ok: true, chapterId: created.chapter.id };
  } catch (err) {
    if (err instanceof StudyApiError) {
      if (err.errors?.length) {
        const firstError = err.errors[0];
        return {
          ok: false,
          error: `${firstError.message}${firstError.moveIndex ? ` (move ${firstError.moveIndex})` : ''}`,
        };
      }
      return { ok: false, error: err.message };
    }
    return { ok: false, error: t('studies.error') };
  }
}

function FenSourceFields({
  positionInput,
  onPositionChange,
}: {
  positionInput: string;
  onPositionChange: (value: string) => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-1 text-sm">
      <label className="flex flex-col gap-1">
        <span className="text-text-bright">{t('studies.editor_position_label')}</span>
        <textarea
          value={positionInput}
          onChange={(event) => onPositionChange(event.target.value)}
          rows={2}
          spellCheck={false}
          className="ui-input font-mono text-xs"
          placeholder={t('studies.editor_position_placeholder')}
        />
      </label>
      <p className="text-xs text-text-dim">{t('studies.editor_fen_hint')}</p>
    </div>
  );
}

function PgnSourceFields({
  pgnInput,
  onPgnChange,
}: {
  pgnInput: string;
  onPgnChange: (value: string) => void;
}) {
  const { t } = useTranslation();
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="text-text-bright">{t('studies.editor_pgn_label')}</span>
      <textarea
        value={pgnInput}
        onChange={(event) => onPgnChange(event.target.value)}
        rows={6}
        spellCheck={false}
        className="ui-input font-mono text-xs"
        placeholder={t('studies.editor_pgn_placeholder')}
      />
    </label>
  );
}

function EditBoardSourceFields({
  editorBoard,
  setEditorBoard,
  editorTurn,
  setEditorTurn,
  editorTool,
  setEditorTool,
  editorStatus,
}: {
  editorBoard: BoardType;
  setEditorBoard: Dispatch<SetStateAction<BoardType>>;
  editorTurn: PieceColor;
  setEditorTurn: (color: PieceColor) => void;
  editorTool: EditorTool;
  setEditorTool: (tool: EditorTool) => void;
  editorStatus: EditorStatus;
}) {
  const { t } = useTranslation();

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

  return (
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
  );
}

function GameSourceFields({
  selectedGameId,
  onSelectGame,
}: {
  selectedGameId: string;
  onSelectGame: (gameId: string) => void;
}) {
  const { t } = useTranslation();
  const { user } = useAuth();

  const gamesQuery = useQuery({
    queryKey: ['study', 'games', user?.id ?? ''],
    enabled: Boolean(user),
    staleTime: 1000 * 60,
    queryFn: async () => {
      const player = user?.username ?? user?.name ?? '';
      const response = await fetch(`/api/games/search?player=${encodeURIComponent(player)}&limit=10&page=1`);
      if (!response.ok) throw new Error(t('studies.editor_game_empty'));
      return await response.json() as { games: GameSearchResult[] };
    },
  });

  return (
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
            onChange={(event) => onSelectGame(event.target.value)}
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
  );
}

export default function AddChapterDialog({
  studyId,
  onClose,
  onCreated,
}: {
  studyId: string;
  onClose: () => void;
  onCreated: (chapterId: string) => void;
}) {
  const { t } = useTranslation();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const createChapter = useCreateChapterMutation(studyId);
  const importPgn = useImportPgnMutation(studyId);
  const [source, setSource] = useState<ChapterSource>('init');
  const [title, setTitle] = useState('');
  const [positionInput, setPositionInput] = useState('');
  const [pgnInput, setPgnInput] = useState('');
  const [editorBoard, setEditorBoard] = useState<BoardType>(() => createEmptyEditorBoard());
  const [editorTurn, setEditorTurn] = useState<PieceColor>('white');
  const [editorTool, setEditorTool] = useState<EditorTool>('white:K');
  const [selectedGameId, setSelectedGameId] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (typeof dialog.showModal === 'function') {
      try {
        dialog.showModal();
      } catch {
        dialog.setAttribute('open', '');
      }
    } else {
      dialog.setAttribute('open', '');
    }
  }, []);

  const editorStatus = useMemo(() => getEditorPositionStatus(editorBoard), [editorBoard]);

  const sources: Array<{ value: ChapterSource; label: string }> = [
    { value: 'init', label: t('studies.editor_source_init') },
    { value: 'edit', label: t('studies.editor_source_edit') },
    { value: 'fen', label: t('studies.editor_source_fen') },
    { value: 'pgn', label: t('studies.editor_source_pgn') },
    { value: 'game', label: t('studies.editor_source_game') },
  ];

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const result = await createChapterFromSource({
        source,
        chapterTitle: title.trim() || t('studies.chapter_title_default'),
        positionInput,
        pgnInput,
        editorBoard,
        editorTurn,
        editorStatus,
        selectedGameId,
        createChapter,
        importPgn,
        t,
      });
      if (result.ok) {
        onCreated(result.chapterId);
      } else {
        setError(result.error);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="add-chapter-title"
      aria-modal="true"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="m-auto max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-card border border-border bg-surface p-5 shadow-2xl backdrop:bg-black/60"
    >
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
          <select value={source} onChange={(event) => setSource(event.target.value as ChapterSource)} className="ui-input">
            {sources.map((item) => (
              <option key={item.value} value={item.value}>{item.label}</option>
            ))}
          </select>
        </label>

        {source === 'fen' && (
          <FenSourceFields positionInput={positionInput} onPositionChange={setPositionInput} />
        )}

        {source === 'pgn' && (
          <PgnSourceFields pgnInput={pgnInput} onPgnChange={setPgnInput} />
        )}

        {source === 'edit' && (
          <EditBoardSourceFields
            editorBoard={editorBoard}
            setEditorBoard={setEditorBoard}
            editorTurn={editorTurn}
            setEditorTurn={setEditorTurn}
            editorTool={editorTool}
            setEditorTool={setEditorTool}
            editorStatus={editorStatus}
          />
        )}

        {source === 'game' && (
          <GameSourceFields selectedGameId={selectedGameId} onSelectGame={setSelectedGameId} />
        )}

        {error && <p className="text-sm text-danger" role="alert">{error}</p>}

        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="ui-btn-secondary px-4 py-2 text-sm">{t('common.cancel')}</button>
          <button type="submit" disabled={busy || createChapter.isPending || importPgn.isPending} className="button-accent-contrast px-4 py-2 text-sm font-semibold">
            {busy ? t('studies.creating') : t('studies.editor_create_chapter')}
          </button>
        </div>
      </form>
    </dialog>
  );
}
