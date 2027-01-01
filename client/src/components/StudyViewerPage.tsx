import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { findKing } from '@shared/engine';
import type { GameState, Move, PieceColor } from '@shared/types';
import type { StudyChapter, StudyMember } from '@shared/study';
import { canEditStudy } from '@shared/study';
import { buildQuickAnalysisRoute } from '../lib/analysis';
import { useAuth } from '../lib/auth';
import { useTranslation } from '../lib/i18n';
import { formatCoordinateMove } from '../lib/boardNotation';
import {
  routes,
  studyChapterRoute,
  studyEditRoute,
  studyPracticeRoute,
} from '../lib/routes';
import {
  buildStudyPgnDownloadUrl,
  StudyApiError,
  studyDetailsQueryOptions,
  useLikeStudyMutation,
} from '../queries/studies';
import {
  flattenStudyTree,
  getAdjacentMovePath,
  getChapterStartingTurn,
  getMainlinePath,
  getMoveNumberAtPly,
  getStateAtPath,
  pathsEqual,
  toBoardArrows,
  toBoardHighlights,
} from '../lib/studyTree';
import { useStudyRoom } from '../hooks/useStudyRoom';
import StudyPageFrame from './StudyPageFrame';
import Board from './Board';

function getLastChapterKey(studyId: string): string {
  return `study:last-chapter:${studyId}`;
}

function readLastChapter(studyId: string): string | null {
  try {
    return window.localStorage.getItem(getLastChapterKey(studyId));
  } catch {
    return null;
  }
}

