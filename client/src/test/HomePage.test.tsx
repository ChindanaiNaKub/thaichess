import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import HomePage from '../components/HomePage';
import { I18nProvider } from '../lib/i18n';
import { preloadDetectedTranslations } from '../lib/i18nRuntime';
import { PieceStyleProvider } from '../lib/pieceStyle';

const {
  navigateMock,
  connectSocketMock,
  socketMock,
  fetchMock,
  puzzleProgressSummaryState,
} = vi.hoisted(() => ({
  navigateMock: vi.fn(),
  connectSocketMock: vi.fn(),
  socketMock: {
    connected: false,
    emit: vi.fn(),
    on: vi.fn(),
    off: vi.fn(),
    once: vi.fn(),
  },
  fetchMock: vi.fn(),
  puzzleProgressSummaryState: {
    completedCount: 2,
    totalCount: 7,
    percentComplete: 29,
    attemptCount: 4,
    successRate: 50,
    recommendedDifficultyScore: 1120,
    favoriteTheme: 'HangingPiece',
    continuePuzzle: {
      id: 5001,
      title: 'Trapped Knight',
      description: 'Win material in 2. Start with the move that traps the knight, then collect it.',
      theme: 'TrappedPiece',
      difficulty: 'intermediate',
    },
    nextPuzzle: {
      id: 5001,
      title: 'Trapped Knight',
      description: 'Win material in 2. Start with the move that traps the knight, then collect it.',
      theme: 'TrappedPiece',
      difficulty: 'intermediate',
    },
    lastPlayed: {
      puzzle: {
        id: 5001,
        title: 'Trapped Knight',
        description: 'Win material in 2. Start with the move that traps the knight, then collect it.',
        theme: 'TrappedPiece',
        difficulty: 'intermediate',
      },
      lastPlayedAt: 1711660000,
      completedAt: null,
    },
    recentCompleted: [
      {
        puzzle: {
          id: 10,
          title: 'Rook Harvest',
          description: 'Win material by grabbing the loose knight.',
          theme: 'HangingPiece',
          difficulty: 'beginner',
        },
        lastPlayedAt: 1711650000,
        completedAt: 1711650000,
      },
    ],
  },
}));

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');

  return {
    ...actual,
    useNavigate: () => navigateMock,
  };
});

vi.mock('../lib/socket', () => ({
  socket: socketMock,
  connectSocket: connectSocketMock,
}));

vi.mock('../lib/puzzleProgress', () => ({
  PuzzleProgressProvider: ({ children }: { children: ReactNode }) => <>{children}</>,
  usePuzzleProgressSummary: () => puzzleProgressSummaryState,
}));

vi.mock('../components/PieceSVG', () => ({
  default: () => <div data-testid="piece-svg" />,
}));

vi.mock('../components/Header', () => ({
  default: () => <div data-testid="header" />,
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
          <I18nProvider>
            <PieceStyleProvider>{children}</PieceStyleProvider>
          </I18nProvider>
        </QueryClientProvider>
      </MemoryRouter>
    );
  };
}

