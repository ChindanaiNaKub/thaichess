import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createInitialGameState, getAllLegalMoves, makeMove } from '@shared/engine';
import { getInitialStudyPosition, studyMoveSan, type StudyChapter, type StudyMoveNode } from '@shared/study';
import StudyViewerPage from '../components/StudyViewerPage';
import { I18nProvider } from '../lib/i18n';
import { preloadDetectedTranslations } from '../lib/i18nRuntime';

const { fetchMock, authState, roomMock } = vi.hoisted(() => ({
  fetchMock: vi.fn(),
  authState: { user: null as unknown, loading: false },
  roomMock: {
    online: [] as Array<{ userId: string; username: string; role: string; isGuest: boolean }>,
    chat: [] as Array<{ id: string; userId: string; username: string; text: string; at: number }>,
    connected: true,
    revision: null as number | null,
    sendChat: vi.fn(async () => ({ ok: true as const })),
  },
}));

vi.mock('../lib/auth', () => ({ useAuth: () => authState }));
vi.mock('../hooks/useStudyRoom', () => ({ useStudyRoom: () => roomMock }));
vi.mock('../components/Header', () => ({ default: () => <div data-testid="header" /> }));
vi.mock('../components/Board', () => ({
  default: (props: {
    board: unknown;
    playerColor: string;
    lastMove: { from: { row: number; col: number }; to: { row: number; col: number } } | null;
    arrows?: unknown[];
    squareHighlights?: unknown[];
  }) => (
    <div
      data-testid="board"
      data-orientation={props.playerColor}
      data-lastmove={props.lastMove ? `${props.lastMove.from.row},${props.lastMove.from.col}->${props.lastMove.to.row},${props.lastMove.to.col}` : 'none'}
      data-arrows={props.arrows?.length ?? 0}
      data-highlights={props.squareHighlights?.length ?? 0}
    />
  ),
}));

function LocationDisplay() {
  const location = useLocation();
  return <div data-testid="location">{location.pathname}</div>;
}

function createWrapper(initialPath: string) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  });
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <MemoryRouter initialEntries={[initialPath]}>
        <QueryClientProvider client={queryClient}>
          <I18nProvider>
            {children}
            <LocationDisplay />
          </I18nProvider>
        </QueryClientProvider>
      </MemoryRouter>
    );
  };
}

function buildChapters(): StudyChapter[] {
  const start = createInitialGameState(0, 0);
  const legal = getAllLegalMoves(start.board, start.turn);
  const moveA = legal[0];
  const afterA = makeMove(start, moveA.from, moveA.to)!;
  const replies = getAllLegalMoves(afterA.board, afterA.turn);
  const reply = replies[0];
  const alternateReply = replies[1];
  const sanA = studyMoveSan(start as never, moveA.from, moveA.to)!;
  const sanReply = studyMoveSan(afterA as never, reply.from, reply.to)!;
  const sanAlt = studyMoveSan(afterA as never, alternateReply.from, alternateReply.to)!;
  const replyNode: StudyMoveNode = {
    id: 'reply',
    from: reply.from,
    to: reply.to,
    san: sanReply,
    comment: 'Mainline comment',
    arrows: [{ from: reply.from, to: reply.to, color: 'green' }],
    circles: [{ square: reply.to, color: 'blue' }],
    children: [],
  };
  const altNode: StudyMoveNode = {
    id: 'alt',
    from: alternateReply.from,
    to: alternateReply.to,
    san: sanAlt,
    comment: 'Variation comment',
    children: [],
  };
  const rootNode: StudyMoveNode = {
    id: 'root',
    from: moveA.from,
    to: moveA.to,
    san: sanA,
    comment: 'First move comment',
    children: [replyNode, altNode],
  };

  return [
    {
      id: 'chapter-1',
      studyId: 'study-1',
      title: 'Chapter One',
      source: 'init',
      position: getInitialStudyPosition().position,
      counting: null,
      orientation: 'white',
      tags: { Event: 'Test Event' },
      tree: [rootNode],
      hideMoves: false,
      orderIndex: 0,
    },
    {
      id: 'chapter-2',
      studyId: 'study-1',
      title: 'Chapter Two',
      source: 'init',
      position: getInitialStudyPosition().position,
      counting: null,
      orientation: 'white',
      tags: {},
      tree: [],
      hideMoves: true,
      orderIndex: 1,
    },
  ];
}