function writeLastChapter(studyId: string, chapterId: string): void {
  try {
    window.localStorage.setItem(getLastChapterKey(studyId), chapterId);
  } catch {
    // Ignore storage failures.
  }
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

function MoveList({
  chapter,
  selectedPath,
  onSelectPath,
}: {
  chapter: StudyChapter;
  selectedPath: number[];
  onSelectPath: (path: number[]) => void;
}) {
  const { t, lang } = useTranslation();
  const startingTurn = getChapterStartingTurn(chapter.position);
  const flat = useMemo(() => flattenStudyTree(chapter.tree, startingTurn), [chapter.tree, startingTurn]);

  if (flat.length === 0) {
    return <p className="text-xs text-text-dim">{t('studies.no_chapters')}</p>;
  }

  return (
    <ol className="flex flex-col gap-0.5 text-sm" data-testid="study-move-list">
      {flat.map((entry) => {
        const isCurrent = pathsEqual(entry.path, selectedPath);
        const moveNumber = getMoveNumberAtPly(entry.ply, startingTurn);
        const notation = formatCoordinateMove(entry.node, lang);
        const label = entry.isWhiteMove
          ? `${moveNumber}. ${notation}`
          : `${moveNumber}... ${notation}`;
        return (
          <li key={entry.node.id} style={{ marginLeft: `${entry.depth * 14}px` }}>
            <button
              type="button"
              onClick={() => onSelectPath(entry.path)}
              aria-current={isCurrent ? 'true' : undefined}
              className={`rounded px-1.5 py-0.5 text-left ${
                isCurrent
                  ? 'bg-primary/20 font-semibold text-primary-light'
                  : 'text-text-bright hover:bg-surface-hover'
              }`}
            >
              {label}
              {entry.node.nags?.length ? <span className="ml-1 text-xs text-text-dim">{entry.node.nags.join('')}</span> : null}
            </button>
          </li>
        );
      })}
    </ol>
  );
}

function localizeStudyTagKey(key: string, t: (key: string) => string): string {
  const known: Record<string, string> = {
    Annotator: 'studies.tag_annotator',
    Event: 'studies.tag_event',
    Date: 'studies.tag_date',
    Result: 'studies.tag_result',
    Opening: 'studies.tag_opening',
    White: 'studies.tag_white',
    Black: 'studies.tag_black',
    Site: 'studies.tag_site',
    Variant: 'studies.tag_variant',
  };
  const keyPath = known[key];
  return keyPath ? t(keyPath) : key;
}

function localizeStudyTagValue(key: string, value: string, t: (key: string, params?: Record<string, string | number>) => string): string {
  if (key === 'Result' || key === 'ResultReason') {
    if (value === 'white') return '1-0';
    if (value === 'black') return '0-1';
    if (value === 'draw') return '1/2-1/2';
  }
  if (value === 'white' || value === 'black') {
    return t(value === 'white' ? 'common.white' : 'common.black');
  }
  return value;
}

function MemberList({ members }: { members: StudyMember[] }) {
  const { t } = useTranslation();
  if (members.length === 0) {
    return <p className="text-xs text-text-dim">{t('studies.members_empty')}</p>;
  }
  return (
    <ul className="flex flex-col gap-2 text-sm">
      {members.map((member) => (
        <li key={member.userId} className="flex items-center justify-between gap-2">
          <span className="truncate text-text-bright">{member.username}</span>
          <span className="rounded-full border border-border px-2 py-0.5 text-[0.625rem] uppercase tracking-wide text-text-dim">
            {t(`studies.role_${member.role}`)}
          </span>
        </li>
      ))}
    </ul>
  );
}

function ChatPanel({
  isMember,
  chat,
  connected,
  onSend,
}: {
  isMember: boolean;
  chat: Array<{ id: string; userId: string; username: string; text: string; at: number }>;
  connected: boolean;
  onSend: (text: string) => Promise<{ ok: boolean; error?: string }>;
}) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setSending(true);
    setError('');
    let result: { ok: boolean; error?: string };
    try {
      result = await onSend(text);
    } catch {
      result = { ok: false };
    } finally {
      setSending(false);
    }
    if (result.ok) {
      setDraft('');
    } else if (result.error === 'rate_limited') {
      setError(t('studies.chat_rate_limited'));
    } else {
      setError(t('studies.save_error'));
    }
  };

  return (
    <section className="mt-4 border-t border-border pt-3" aria-label={t('studies.chat_title')}>
      <h3 className="text-sm font-semibold text-text-bright">{t('studies.chat_title')}</h3>
      {!isMember ? (
        <p className="mt-2 text-xs text-text-dim">{t('studies.chat_members_only')}</p>
      ) : (
        <>
          <div className="mt-2 flex max-h-40 flex-col gap-1 overflow-y-auto text-xs" data-testid="study-chat-messages">
            {chat.length === 0 ? (
              <p className="text-text-dim">{t('studies.chat_empty')}</p>
            ) : (
              chat.map((message) => (
                <p key={message.id} className="text-text-bright">
                  <span className="font-semibold text-primary-light">{message.username}:</span> {message.text}
                </p>
              ))
            )}
          </div>
          <form onSubmit={(event) => void handleSubmit(event)} className="mt-2 flex gap-2">
            <label className="flex-1">
              <span className="sr-only">{t('studies.chat_placeholder')}</span>
              <input
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                maxLength={500}
                placeholder={connected ? t('studies.chat_placeholder') : t('studies.chat_disconnected')}
                className="ui-input w-full text-xs"
              />
            </label>
            <button
              type="submit"
              disabled={sending || draft.trim().length === 0}
              className="ui-btn-secondary px-3 py-1 text-xs"
            >
              {t('studies.chat_send')}
            </button>
          </form>
          {error && <p className="mt-1 text-xs text-danger" role="alert">{error}</p>}
        </>
      )}
    </section>
  );
}