describe('HomePage', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.localStorage.setItem('thaichess-lang', 'en');
    navigateMock.mockReset();
    connectSocketMock.mockReset();
    socketMock.connected = false;
    socketMock.emit.mockReset();
    socketMock.on.mockReset();
    socketMock.off.mockReset();
    socketMock.once.mockReset();
    fetchMock.mockReset();
    fetchMock.mockImplementation(async (input: unknown) => {
      const url = String(input);
      if (url.startsWith('/api/stats')) {
        return { ok: true, json: async () => ({ totalGames: 42 }) };
      }
      if (url.startsWith('/api/live-games')) {
        return { ok: true, json: async () => ({ games: [], total: 0, status: 'live' }) };
      }
      throw new Error(`Unhandled fetch for ${url}`);
    });
    vi.stubGlobal('fetch', fetchMock);
  });

  it('leads with Play Makruk and keeps the daily puzzle as a secondary action', () => {
    const Wrapper = createWrapper();
    render(<HomePage />, { wrapper: Wrapper });

    expect(screen.getByRole('heading', { level: 1, name: /play makruk/i })).toBeInTheDocument();
    expect(screen.getByText(/thailand's own chess/i)).toBeInTheDocument();
    expect(screen.queryByText(/phone or desktop/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/get paired instantly/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/games played/i)).not.toBeInTheDocument();

    const ctaQueries = within(document.getElementById('home-cta') as HTMLElement);
    expect(ctaQueries.getByRole('button', { name: /^play makruk$/i })).toBeInTheDocument();
    expect(ctaQueries.getByRole('button', { name: /today's puzzle/i })).toBeInTheDocument();
    expect(ctaQueries.queryByRole('button', { name: /train your weak spots/i })).not.toBeInTheDocument();

    const ways = document.getElementById('home-ways');
    expect(ways).not.toBeNull();
    const waysQueries = within(ways as HTMLElement);
    expect(waysQueries.getByRole('button', { name: /play a friend/i })).toBeInTheDocument();
    expect(waysQueries.getByRole('button', { name: /play vs bot/i })).toBeInTheDocument();
    expect(waysQueries.getByRole('button', { name: /play locally/i })).toBeInTheDocument();
    expect(waysQueries.queryByRole('button', { name: /lessons/i })).not.toBeInTheDocument();
  });

  it('sends the primary CTA to Quick Play', () => {
    const Wrapper = createWrapper();
    render(<HomePage />, { wrapper: Wrapper });

    const ctaQueries = within(document.getElementById('home-cta') as HTMLElement);
    fireEvent.click(ctaQueries.getByRole('button', { name: /^play makruk$/i }));

    expect(navigateMock).toHaveBeenCalledWith('/quick-play');
  });

  it('lets a guest enter the daily puzzle in one click', () => {
    const Wrapper = createWrapper();
    render(<HomePage />, { wrapper: Wrapper });

    const ctaQueries = within(document.getElementById('home-cta') as HTMLElement);
    fireEvent.click(ctaQueries.getByRole('button', { name: /today's puzzle/i }));

    expect(navigateMock).toHaveBeenCalledWith('/puzzles/daily');
  });

  it('renders the self-playing hero board as a decorative, still-at-first-paint figure', () => {
    const Wrapper = createWrapper();
    render(<HomePage />, { wrapper: Wrapper });

    const board = screen.getByTestId('home-hero-board');
    expect(board).toHaveAttribute('aria-hidden', 'true');
    expect(board).toHaveAttribute('data-animating', 'false');
    expect(board.querySelectorAll('.home-demo-piece')).toHaveLength(32);
  });

  it('renders the learn section and footer guide links in Thai', async () => {
    window.localStorage.setItem('thaichess-lang', 'th');
    await preloadDetectedTranslations();

    const Wrapper = createWrapper();
    render(<HomePage />, { wrapper: Wrapper });

    expect(screen.getByText('เรียนรู้หมากรุกไทย')).toBeInTheDocument();
    expect(screen.getByText('สี่หน้าสั้น ๆ จากรู้จักเกม ไปจนถึงเริ่มเล่นได้จริง')).toBeInTheDocument();
    expect(screen.getAllByText('หมากรุกไทยคืออะไร').length).toBeGreaterThan(0);
    expect(screen.getAllByText('วิธีเล่นหมากรุกไทย').length).toBeGreaterThan(0);
    expect(screen.getByText('เล่นหมากรุกไทยออนไลน์')).toBeInTheDocument();
  });

  function openCreatePanel() {
    fireEvent.click(screen.getByRole('button', { name: /play a friend/i }));
  }

  it('cleans up create-game socket listeners on unmount', async () => {
    const Wrapper = createWrapper();
    const { unmount } = render(<HomePage />, { wrapper: Wrapper });

    openCreatePanel();
    fireEvent.click(screen.getByRole('button', { name: /play with a friend/i }));

    await waitFor(() => {
      expect(connectSocketMock).toHaveBeenCalledTimes(1);
    });

    expect(connectSocketMock).toHaveBeenCalledTimes(1);
    expect(socketMock.on).toHaveBeenCalledWith('game_created', expect.any(Function));
    expect(socketMock.once).toHaveBeenCalledWith('connect', expect.any(Function));

    const createdHandler = socketMock.on.mock.calls.find((call) => call[0] === 'game_created')?.[1];
    const connectHandler = socketMock.once.mock.calls.find((call) => call[0] === 'connect')?.[1];

    unmount();

    expect(socketMock.off).toHaveBeenCalledWith('game_created', createdHandler);
    expect(socketMock.off).toHaveBeenCalledWith('connect', connectHandler);
  });

  it('emits create_game immediately when the socket is already connected', async () => {
    socketMock.connected = true;

    const Wrapper = createWrapper();
    render(<HomePage />, { wrapper: Wrapper });

    openCreatePanel();
    fireEvent.click(screen.getByRole('button', { name: /play with a friend/i }));

    await waitFor(() => {
      expect(connectSocketMock).toHaveBeenCalledTimes(1);
      expect(socketMock.emit).toHaveBeenCalledWith('create_game', {
        timeControl: { initial: 300, increment: 0 },
        colorPreference: 'random',
      });
    });

    expect(connectSocketMock).toHaveBeenCalledTimes(1);
  });

  it('recovers from create_game errors by re-enabling the button and showing the message', async () => {
    const Wrapper = createWrapper();
    render(<HomePage />, { wrapper: Wrapper });

    openCreatePanel();
    fireEvent.click(screen.getByRole('button', { name: /play with a friend/i }));

    await waitFor(() => {
      expect(socketMock.on).toHaveBeenCalledWith('error', expect.any(Function));
    });

    const errorHandler = socketMock.on.mock.calls.find((call) => call[0] === 'error')?.[1];
    expect(errorHandler).toBeTypeOf('function');

    act(() => {
      errorHandler({ message: 'Invalid time control.' });
    });

    expect(screen.getByText('Invalid time control.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /play with a friend/i })).toBeEnabled();
  });

  it('uses the selected time preset when creating a private game', async () => {
    socketMock.connected = true;

    const Wrapper = createWrapper();
    render(<HomePage />, { wrapper: Wrapper });

    openCreatePanel();
    fireEvent.click(screen.getByRole('button', { name: /10\+5/i }));
    fireEvent.click(screen.getByRole('button', { name: /play with a friend/i }));

    await waitFor(() => {
      expect(socketMock.emit).toHaveBeenCalledWith('create_game', {
        timeControl: { initial: 600, increment: 5 },
        colorPreference: 'random',
      });
    });
  });

  it('sends the selected color preference when creating a private game', async () => {
    socketMock.connected = true;

    const Wrapper = createWrapper();
    render(<HomePage />, { wrapper: Wrapper });

    openCreatePanel();
    fireEvent.click(screen.getByRole('button', { name: /^white$/i }));
    fireEvent.click(screen.getByRole('button', { name: /play with a friend/i }));

    await waitFor(() => {
      expect(socketMock.emit).toHaveBeenCalledWith('create_game', {
        timeControl: { initial: 300, increment: 0 },
        colorPreference: 'white',
      });
    });
  });

  it('navigates to the created game when the server returns a game id', async () => {
    const Wrapper = createWrapper();
    render(<HomePage />, { wrapper: Wrapper });

    openCreatePanel();
    fireEvent.click(screen.getByRole('button', { name: /play with a friend/i }));

    await waitFor(() => {
      expect(socketMock.on).toHaveBeenCalledWith('game_created', expect.any(Function));
    });

    const createdHandler = socketMock.on.mock.calls.find((call) => call[0] === 'game_created')?.[1];
    expect(createdHandler).toBeTypeOf('function');

    act(() => {
      createdHandler({ gameId: 'private-room-42' });
    });

    expect(navigateMock).toHaveBeenCalledWith('/game/private-room-42');
    expect(screen.getByRole('button', { name: /play with a friend/i })).toBeEnabled();
  });

  it('reveals the join form and navigates with a trimmed game id from button click or enter key', () => {
    const Wrapper = createWrapper();
    render(<HomePage />, { wrapper: Wrapper });

    openCreatePanel();
    fireEvent.click(screen.getByRole('button', { name: /join a game/i }));

    const input = screen.getByPlaceholderText(/enter game code/i);
    fireEvent.change(input, { target: { value: '  efe4bfd9  ' } });
    fireEvent.click(screen.getByRole('button', { name: /^join$/i }));

    expect(navigateMock).toHaveBeenCalledWith('/game/efe4bfd9');

    navigateMock.mockClear();
    fireEvent.change(input, { target: { value: '  a1b2c3d4-e5f6-4a7b-8c9d-e0f1a2b3c4d5  ' } });
    fireEvent.keyDown(input, { key: 'Enter' });

    expect(navigateMock).toHaveBeenCalledWith('/game/a1b2c3d4-e5f6-4a7b-8c9d-e0f1a2b3c4d5');
  });

  it('shows an inline error instead of navigating for an invalid join code', () => {
    const Wrapper = createWrapper();
    render(<HomePage />, { wrapper: Wrapper });

    openCreatePanel();
    fireEvent.click(screen.getByRole('button', { name: /join a game/i }));

    const input = screen.getByPlaceholderText(/enter game code/i);
    fireEvent.change(input, { target: { value: 'zzzzzzzz' } });
    fireEvent.click(screen.getByRole('button', { name: /^join$/i }));

    expect(navigateMock).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent('That game code does not look right. Check it and try again.');
    expect(input).toHaveAttribute('aria-invalid', 'true');
  });

  it('ignores blank join ids and routes the other main actions', async () => {
    const Wrapper = createWrapper();
    render(<HomePage />, { wrapper: Wrapper });

    openCreatePanel();
    fireEvent.click(screen.getByRole('button', { name: /join a game/i }));
    const input = screen.getByPlaceholderText(/enter game code/i);
    fireEvent.change(input, { target: { value: '   ' } });
    fireEvent.click(screen.getByRole('button', { name: /^join$/i }));

    expect(navigateMock).not.toHaveBeenCalled();
    expect(screen.getByText('Have a game code?')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /^play makruk$/i }));
    expect(navigateMock).toHaveBeenCalledWith('/quick-play');

    const ctaQueries = within(document.getElementById('home-cta') as HTMLElement);
    const waysQueries = within(document.getElementById('home-ways') as HTMLElement);

    fireEvent.click(ctaQueries.getByRole('button', { name: /today's puzzle/i }));
    expect(navigateMock).toHaveBeenCalledWith('/puzzles/daily');

    fireEvent.click(waysQueries.getByRole('button', { name: /play vs bot/i }));
    expect(navigateMock).toHaveBeenCalledWith('/bot');

    fireEvent.click(waysQueries.getByRole('button', { name: /play locally/i }));
    expect(navigateMock).toHaveBeenCalledWith('/local');
  });

  it('offers a bot challenge when the live queue is empty', async () => {
    const Wrapper = createWrapper();
    render(<HomePage />, { wrapper: Wrapper });

    const emptyLive = (await screen.findByText('Play a bot while you wait')).closest('section') as HTMLElement;
    fireEvent.click(within(emptyLive).getByRole('button', { name: /^play vs bot$/i }));
    expect(navigateMock).toHaveBeenCalledWith('/bot');
  });

  it('offers puzzle streak and the rules guide as empty-live actions', async () => {
    const Wrapper = createWrapper();
    render(<HomePage />, { wrapper: Wrapper });

    expect(await screen.findByText('Play a bot while you wait')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /try a puzzle streak/i }));
    expect(navigateMock).toHaveBeenCalledWith('/puzzles/streak');

    fireEvent.click(screen.getByRole('button', { name: /learn the rules/i }));
    expect(navigateMock).toHaveBeenCalledWith('/how-to-play-makruk');
  });

  it('shows the Makruk piece glance in the learn section', async () => {
    const Wrapper = createWrapper();
    render(<HomePage />, { wrapper: Wrapper });

    expect(screen.getByRole('heading', { name: 'The six Makruk pieces' })).toBeInTheDocument();
    expect(screen.getByText('Khun (King)')).toBeInTheDocument();
    expect(screen.getByText('1 square in any direction')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /see the full piece guide/i })).toHaveAttribute(
      'href',
      '/how-to-play-makruk',
    );
  });

  it('closes the friend panel from Close', () => {
    const Wrapper = createWrapper();
    render(<HomePage />, { wrapper: Wrapper });

    openCreatePanel();
    expect(screen.getByRole('button', { name: /play with a friend/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^close$/i }));
    expect(screen.queryByRole('button', { name: /play with a friend/i })).not.toBeInTheDocument();
  });

  it('exposes public live-game discovery from the homepage', async () => {
    fetchMock.mockImplementation(async (input: unknown) => {
      const url = String(input);
      if (url.startsWith('/api/stats')) {
        return { ok: true, json: async () => ({ totalGames: 42 }) };
      }
      if (url.startsWith('/api/live-games')) {
        return {
          ok: true,
          json: async () => ({
            games: [{
              id: 'live-1234',
              status: 'playing',
              whitePlayerName: 'Rated White',
              blackPlayerName: 'Rated Black',
              whiteRating: 1812,
              blackRating: 1760,
              timeControl: { initial: 300, increment: 3 },
              moveCount: 28,
              spectatorCount: 4,
              rated: true,
              gameMode: 'quick_play',
              createdAt: Date.now(),
              lastMoveAt: Date.now(),
            }],
            total: 1,
            status: 'live',
          }),
        };
      }
      throw new Error(`Unhandled fetch for ${url}`);
    });

    const Wrapper = createWrapper();
    render(<HomePage />, { wrapper: Wrapper });

    expect(await screen.findByText('Live Now')).toBeInTheDocument();
    expect(await screen.findByText('Rated White (1812)')).toBeInTheDocument();
    expect(await screen.findByText('Rated Black (1760)')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /view all live games/i }));
    expect(navigateMock).toHaveBeenCalledWith('/watch');
  });

  it('opens the friend setup from the hero ways grid and brings it into view', () => {
    const scrollIntoView = vi.fn();
    Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
      value: scrollIntoView,
      configurable: true,
      writable: true,
    });
    const Wrapper = createWrapper();
    render(<HomePage />, { wrapper: Wrapper });

    const waysQueries = within(document.getElementById('home-ways') as HTMLElement);
    fireEvent.click(waysQueries.getByRole('button', { name: /play a friend/i }));

    expect(screen.getByRole('button', { name: /play with a friend/i })).toBeInTheDocument();
    const panel = screen.getByRole("region", { name: /play a friend/i });
    expect(scrollIntoView).toHaveBeenCalled();
    expect(document.activeElement).toBe(panel);
  });
});
