import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { PuzzleStreakPage } from '../components/PuzzlePage';
import { I18nProvider } from '../lib/i18n';

vi.mock('../lib/puzzleProgress', () => ({
  usePuzzleProgress: () => ({
    progressRecords: [],
    completedPuzzleIds: [],
    completedPuzzleSet: new Set<number>(),
    loading: false,
    recordPuzzleVisited: vi.fn(async () => {}),
    recordPuzzleFailed: vi.fn(async () => {}),
    markPuzzleCompleted: vi.fn(async () => {}),
  }),
  usePuzzleProgressSummary: () => ({
    completedCount: 0,
    totalCount: 18,
    percentComplete: 0,
    attemptCount: 0,
    successRate: 0,
    recommendedDifficultyScore: 980,
    nextPuzzle: null,
    continuePuzzle: null,
    favoriteTheme: null,
    lastPlayed: null,
    recentCompleted: [],
  }),
}));

vi.mock('../components/Header', () => ({
  default: ({ subtitle }: { subtitle?: string }) => <div data-testid="header">{subtitle}</div>,
}));

vi.mock('../components/Board', () => ({
  default: () => <div data-testid="board">Board</div>,
}));

vi.mock('../lib/sounds', () => ({
  playMoveSound: vi.fn(),
  playCaptureSound: vi.fn(),
  playCheckSound: vi.fn(),
  playGameOverSound: vi.fn(),
  playMoveOutcomeSound: vi.fn(),
}));

function renderStreakPage() {
  return render(
    <MemoryRouter>
      <I18nProvider>
        <PuzzleStreakPage />
      </I18nProvider>
    </MemoryRouter>,
  );
}

describe('PuzzleStreakPage prompt placement', () => {
  beforeEach(() => {
    localStorage.setItem('thaichess-lang', 'en');
    vi.spyOn(console, 'info').mockImplementation(() => {});
  });

  it('renders the prompt once, before the board, so mobile shows the task first', () => {
    renderStreakPage();

    const prompt = screen.getByTestId('streak-prompt');
    const boardFrame = screen.getByTestId('puzzle-board-frame');

    expect(screen.getAllByTestId('streak-prompt').length).toBe(1);
    expect(prompt.compareDocumentPosition(boardFrame) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('renders a single Hint action and hides the empty move list until a move is made', () => {
    renderStreakPage();

    expect(screen.getAllByRole('button', { name: /hint/i }).length).toBe(1);
    expect(screen.queryByText(/no moves yet/i)).not.toBeInTheDocument();
  });

  it('moves the prompt into the sidebar column on large screens instead of hiding a copy', () => {
    renderStreakPage();

    const prompt = screen.getByTestId('streak-prompt');

    expect(prompt.className).toContain('lg:col-start-2');
    expect(prompt.className).not.toContain('hidden');
    expect(screen.getByTestId('puzzle-board-frame').parentElement?.className).toContain('lg:col-start-1');
  });
});