function ViewerSidebar({
  details,
  activeChapterId,
  online,
  onSelectChapter,
}: {
  details: { chapters: StudyChapter[]; members: StudyMember[] };
  activeChapterId: string;
  online: Array<{ userId: string; username: string; isGuest: boolean }>;
  onSelectChapter: (chapter: StudyChapter) => void;
}) {
  const { t } = useTranslation();
  const [sidebarTab, setSidebarTab] = useState<'chapters' | 'members'>('chapters');
  const [chapterSearch, setChapterSearch] = useState('');
  const filteredChapters = details.chapters.filter((chapter) =>
    chapter.title.toLowerCase().includes(chapterSearch.trim().toLowerCase()));

  return (
    <aside className="ui-card flex flex-col gap-3 p-3" aria-label={t('studies.tab_chapters')}>
      <div className="flex gap-1" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={sidebarTab === 'chapters'}
          onClick={() => setSidebarTab('chapters')}
          className={`ui-btn-secondary flex-1 px-2 py-1.5 text-xs ${sidebarTab === 'chapters' ? 'border-primary/50 text-primary-light' : ''}`}
        >
          {t('studies.tab_chapters')}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={sidebarTab === 'members'}
          onClick={() => setSidebarTab('members')}
          className={`ui-btn-secondary flex-1 px-2 py-1.5 text-xs ${sidebarTab === 'members' ? 'border-primary/50 text-primary-light' : ''}`}
        >
          {t('studies.tab_members')} ({details.members.length})
        </button>
      </div>

      {sidebarTab === 'chapters' ? (
        <>
          <input
            type="search"
            value={chapterSearch}
            onChange={(event) => setChapterSearch(event.target.value)}
            placeholder={t('studies.chapter_search_placeholder')}
            className="ui-input w-full text-xs"
            aria-label={t('studies.chapter_search_placeholder')}
          />
          <ol className="flex flex-col gap-1 text-sm">
            {filteredChapters.map((chapter) => {
              const isActive = chapter.id === activeChapterId;
              const hasMoves = chapter.tree.length > 0;
              return (
                <li key={chapter.id}>
                  <button
                    type="button"
                    onClick={() => onSelectChapter(chapter)}
                    aria-current={isActive ? 'true' : undefined}
                    className={`flex w-full items-center justify-between gap-2 rounded px-2 py-1.5 text-left ${
                      isActive ? 'bg-primary/20 font-semibold text-primary-light' : 'text-text-bright hover:bg-surface-hover'
                    }`}
                  >
                    <span className="truncate">{chapter.title}</span>
                    {hasMoves && <span className="text-[0.625rem] text-text-dim" aria-hidden="true">●</span>}
                  </button>
                </li>
              );
            })}
          </ol>
          {online.length > 0 && (
            <div className="mt-2 border-t border-border pt-2">
              <p className="text-[0.625rem] uppercase tracking-wide text-text-dim">{t('studies.online')}</p>
              <div className="mt-1 flex flex-wrap gap-1">
                {online.map((member) => (
                  <span
                    key={`${member.userId}-${member.isGuest ? 'guest' : 'user'}`}
                    className="rounded-full border border-border px-2 py-0.5 text-[0.625rem] text-text-bright"
                  >
                    {member.username || t('common.guest')}
                  </span>
                ))}
              </div>
            </div>
          )}
        </>
      ) : (
        <MemberList members={details.members} />
      )}
    </aside>
  );
}

function ViewerBoardControls({
  studyId,
  chapter,
  selectedPath,
  startingTurn,
  canPractice,
  onSelectPath,
  onFlip,
  onAnalysis,
}: {
  studyId: string;
  chapter: StudyChapter;
  selectedPath: number[];
  startingTurn: PieceColor;
  canPractice: boolean;
  onSelectPath: (path: number[]) => void;
  onFlip: () => void;
  onAnalysis: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-wrap items-center justify-center gap-1.5" role="group" aria-label={t('studies.moves')}>
      <button
        type="button"
        onClick={() => onSelectPath([])}
        aria-label={t('studies.first_move')}
        className="ui-btn-secondary px-2.5 py-1.5 text-sm"
      >
        ⏮
      </button>
      <button
        type="button"
        onClick={() => {
          const path = getAdjacentMovePath(chapter.tree, selectedPath, -1, startingTurn);
          if (path) onSelectPath(path);
        }}
        aria-label={t('studies.prev_move')}
        className="ui-btn-secondary px-2.5 py-1.5 text-sm"
      >
        ◀
      </button>
      <button
        type="button"
        onClick={() => {
          const path = getAdjacentMovePath(chapter.tree, selectedPath, 1, startingTurn);
          if (path) onSelectPath(path);
        }}
        aria-label={t('studies.next_move')}
        className="ui-btn-secondary px-2.5 py-1.5 text-sm"
      >
        ▶
      </button>
      <button
        type="button"
        onClick={() => onSelectPath(getMainlinePath(chapter.tree))}
        aria-label={t('studies.last_move')}
        className="ui-btn-secondary px-2.5 py-1.5 text-sm"
      >
        ⏭
      </button>
      <span className="mx-1 h-5 w-px bg-border" aria-hidden="true" />
      <button
        type="button"
        onClick={() => onSelectPath([])}
        className="ui-btn-secondary px-2.5 py-1.5 text-xs"
      >
        {t('studies.play_again')}
      </button>
      <button
        type="button"
        onClick={onFlip}
        className="ui-btn-secondary px-2.5 py-1.5 text-xs"
      >
        {t('studies.flip_board')}
      </button>
      <button
        type="button"
        onClick={onAnalysis}
        className="ui-btn-secondary px-2.5 py-1.5 text-xs"
      >
        {t('studies.analysis_board')}
      </button>
      {canPractice && (
        <Link
          to={studyPracticeRoute(studyId, chapter.id)}
          className="button-accent-contrast px-2.5 py-1.5 text-xs font-semibold"
        >
          {t('studies.practice')}
        </Link>
      )}
    </div>
  );
}

