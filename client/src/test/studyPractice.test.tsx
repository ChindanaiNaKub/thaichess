import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createInitialGameState, getAllLegalMoves, makeMove } from '@shared/engine';
import { getInitialStudyPosition, studyMoveSan, type StudyChapter } from '@shared/study';
import StudyPracticePage from '../components/StudyPracticePage';
import { I18nProvider } from '../lib/i18n';
import { preloadDetectedTranslations } from '../lib/i18nRuntime';

const { fetchMock } = vi.hoisted(() => ({ fetchMock: vi.fn() }));

vi.mock('../components/Header', () => ({ default: () => <div data-testid="header" /> }));
vi.mock('../components/Board', () => ({
  default: (props: {
    arrows?: unknown[];
    onSquareClick: (pos: { row: number; col: number }) => void;
  }) => (
    <div data-testid="board" data-arrows={props.arrows?.length ?? 0}>
      {Array.from({ length: 64 }).map((_, index) => {
        const row = Math.floor(index / 8);
        const col = index % 8;
        return (
          <button
            key={index}
            type="button"
            data-testid={`square-${row}-${col}`}
            onClick={() => props.onSquareClick({ row, col })}
          />
        );
      })}
    </div>
  ),
}));

function createWrapper(initialPath: string) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  });
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <MemoryRouter initialEntries={[initialPath]}>
        <QueryClientProvider client={queryClient}>
          <I18nProvider>{children}</I18nProvider>
        </QueryClientProvider>
      </MemoryRouter>
    );
  };
}

const start = createInitialGameState(0, 0);
const legalStart = getAllLegalMoves(start.board, start.turn);
const move1 = legalStart[0];
const wrongMove = legalStart[1];
const stateAfter1 = makeMove(start, move1.from, move1.to)!;
const move2 = getAllLegalMoves(stateAfter1.board, stateAfter1.turn)[0];

function practiceChapter(hideMoves = true): StudyChapter {
  return {
    id: 'chapter-1',
    studyId: 'study-1',
    title: 'Practice Chapter',
    source: 'init',
    position: getInitialStudyPosition().position,
    counting: null,
    orientation: 'white',
    tags: {},
    tree: [
      {
        id: 'node-1',
        from: move1.from,
        to: move1.to,
        san: studyMoveSan(start as never, move1.from, move1.to)!,
        comment: 'First move comment',
        children: [
          {
            id: 'node-2',
            from: move2.from,
            to: move2.to,
            san: studyMoveSan(stateAfter1 as never, move2.from, move2.to)!,
            comment: 'Second move comment',
            children: [],
          },
        ],
      },
    ],
    hideMoves,
    orderIndex: 0,
  };
}

function details(hideMoves = true) {
  const chapter = practiceChapter(hideMoves);
  return {
    id: 'study-1',
    name: 'Practice Study',
    ownerId: 'owner-1',
    ownerUsername: 'owner',
    visibility: 'public',
    likesCount: 0,
    viewsCount: 0,
    chapterCount: 1,
    previewChapters: [chapter.title],
    memberPreview: ['owner'],
    updatedAt: 1,
    createdAt: 1,
    description: '',
    topics: [],
    revision: 1,
    chapters: [chapter],
    members: [],
    callerRole: null,
    liked: false,
  };
}

function renderPractice() {
  return render(
    <Routes>
      <Route path="/study/:studyId/:chapterId/practice" element={<StudyPracticePage />} />
    </Routes>,
    { wrapper: createWrapper('/study/study-1/chapter-1/practice') },
  );
}

function clickSquare(row: number, col: number) {
  fireEvent.click(screen.getByTestId(`square-${row}-${col}`));
}

describe('StudyPracticePage', () => {
  beforeEach(async () => {
    await preloadDetectedTranslations();
    window.localStorage.clear();
    window.localStorage.setItem('thaichess-lang', 'en');
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
    fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => details() });
  });

  it('retries wrong moves and advances on correct mainline moves', async () => {
    renderPractice();
    await screen.findByText('Practice Chapter');

    // Wrong move attempt
    clickSquare(wrongMove.from.row, wrongMove.from.col);
    clickSquare(wrongMove.to.row, wrongMove.to.col);
    expect(await screen.findByText('Not the study move. Try again.')).toBeInTheDocument();
    expect(screen.getByText(/Attempts: 1/)).toBeInTheDocument();

    // Correct first move
    clickSquare(move1.from.row, move1.from.col);
    clickSquare(move1.to.row, move1.to.col);
    expect(await screen.findByText('Correct!')).toBeInTheDocument();
    expect(screen.queryByTestId('study-practice-complete')).toBeNull();

    // Correct second move completes the chapter
    clickSquare(move2.from.row, move2.from.col);
    clickSquare(move2.to.row, move2.to.col);
    expect(await screen.findByTestId('study-practice-complete')).toBeInTheDocument();
    expect(screen.getByText(/Correct moves: 2/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Play again' })).toBeInTheDocument();
  });

  it('reveals the expected move as a hint and tracks hint usage', async () => {
    renderPractice();
    await screen.findByText('Practice Chapter');

    fireEvent.click(screen.getByRole('button', { name: 'Show hint' }));
    expect(await screen.findByTestId('study-practice-hint')).toBeInTheDocument();
    expect(screen.getByTestId('board').getAttribute('data-arrows')).toBe('1');

    clickSquare(move1.from.row, move1.from.col);
    clickSquare(move1.to.row, move1.to.col);
    clickSquare(move2.from.row, move2.from.col);
    clickSquare(move2.to.row, move2.to.col);

    await waitFor(() => {
      expect(screen.getByText(/Hints: 1/)).toBeInTheDocument();
    });
  });

  it('does not offer practice for chapters without hidden moves', async () => {
    fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => details(false) });
    renderPractice();
    expect(await screen.findByText('Practice is not available for this chapter')).toBeInTheDocument();
  });
});
