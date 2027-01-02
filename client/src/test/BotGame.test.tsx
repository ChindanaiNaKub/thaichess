import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import BotGame from '../components/BotGame';

const {
  navigateMock,
  boardPropsMock,
  clockPropsMock,
  requestBotMoveMock,
  requestPositionAnalysisMock,
  requestLocalBotMoveMock,
  requestBrowserEngineBotMoveMock,
  fetchMock,
  translateMock,
  showToastMock,
} = vi.hoisted(() => {
  const translateMock = vi.fn((key: string, params?: Record<string, string | number>) => {
    if (key === 'bot.level_short') return `Level ${params?.level ?? ''}`.trim();
    if (key === 'bot.estimated_elo_range') return `Estimated ${params?.range ?? ''} ELO`.trim();
    if (key === 'bot.estimated_elo_note') return 'Estimated strength based on play behavior, not an official rating.';
    return key;
  });
  const showToastMock = vi.fn();

  return {
    navigateMock: vi.fn(),
    boardPropsMock: vi.fn(),
    clockPropsMock: vi.fn(),
    requestBotMoveMock: vi.fn(),
    requestPositionAnalysisMock: vi.fn(),
    requestLocalBotMoveMock: vi.fn(),
    requestBrowserEngineBotMoveMock: vi.fn(),
    fetchMock: vi.fn(),
    translateMock,
    showToastMock,
  };
});

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');

  return {
    ...actual,
    useNavigate: () => navigateMock,
  };
});

vi.mock('../lib/i18n', () => ({
  useCurrentLanguage: () => 'en',
  useTranslation: () => ({
    t: translateMock,
    lang: 'en' as const,
    setLang: vi.fn(),
  }),
}));