function ViewerBoardSection({
  studyId,
  details,
  activeChapter,
  chapterIndex,
  selectedPath,
  startingTurn,
  boardState,
  lastMove,
  arrows,
  highlights,
  orientation,
  copied,
  canEdit,
  liked,
  likesCount,
  likePending,
  onSelectPath,
  onFlip,
  onAnalysis,
  onLike,
  onCopy,
  onGoToChapter,
}: {
  studyId: string;
  details: { name: string; chapters: StudyChapter[]; liked: boolean; likesCount: number };
  activeChapter: StudyChapter;
  chapterIndex: number;
  selectedPath: number[];
  startingTurn: PieceColor;
  boardState: GameState;
  lastMove: Move | null;
  arrows: ReturnType<typeof toBoardArrows>;
  highlights: ReturnType<typeof toBoardHighlights>;
  orientation: PieceColor;
  copied: boolean;
  canEdit: boolean;
  liked: boolean;
  likesCount: number;
  likePending: boolean;
  onSelectPath: (path: number[]) => void;
  onFlip: () => void;
  onAnalysis: () => void;
  onLike: () => void;
  onCopy: () => void;
  onGoToChapter: (chapter: StudyChapter) => void;
}) {
  const { t } = useTranslation();
  const checkSquare = boardState.isCheck ? findKing(boardState.board, boardState.turn) : null;
  return (
    <section className="flex flex-col gap-3" aria-label={details.name}>
      <div className="mx-auto w-full max-w-[560px]">
        <Board
          board={boardState.board}
          playerColor={orientation}
          isMyTurn={false}
          legalMoves={[]}
          selectedSquare={null}
          lastMove={lastMove}
          isCheck={boardState.isCheck}
          checkSquare={checkSquare}
          onSquareClick={() => undefined}
          onPieceDrop={() => undefined}
          disabled
          arrows={arrows}
          squareHighlights={highlights}
        />
      </div>

      <ViewerBoardControls
        studyId={studyId}
        chapter={activeChapter}
        selectedPath={selectedPath}
        startingTurn={startingTurn}
        canPractice={activeChapter.hideMoves}
        onSelectPath={onSelectPath}
        onFlip={onFlip}
        onAnalysis={onAnalysis}
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1.5">
          {chapterIndex > 0 && (
            <button
              type="button"
              onClick={() => onGoToChapter(details.chapters[chapterIndex - 1])}
              className="ui-btn-secondary px-2.5 py-1.5 text-xs"
            >
              ← {t('studies.prev_chapter')}
            </button>
          )}
          {chapterIndex >= 0 && chapterIndex < details.chapters.length - 1 && (
            <button
              type="button"
              onClick={() => onGoToChapter(details.chapters[chapterIndex + 1])}
              className="ui-btn-secondary px-2.5 py-1.5 text-xs"
            >
              {t('studies.next_chapter')} →
            </button>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onLike}
            disabled={likePending}
            aria-pressed={liked}
            className={`ui-btn-secondary px-2.5 py-1.5 text-xs ${liked ? 'border-primary/50 text-primary-light' : ''}`}
          >
            ♥ {likesCount}
          </button>
          <button type="button" onClick={onCopy} className="ui-btn-secondary px-2.5 py-1.5 text-xs">
            {copied ? t('studies.copied') : t('studies.copy_link')}
          </button>
          <a
            href={buildStudyPgnDownloadUrl(studyId, activeChapter.id)}
            download
            className="ui-btn-secondary px-2.5 py-1.5 text-xs"
          >
            {t('studies.download_pgn')}
          </a>
          {canEdit && (
            <Link to={studyEditRoute(studyId)} className="button-accent-contrast px-2.5 py-1.5 text-xs font-semibold">
              {t('studies.edit')}
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}

function ViewerDetailsAside({
  details,
  activeChapter,
  selectedPath,
  nodeComment,
  isMember,
  chat,
  connected,
  onSelectPath,
  onSendChat,
}: {
  details: {
    ownerId: string;
    ownerUsername: string;
    viewsCount: number;
    name: string;
    description?: string;
  };
  activeChapter: StudyChapter;
  selectedPath: number[];
  nodeComment: string | undefined;
  isMember: boolean;
  chat: Array<{ id: string; userId: string; username: string; text: string; at: number }>;
  connected: boolean;
  onSelectPath: (path: number[]) => void;
  onSendChat: (text: string) => Promise<{ ok: boolean; error?: string }>;
}) {
  const { t } = useTranslation();
  const tags = Object.entries(activeChapter.tags);
  return (
    <aside className="ui-card flex flex-col gap-3 p-4" aria-label={t('studies.description')}>
      <div>
        <h1 className="text-lg font-semibold text-text-bright">{details.name}</h1>
        <p className="mt-0.5 text-xs text-text-dim">
          <Link to={`${routes.studies}?author=${encodeURIComponent(details.ownerId)}`} className="hover:text-primary-light">
            {details.ownerUsername}
          </Link>
          {' · '}
          {t('studies.views', { count: details.viewsCount })}
        </p>
      </div>

      {details.description && (
        <p className="whitespace-pre-line text-sm text-text-bright">{details.description}</p>
      )}

      <div>
        <h2 className="text-xs font-semibold uppercase tracking-wide text-text-dim">{t('studies.tags')}</h2>
        <dl className="mt-1 grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
          {tags.map(([key, value]) => (
            <div key={key}>
              <dt className="text-text-dim">{localizeStudyTagKey(key, t)}</dt>
              <dd className="truncate text-text-bright">{localizeStudyTagValue(key, value, t)}</dd>
            </div>
          ))}
          <div>
            <dt className="text-text-dim">{t('studies.editor_orientation')}</dt>
            <dd className="text-text-bright">{localizeStudyTagValue('Orientation', activeChapter.orientation, t)}</dd>
          </div>
        </dl>
      </div>

      <div>
        <h2 className="mb-1 text-xs font-semibold uppercase tracking-wide text-text-dim">{t('studies.moves')}</h2>
        <MoveList chapter={activeChapter} selectedPath={selectedPath} onSelectPath={onSelectPath} />
      </div>

      <div>
        <h2 className="text-xs font-semibold uppercase tracking-wide text-text-dim">{t('studies.comment')}</h2>
        <p className="mt-1 whitespace-pre-line text-sm text-text-bright" data-testid="study-node-comment">
          {nodeComment?.trim() || activeChapter.title}
        </p>
      </div>

      <ChatPanel
        isMember={isMember}
        chat={chat}
        connected={connected}
        onSend={onSendChat}
      />
    </aside>
  );
}

function ViewerMessage({ children }: { children: ReactNode }) {
  return <StudyPageFrame mainClassName="ui-page py-10">{children}</StudyPageFrame>;
}

function findActiveChapter(
  details: { chapters: StudyChapter[] } | undefined,
  chapterIdParam: string | undefined,
  studyId: string,
): StudyChapter | null {
  if (!details) return null;
  if (chapterIdParam) {
    const matched = details.chapters.find((chapter) => chapter.id === chapterIdParam);
    if (matched) return matched;
  }
  const lastOpened = readLastChapter(studyId);
  const lastMatched = lastOpened
    ? details.chapters.find((chapter) => chapter.id === lastOpened) ?? null
    : null;
  return lastMatched ?? details.chapters[0] ?? null;
}

function isNotFoundError(error: unknown): boolean {
  return error instanceof StudyApiError && (error.status === 404 || error.status === 403);
}

function ViewerErrorState({
  error,
  onRetry,
}: {
  error: unknown;
  onRetry: () => void;
}) {
  const { t } = useTranslation();
  const notFound = isNotFoundError(error);
  return (
    <div className="ui-card max-w-lg" role="alert">
      <h1 className="text-lg font-semibold text-text-bright">
        {notFound ? t('studies.not_found_title') : t('studies.loading_error')}
      </h1>
      <p className="mt-1 text-sm text-text-dim">
        {notFound ? t('studies.not_found_desc') : error instanceof Error ? error.message : ''}
      </p>
      <div className="mt-4 flex gap-2">
        {!notFound && (
          <button type="button" onClick={onRetry} className="ui-btn-secondary px-3 py-1.5 text-sm">
            {t('studies.retry')}
          </button>
        )}
        <Link to={routes.studies} className="ui-btn-secondary px-3 py-1.5 text-sm">
          {t('studies.back_to_studies')}
        </Link>
      </div>
    </div>
  );
}

function handleViewerKeyDown(
  event: KeyboardEvent,
  context: {
    tree: StudyChapter['tree'];
    selectedPath: number[];
    startingTurn: PieceColor;
    chapterIndex: number;
    chapters: StudyChapter[];
    setSelectedPath: (path: number[]) => void;
    goToChapter: (chapter: StudyChapter) => void;
  },
) {
  if (isEditableTarget(event.target)) return;
  const { tree, selectedPath, startingTurn, chapterIndex, chapters, setSelectedPath, goToChapter } = context;
  switch (event.key) {
    case 'ArrowLeft': {
      event.preventDefault();
      const path = getAdjacentMovePath(tree, selectedPath, -1, startingTurn);
      if (path) setSelectedPath(path);
      break;
    }
    case 'ArrowRight': {
      event.preventDefault();
      const path = getAdjacentMovePath(tree, selectedPath, 1, startingTurn);
      if (path) setSelectedPath(path);
      break;
    }
    case 'Home':
      event.preventDefault();
      setSelectedPath([]);
      break;
    case 'End':
      event.preventDefault();
      setSelectedPath(getMainlinePath(tree));
      break;
    case 'ArrowUp':
      event.preventDefault();
      if (chapterIndex > 0) goToChapter(chapters[chapterIndex - 1]);
      break;
    case 'ArrowDown':
      event.preventDefault();
      if (chapterIndex < chapters.length - 1) goToChapter(chapters[chapterIndex + 1]);
      break;
    default:
      break;
  }
}

export default function StudyViewerPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const params = useParams<{ studyId: string; chapterId?: string }>();
  const studyId = params.studyId ?? '';
  const chapterIdParam = params.chapterId;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const query = useQuery(studyDetailsQueryOptions(studyId));
  const details = query.data;

  const [selectedPath, setSelectedPath] = useState<number[]>([]);
  const [orientation, setOrientation] = useState<PieceColor>('white');
  const [copied, setCopied] = useState(false);

  const activeChapter = useMemo<StudyChapter | null>(
    () => findActiveChapter(details, chapterIdParam, studyId),
    [details, chapterIdParam, studyId],
  );

  useEffect(() => {
    if (!details || !activeChapter) return;
    if (chapterIdParam !== activeChapter.id) {
      void navigate(studyChapterRoute(studyId, activeChapter.id), { replace: true });
    } else {
      writeLastChapter(studyId, activeChapter.id);
    }
  }, [details, activeChapter, chapterIdParam, navigate, studyId]);

  const activeChapterId = activeChapter?.id;
  const activeChapterOrientation = activeChapter?.orientation;

  useEffect(() => {
    if (!activeChapterId) return;
    setSelectedPath([]);
    setOrientation(activeChapterOrientation ?? 'white');
  }, [activeChapterId, activeChapterOrientation]);

  const { online, chat, connected, sendChat } = useStudyRoom({
    studyId,
    enabled: Boolean(details),
    onRemoteUpdate: () => {
      void queryClient.invalidateQueries({ queryKey: ['study', studyId] });
    },
  });
  const likeMutation = useLikeStudyMutation(studyId);

  const startingTurn = activeChapter ? getChapterStartingTurn(activeChapter.position) : 'white';
  const replay = activeChapter ? getStateAtPath(activeChapter, selectedPath) : null;
  const currentNode = replay?.node ?? null;
  const boardState = replay?.state ?? null;

  const goToChapter = useCallback((chapter: StudyChapter | undefined) => {
    if (!chapter) return;
    void navigate(studyChapterRoute(studyId, chapter.id));
  }, [navigate, studyId]);

  const chapterIndex = details && activeChapter
    ? details.chapters.findIndex((chapter) => chapter.id === activeChapter.id)
    : -1;


  useEffect(() => {
    if (!details || !activeChapter) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      handleViewerKeyDown(event, {
        tree: activeChapter.tree,
        selectedPath,
        startingTurn,
        chapterIndex,
        chapters: details.chapters,
        setSelectedPath,
        goToChapter,
      });
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [details, activeChapter, selectedPath, startingTurn, chapterIndex, goToChapter]);

  if (query.isPending) {
    return (
      <StudyPageFrame ariaLive="polite">
        <div className="ui-card h-40 animate-pulse bg-surface-alt" />
        <span className="sr-only">{t('studies.loading')}</span>
      </StudyPageFrame>
    );
  }

  if (query.isError || !details) {
    return (
      <ViewerMessage>
        <ViewerErrorState error={query.error} onRetry={() => void query.refetch()} />
      </ViewerMessage>
    );
  }

  if (!activeChapter || !boardState) {
    return (
      <ViewerMessage>
        <p className="text-sm text-text-dim">{t('studies.no_chapters')}</p>
      </ViewerMessage>
    );
  }

  const canEdit = canEditStudy(details.callerRole);
  const isMember = details.callerRole !== null && details.callerRole !== undefined;

  const handleLike = () => {
    if (!user) {
      void navigate(routes.login);
      return;
    }
    likeMutation.mutate(details.liked);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleAnalysisBoard = () => {
    const route = buildQuickAnalysisRoute({
      board: boardState.board,
      turn: boardState.turn,
      counting: boardState.counting,
    });
    void navigate(route);
  };

  return (
    <StudyPageFrame mainClassName="ui-page py-4 lg:py-6">
      <div className="grid gap-4 lg:grid-cols-[220px_minmax(0,1fr)_320px]">
        <ViewerSidebar
          details={details}
          activeChapterId={activeChapter.id}
          online={online}
          onSelectChapter={goToChapter}
        />

        <ViewerBoardSection
          studyId={studyId}
          details={details}
          activeChapter={activeChapter}
          chapterIndex={chapterIndex}
          selectedPath={selectedPath}
          startingTurn={startingTurn}
          boardState={boardState}
          lastMove={replay?.lastMove ?? null}
          arrows={toBoardArrows(currentNode?.arrows)}
          highlights={toBoardHighlights(currentNode?.circles)}
          orientation={orientation}
          copied={copied}
          canEdit={canEdit}
          liked={details.liked}
          likesCount={details.likesCount}
          likePending={likeMutation.isPending}
          onSelectPath={setSelectedPath}
          onFlip={() => setOrientation((current) => (current === 'white' ? 'black' : 'white'))}
          onAnalysis={handleAnalysisBoard}
          onLike={handleLike}
          onCopy={() => void handleCopy()}
          onGoToChapter={goToChapter}
        />

        <ViewerDetailsAside
          details={details}
          activeChapter={activeChapter}
          selectedPath={selectedPath}
          nodeComment={currentNode?.comment}
          isMember={isMember}
          chat={chat}
          connected={connected}
          onSelectPath={setSelectedPath}
          onSendChat={sendChat}
        />
      </div>
    </StudyPageFrame>
  );
}
