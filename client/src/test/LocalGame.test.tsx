import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import LocalGame from '../components/LocalGame';

const {
  navigateMock,
  boardPropsMock,
  shellPropsMock,
  requestPositionAnalysisMock,
  gameOverModalPropsMock,
  gameOverPanelPropsMock,
} = vi.hoisted(() => ({
  navigateMock: vi.fn(),
  boardPropsMock: vi.fn(),
  shellPropsMock: vi.fn(),
  requestPositionAnalysisMock: vi.fn(),
  gameOverModalPropsMock: vi.fn(),
  gameOverPanelPropsMock: vi.fn(),
}));

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');

  return {
    ...actual,
    useNavigate: () => navigateMock,
  };
});

vi.mock('../lib/i18n', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

vi.mock('../lib/analysis', () => ({
  buildInlineAnalysisRoute: () => '/analysis/local',
  requestPositionAnalysis: (...args: unknown[]) => requestPositionAnalysisMock(...args),
}));

vi.mock('../lib/pieceStyle', async () => {
  const actual = await vi.importActual<typeof import('../lib/pieceStyle')>('../lib/pieceStyle');

  return {
    ...actual,
    usePieceStyle: () => ({
      pieceStyle: 'classic',
      setPieceStyle: vi.fn(),
    }),
  };
});

vi.mock('../lib/sounds', () => ({
  playMoveSound: vi.fn(),
  playCaptureSound: vi.fn(),
  playCheckSound: vi.fn(),
  playGameOverSound: vi.fn(),
  playMoveOutcomeSound: vi.fn(),
  playLowTimeSound: vi.fn(),
}));

vi.mock('../components/BoardErrorBoundary', () => ({
  BoardErrorBoundary: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

vi.mock('../components/Board', () => ({
  default: (props: any) => {
    boardPropsMock(props);
    return <div data-testid="board" />;
  },
}));

vi.mock('../components/Clock', () => ({
  default: (props: any) => <div data-testid="clock">{props.playerName}</div>,
}));

vi.mock('../components/MoveHistory', () => ({
  default: () => <div data-testid="move-history" />,
}));

vi.mock('../components/GameOverModal', () => ({
  default: (props: any) => {
    gameOverModalPropsMock(props);
    return <div data-testid="game-over-modal" />;
  },
}));

vi.mock('../components/GameOverPanel', () => ({
  default: (props: any) => {
    gameOverPanelPropsMock(props);
    return <div data-testid="game-over-panel" />;
  },
}));

vi.mock('../components/InGameShell', () => ({
  default: (props: any) => {
    shellPropsMock(props);
    return (
      <div data-testid="in-game-shell">
        {props.headerMeta}
        {props.topPanel}
        {props.boardNotice}
        {props.board}
        {props.bottomPanel}
        {props.boardActions}
        {props.sidePanel}
      </div>
    );
  },
}));

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: Infinity,
      },
    },
  });

  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <MemoryRouter>
        <QueryClientProvider client={queryClient}>
          {children}
        </QueryClientProvider>
      </MemoryRouter>
    );
  };
}

function renderLocalGame() {
  const Wrapper = createWrapper();
  return render(<LocalGame />, { wrapper: Wrapper });
}

describe('LocalGame', () => {
  beforeEach(() => {
    navigateMock.mockReset();
    boardPropsMock.mockReset();
    shellPropsMock.mockReset();
    gameOverModalPropsMock.mockReset();
    gameOverPanelPropsMock.mockReset();
    requestPositionAnalysisMock.mockReset();
    requestPositionAnalysisMock.mockResolvedValue({
      evaluation: 0,
      bestMove: null,
      principalVariation: [],
      stats: {
        source: 'local',
        depth: 1,
      },
    });
  });

  it('uses the shared in-game shell and keeps view controls in the side panel', () => {
    renderLocalGame();
    const shellProps = shellPropsMock.mock.calls[0]?.[0];

    expect(screen.getByTestId('in-game-shell')).toBeInTheDocument();
    expect(screen.getAllByTestId('clock')).toHaveLength(2);
    expect(screen.getByTestId('board')).toBeInTheDocument();
    expect(screen.getByText('local.view_as')).toBeInTheDocument();
    expect(shellProps?.toolbar).toBeNull();
    expect(boardPropsMock).toHaveBeenCalledWith(expect.objectContaining({
      draggableColor: 'white',
    }));

    const playOnline = screen.getByTestId('local-play-online');
    expect(playOnline).toHaveTextContent('local.play_online');
    expect(screen.getByTestId('piece-guide-side')).toBeInTheDocument();

    expect(screen.getByTestId('game-mobile-actions')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /game.resign/i })).toBeInTheDocument();
    expect(screen.getByTestId('local-side-meta')).toBeInTheDocument();
  });

  it('declares a threefold repetition draw when both sides repeat the same knight moves', () => {
    renderLocalGame();

    const shuffle = [
      [{ row: 0, col: 1 }, { row: 1, col: 3 }],
      [{ row: 7, col: 1 }, { row: 6, col: 3 }],
      [{ row: 1, col: 3 }, { row: 0, col: 1 }],
      [{ row: 6, col: 3 }, { row: 7, col: 1 }],
    ];

    for (let ply = 0; ply < 8; ply += 1) {
      const [from, to] = shuffle[ply % shuffle.length];
      act(() => {
        boardPropsMock.mock.calls.at(-1)?.[0]?.onSquareClick(from);
      });
      act(() => {
        boardPropsMock.mock.calls.at(-1)?.[0]?.onSquareClick(to);
      });
    }

    expect(gameOverModalPropsMock).toHaveBeenCalledWith(expect.objectContaining({
      reason: 'threefold_repetition',
      winner: null,
    }));
  });

  it('keeps hot-seat climax color-victorious even after flipping view-as', () => {
    renderLocalGame();

    fireEvent.click(screen.getByRole('button', { name: 'common.black' }));
    fireEvent.click(screen.getByRole('button', { name: /game.resign/i }));
    fireEvent.click(screen.getByRole('button', { name: 'game.resign_confirm_action' }));

    expect(gameOverModalPropsMock).toHaveBeenCalledWith(expect.objectContaining({
      playerColor: null,
    }));
  });
});