vi.mock('../lib/auth', () => ({
  useAuth: () => ({
    user: {
      id: 'user-1',
      email: 'player@example.com',
      username: 'Player One',
      role: 'user',
      fair_play_status: 'clear',
      rated_restricted_at: null,
      rated_restriction_note: null,
      rating: 500,
      rated_games: 0,
      wins: 0,
      losses: 0,
      draws: 0,
      created_at: 0,
      updated_at: 0,
      last_login_at: null,
    },
  }),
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

vi.mock('../lib/toast', () => ({
  useToast: () => ({
    showToast: showToastMock,
  }),
}));

vi.mock('../lib/analysis', () => ({
  buildInlineAnalysisRoute: vi.fn(() => '/analysis/bot'),
  requestBotMove: (...args: unknown[]) => requestBotMoveMock(...args),
  requestPositionAnalysis: (...args: unknown[]) => requestPositionAnalysisMock(...args),
}));

vi.mock('../lib/localBot', () => ({
  requestLocalBotMove: (...args: unknown[]) => requestLocalBotMoveMock(...args),
}));

vi.mock('../lib/browserEngineBot', () => ({
  requestBrowserEngineBotMove: (...args: unknown[]) => requestBrowserEngineBotMoveMock(...args),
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

vi.mock('../components/Header', () => ({
  default: () => <div data-testid="header" />,
}));

vi.mock('../components/Clock', () => ({
  default: (props: any) => {
    clockPropsMock(props);
    return (
      <div data-testid="clock" data-show-timer={String(props.showTimer !== false)}>
        {props.playerName}
      </div>
    );
  },
}));

vi.mock('../components/MoveHistory', () => ({
  default: () => <div data-testid="move-history" />,
}));

vi.mock('../components/GameOverModal', () => ({
  default: () => null,
}));

vi.mock('../components/GameOverPanel', () => ({
  default: () => null,
}));

vi.mock('../components/PieceSVG', () => ({
  default: () => <div data-testid="piece-svg" />,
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

function renderBotGame() {
  const Wrapper = createWrapper();
  return render(<BotGame />, { wrapper: Wrapper });
}

describe('BotGame', () => {
  beforeEach(() => {
    vi.useRealTimers();
    navigateMock.mockReset();
    boardPropsMock.mockReset();
    clockPropsMock.mockReset();
    requestBotMoveMock.mockReset();
    requestPositionAnalysisMock.mockReset();
    requestLocalBotMoveMock.mockReset();
    requestBrowserEngineBotMoveMock.mockReset();
    fetchMock.mockReset();
    showToastMock.mockReset();
    translateMock.mockClear();
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({ ok: true }),
    });
    vi.stubGlobal('fetch', fetchMock);
    requestBotMoveMock.mockResolvedValue({
      move: null,
      evaluation: 0,
      bestMove: null,
      principalVariation: [],
      stats: {
        source: 'service',
        depth: 1,
      },
    });
    requestPositionAnalysisMock.mockResolvedValue({
      evaluation: 0,
      bestMove: null,
      principalVariation: [],
      stats: {
        source: 'local',
        depth: 1,
      },
    });
    requestLocalBotMoveMock.mockResolvedValue({
      from: { row: 2, col: 0 },
      to: { row: 3, col: 0 },
    });
    requestBrowserEngineBotMoveMock.mockResolvedValue(null);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('renders the started game with countdown timers on both player bars', () => {
    renderBotGame();

    // Click first start button (both desktop and mobile have this testid)
    fireEvent.click(screen.getAllByTestId('start-game-button')[0]);

    expect(screen.getByTestId('board')).toBeInTheDocument();
    expect(screen.getAllByTestId('clock')).toHaveLength(2);
    expect(screen.getAllByTestId('clock').every((node) => node.getAttribute('data-show-timer') === 'true')).toBe(true);
    expect(clockPropsMock.mock.calls[0]?.[0].showTimer).not.toBe(false);
    expect(clockPropsMock.mock.calls[1]?.[0].showTimer).not.toBe(false);
    expect(screen.getAllByText('Panya Suman').length).toBeGreaterThan(0);
    expect(screen.getByText('common.you (common.white)')).toBeInTheDocument();
    expect(screen.getByText('Scholar of Lantern Cloister')).toBeInTheDocument();
    // Mid-play lore stays gated — quiet header contract (Level + Theme only)
    expect(screen.queryByRole('button', { name: /bot\.learn_more/i })).not.toBeInTheDocument();
  });

  it('starts a game with a roster-selected persona instead of the default bot', () => {
    renderBotGame();

    fireEvent.click(screen.getAllByRole('button', { name: 'bot.change_opponent' })[0]);
    fireEvent.click(screen.getAllByRole('button', { name: 'bot.show_all_bots' })[0]);

    expect(screen.getAllByTestId('bot-strength-band-select').length).toBeGreaterThan(0);

    const mekhalaButtons = screen.getAllByRole('button', { name: /Mekhala Saeng/i });
    fireEvent.click(mekhalaButtons[0]);

    fireEvent.click(screen.getAllByTestId('start-game-button')[0]);

    expect(screen.getAllByText('Mekhala Saeng').length).toBeGreaterThan(0);
    expect(screen.getByText('Matron of Riverlight Sala')).toBeInTheDocument();
  });

  it('shows level on the Start face and parks difficulty plus elo behind expand', () => {
    renderBotGame();

    expect(screen.getAllByText('Level 4').length).toBeGreaterThan(0);
    expect(screen.queryByText('Estimated 650-800 ELO')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'bot.sheet_expand_aria' }));
    expect(screen.getByText('Estimated 650-800 ELO')).toBeInTheDocument();
    expect(screen.getByText('Estimated strength based on play behavior, not an official rating.')).toBeInTheDocument();
  });

  it('keeps the default setup path to opponent, side, and start only', () => {
    renderBotGame();

    expect(screen.queryByRole('button', { name: /Saman Noi|Chao Surasi|Lady Busaba/i })).not.toBeInTheDocument();
    expect(screen.getByTestId('bot-mobile-opponent-stage')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'bot.change_opponent' }).length).toBeGreaterThan(0);
    expect(screen.getAllByTestId('start-game-button').length).toBeGreaterThan(0);
    expect(screen.getAllByRole('button', { name: 'common.white' }).length).toBeGreaterThan(0);
  });

  it('falls back to a local move when the server returns no bot move', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.5);

    renderBotGame();

    // Select black side (first occurrence from either desktop or mobile layout)
    const blackButtons = screen.getAllByRole('button', { name: 'common.black' });
    fireEvent.click(blackButtons[0]);
    
    // Click first start button (both desktop and mobile have this testid)
    fireEvent.click(screen.getAllByTestId('start-game-button')[0]);

    await waitFor(() => {
      const lastBoardProps = boardPropsMock.mock.calls.at(-1)?.[0];
      expect(lastBoardProps?.isMyTurn).toBe(true);
      expect(lastBoardProps?.lastMove).toMatchObject({
        from: { row: 2, col: 0 },
        to: { row: 3, col: 0 },
      });
    }, { timeout: 2000 });

    expect(requestBotMoveMock).toHaveBeenCalledTimes(1);
    expect(requestLocalBotMoveMock).toHaveBeenCalled();
  });

  it('aborts a stalled bot request and falls back locally without waiting for a long server timeout', async () => {
    vi.useFakeTimers();

    requestBotMoveMock.mockImplementation((_state: unknown, _level: unknown, options?: { signal?: AbortSignal }) => (
      new Promise((_resolve, reject) => {
        options?.signal?.addEventListener('abort', () => reject(new Error('aborted')), { once: true });
      })
    ));

    renderBotGame();

    // Select black side (first occurrence from either desktop or mobile layout)
    const blackButtons = screen.getAllByRole('button', { name: 'common.black' });
    fireEvent.click(blackButtons[0]);
    
    // Click first start button (both desktop and mobile have this testid)
    fireEvent.click(screen.getAllByTestId('start-game-button')[0]);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(3000);
    });

    expect(requestBotMoveMock).toHaveBeenCalledTimes(1);
    expect(requestLocalBotMoveMock).toHaveBeenCalled();
  });

  it('falls back locally for a master bot when the server engine request fails', async () => {
    requestBotMoveMock.mockRejectedValue(new Error('engine unavailable'));

    renderBotGame();

    fireEvent.click(screen.getAllByRole('button', { name: 'bot.change_opponent' })[0]);
    const masterButtons = screen.getAllByRole('button', { name: /Lalin Busaba/i });
    fireEvent.click(masterButtons[0]);

    const blackButtons = screen.getAllByRole('button', { name: 'common.black' });
    fireEvent.click(blackButtons[0]);

    fireEvent.click(screen.getAllByTestId('start-game-button')[0]);

    await waitFor(() => {
      const lastBoardProps = boardPropsMock.mock.calls.at(-1)?.[0];
      expect(lastBoardProps?.isMyTurn).toBe(true);
      expect(lastBoardProps?.lastMove).toMatchObject({
        from: { row: 2, col: 0 },
        to: { row: 3, col: 0 },
      });
    }, { timeout: 2000 });

    expect(requestBotMoveMock).toHaveBeenCalledTimes(1);
    expect(requestLocalBotMoveMock).toHaveBeenCalled();
  });

  it('uses the browser engine for high-level bots before asking the server', async () => {
    requestBrowserEngineBotMoveMock.mockResolvedValue({
      from: { row: 2, col: 0 },
      to: { row: 3, col: 0 },
    });

    renderBotGame();

    fireEvent.click(screen.getAllByRole('button', { name: 'bot.change_opponent' })[0]);
    const masterButtons = screen.getAllByRole('button', { name: /Lalin Busaba/i });
    fireEvent.click(masterButtons[0]);

    const blackButtons = screen.getAllByRole('button', { name: 'common.black' });
    fireEvent.click(blackButtons[0]);

    fireEvent.click(screen.getAllByTestId('start-game-button')[0]);

    await waitFor(() => {
      const lastBoardProps = boardPropsMock.mock.calls.at(-1)?.[0];
      expect(lastBoardProps?.lastMove).toMatchObject({
        from: { row: 2, col: 0 },
        to: { row: 3, col: 0 },
      });
    }, { timeout: 2000 });

    expect(requestBrowserEngineBotMoveMock).toHaveBeenCalledTimes(1);
    expect(requestBotMoveMock).not.toHaveBeenCalled();
  });

  it('does not wait for a slow server engine before using local high-level fallback', async () => {
    vi.useFakeTimers();
    requestBotMoveMock.mockImplementation(() => new Promise(() => undefined));

    renderBotGame();

    fireEvent.click(screen.getAllByRole('button', { name: 'bot.change_opponent' })[0]);
    const masterButtons = screen.getAllByRole('button', { name: /Lalin Busaba/i });
    fireEvent.click(masterButtons[0]);

    const blackButtons = screen.getAllByRole('button', { name: 'common.black' });
    fireEvent.click(blackButtons[0]);

    fireEvent.click(screen.getAllByTestId('start-game-button')[0]);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000);
    });

    expect(requestBotMoveMock).toHaveBeenCalledTimes(1);
    expect(requestLocalBotMoveMock).toHaveBeenCalled();
  });

  it('does not cancel in-flight bot moves when the clock ticks, and restores a real player turn', async () => {
    vi.useFakeTimers();

    const pendingBrowserResolvers: Array<(move: { from: { row: number; col: number }; to: { row: number; col: number } } | null) => void> = [];
    requestBrowserEngineBotMoveMock.mockImplementation(() => new Promise((resolve) => {
      pendingBrowserResolvers.push(resolve);
    }));

    renderBotGame();

    fireEvent.click(screen.getAllByRole('button', { name: 'bot.change_opponent' })[0]);
    const masterButtons = screen.getAllByRole('button', { name: /Lalin Busaba/i });
    fireEvent.click(masterButtons[0]);

    const blackButtons = screen.getAllByRole('button', { name: 'common.black' });
    fireEvent.click(blackButtons[0]);
    fireEvent.click(screen.getAllByTestId('start-game-button')[0]);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(requestBrowserEngineBotMoveMock).toHaveBeenCalledTimes(1);

    // Clock ticks every 500ms and used to re-run the bot effect, aborting the request id.
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2500);
    });
    expect(requestBrowserEngineBotMoveMock).toHaveBeenCalledTimes(1);
    expect(pendingBrowserResolvers).toHaveLength(1);

    await act(async () => {
      pendingBrowserResolvers[0]({
        from: { row: 2, col: 0 },
        to: { row: 3, col: 0 },
      });
      await Promise.resolve();
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });

    const lastBoardProps = boardPropsMock.mock.calls.at(-1)?.[0];
    expect({
      isMyTurn: lastBoardProps?.isMyTurn,
      lastMove: lastBoardProps?.lastMove ?? null,
      browserCalls: requestBrowserEngineBotMoveMock.mock.calls.length,
      pendingResolvers: pendingBrowserResolvers.length,
      status: screen.getByTestId('game-status-row').textContent,
    }).toEqual({
      isMyTurn: true,
      lastMove: expect.objectContaining({
        from: { row: 2, col: 0 },
        to: { row: 3, col: 0 },
      }),
      browserCalls: 1,
      pendingResolvers: 1,
      status: expect.stringMatching(/bot\.your_turn/i),
    });
    expect(screen.queryByTestId('game-premove-chip')).not.toBeInTheDocument();

    // Player turn must accept a real move, not stash a premove while botThinking is stuck.
    await act(async () => {
      boardPropsMock.mock.calls.at(-1)?.[0]?.onSquareClick({ row: 5, col: 4 });
    });
    await act(async () => {
      boardPropsMock.mock.calls.at(-1)?.[0]?.onSquareClick({ row: 4, col: 4 });
    });

    expect(screen.queryByTestId('game-premove-chip')).not.toBeInTheDocument();
    expect(boardPropsMock.mock.calls.at(-1)?.[0]?.isMyTurn).toBe(false);
    expect(boardPropsMock.mock.calls.at(-1)?.[0]?.lastMove).toMatchObject({
      from: { row: 5, col: 4 },
      to: { row: 4, col: 4 },
    });
  });

  it('saves finished bot games into the shared recent-games system', async () => {
    renderBotGame();

    // Click first start button (both desktop and mobile have this testid)
    fireEvent.click(screen.getAllByTestId('start-game-button')[0]);

    // Thumb-zone resign under the board on <lg (matchMedia defaults to not lg)
    expect(screen.getByTestId('game-mobile-actions')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /bot.resign/i }));
    fireEvent.click(screen.getByRole('button', { name: 'game.resign_confirm_action' }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith('/api/games/bot', expect.objectContaining({
        method: 'POST',
      }));
    });

    const [, request] = fetchMock.mock.calls.find(([url]) => url === '/api/games/bot') ?? [];
    const body = JSON.parse(String(request?.body ?? '{}'));

    expect(body).toMatchObject({
      playerColor: 'white',
      playerName: 'Player One',
      level: 4,
      botId: 'phra-suman',
      result: 'black',
      resultReason: 'resignation',
      timeControl: {
        initial: 600,
        increment: 0,
      },
      moveCount: 0,
    });
    expect(typeof body.id).toBe('string');
  });

  it('declares a threefold repetition draw in a bot game and saves the reason', async () => {
    const botKnightShuffle = [
      { from: { row: 7, col: 1 }, to: { row: 6, col: 3 } },
      { from: { row: 6, col: 3 }, to: { row: 7, col: 1 } },
    ];
    let botCall = 0;
    requestLocalBotMoveMock.mockImplementation(async () => botKnightShuffle[botCall++ % botKnightShuffle.length]);

    renderBotGame();
    fireEvent.click(screen.getAllByTestId('start-game-button')[0]);

    const playerMoves = [
      [{ row: 0, col: 1 }, { row: 1, col: 3 }],
      [{ row: 1, col: 3 }, { row: 0, col: 1 }],
      [{ row: 0, col: 1 }, { row: 1, col: 3 }],
      [{ row: 1, col: 3 }, { row: 0, col: 1 }],
    ];

    for (const [from, to] of playerMoves) {
      await waitFor(() => {
        expect(boardPropsMock.mock.calls.at(-1)?.[0]?.isMyTurn).toBe(true);
      }, { timeout: 3000 });

      await act(async () => {
        boardPropsMock.mock.calls.at(-1)?.[0]?.onSquareClick(from);
      });
      await act(async () => {
        boardPropsMock.mock.calls.at(-1)?.[0]?.onSquareClick(to);
      });
    }

    await waitFor(() => {
      const [, request] = fetchMock.mock.calls.find(([url]) => url === '/api/games/bot') ?? [];
      const body = JSON.parse(String(request?.body ?? '{}'));
      expect(body).toMatchObject({
        result: 'draw',
        resultReason: 'threefold_repetition',
        moveCount: 8,
      });
    }, { timeout: 5000 });
  }, 20_000);

  it('uses the queued matchmaking clock when opened from bot fallback', () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false, gcTime: Infinity } },
    });
    render(
      <MemoryRouter initialEntries={['/bot?source=matchmaking_fallback&initial=300&increment=0']}>
        <QueryClientProvider client={queryClient}>
          <BotGame />
        </QueryClientProvider>
      </MemoryRouter>
    );

    fireEvent.click(screen.getAllByTestId('start-game-button')[0]);

    expect(clockPropsMock.mock.calls.some((call) => call[0]?.time === 300_000)).toBe(true);
  });
});