function detailsPayload(overrides: Record<string, unknown> = {}) {
  return {
    id: 'study-1',
    name: 'Opening Ideas',
    ownerId: 'owner-1',
    ownerUsername: 'owner',
    visibility: 'public',
    likesCount: 2,
    viewsCount: 5,
    chapterCount: 2,
    previewChapters: ['Chapter One', 'Chapter Two'],
    memberPreview: ['owner'],
    updatedAt: 1,
    createdAt: 1,
    description: 'Study description',
    topics: [],
    revision: 3,
    chapters: buildChapters(),
    members: [{ userId: 'owner-1', username: 'owner', role: 'owner', joinedAt: 1 }],
    callerRole: 'reader',
    liked: false,
    ...overrides,
  };
}

function jsonResponse(body: unknown, status = 200) {
  return { ok: status >= 200 && status < 300, status, json: async () => body };
}

function renderViewer(initialPath: string) {
  return render(
    <Routes>
      <Route path="/study/:studyId/edit" element={<StudyViewerPage />} />
      <Route path="/study/:studyId/:chapterId" element={<StudyViewerPage />} />
      <Route path="/study/:studyId" element={<StudyViewerPage />} />
    </Routes>,
    { wrapper: createWrapper(initialPath) },
  );
}

describe('StudyViewerPage', () => {
  beforeEach(async () => {
    await preloadDetectedTranslations();
    window.localStorage.clear();
    window.localStorage.setItem('thaichess-lang', 'en');
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
    authState.user = null;
    roomMock.online = [];
    roomMock.chat = [];
  });

  it('renders chapters, members, moves, and navigates the move tree', async () => {
    fetchMock.mockResolvedValue(jsonResponse(detailsPayload()));
    renderViewer('/study/study-1');

    expect(await screen.findByText('Opening Ideas')).toBeInTheDocument();
    expect(screen.getByText('Study description')).toBeInTheDocument();
    expect((await screen.findAllByText('Chapter One')).length).toBeGreaterThan(0);
    await waitFor(() => {
      expect(screen.getByTestId('location').textContent).toBe('/study/study-1/chapter-1');
    });

    const moveList = screen.getByTestId('study-move-list');
    const buttons = Array.from(moveList.querySelectorAll('button'));
    expect(buttons.length).toBe(3);

    fireEvent.click(buttons[1]);
    await waitFor(() => {
      expect(screen.getByTestId('study-node-comment').textContent).toBe('Mainline comment');
    });
    expect(screen.getByTestId('board').getAttribute('data-arrows')).toBe('1');
    expect(screen.getByTestId('board').getAttribute('data-highlights')).toBe('1');

    fireEvent.click(buttons[2]);
    await waitFor(() => {
      expect(screen.getByTestId('study-node-comment').textContent).toBe('Variation comment');
    });
  });

  it('switches chapters and updates the URL', async () => {
    fetchMock.mockResolvedValue(jsonResponse(detailsPayload()));
    renderViewer('/study/study-1');

    await screen.findByText('Chapter Two');
    fireEvent.click(screen.getByRole('button', { name: 'Next chapter →' }));

    await waitFor(() => {
      expect(screen.getByTestId('location').textContent).toBe('/study/study-1/chapter-2');
    });
    expect(await screen.findByRole('link', { name: 'Practice' })).toBeInTheDocument();
  });

  it('shows the private/not-found state for a 404 response', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ error: 'Study not found or private.' }, 404));
    renderViewer('/study/study-1');

    expect(await screen.findByText('Study not found or private')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to studies' })).toBeInTheDocument();
  });

  it('likes and unlikes a study', async () => {
    authState.user = { id: 'user-1', username: 'reader' };
    let liked = false;
    fetchMock.mockImplementation(async (url: string, init?: RequestInit) => {
      if (url === '/api/studies/study-1/like') {
        liked = init?.method === 'POST';
        return jsonResponse({ liked, likesCount: liked ? 3 : 2 });
      }
      return jsonResponse(detailsPayload({ liked }));
    });
    renderViewer('/study/study-1');

    const likeButton = await screen.findByRole('button', { name: /♥ 2/ });
    fireEvent.click(likeButton);

    await waitFor(() => {
      expect(fetchMock.mock.calls.some(([url, init]) => url === '/api/studies/study-1/like' && init?.method === 'POST')).toBe(true);
    });
    expect(await screen.findByRole('button', { name: /♥ 3/ })).toBeInTheDocument();
  });
});
