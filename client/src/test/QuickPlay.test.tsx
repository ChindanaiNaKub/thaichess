import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { StrictMode, type ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import QuickPlay from '../components/QuickPlay';
import { I18nProvider } from '../lib/i18n';
import { preloadDetectedTranslations } from '../lib/i18nRuntime';
import type { AuthUser } from '../lib/auth';

const {
  navigateMock,
  connectSocketMock,
  socketMock,
  authState,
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
  authState: {
    user: {
      id: 'user-1',
      email: 'player@example.com',
      twoFactorEnabled: false,
      username: 'player_one',
      role: 'user' as const,
      fair_play_status: 'clear' as const,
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
    } as AuthUser | null,
  },
}));

function createUser(fairPlayStatus: AuthUser['fair_play_status'] = 'clear'): AuthUser {
  return {
    id: 'user-1',
    email: 'player@example.com',
    twoFactorEnabled: false,
    username: 'player_one',
    role: 'user',
    fair_play_status: fairPlayStatus,
    rated_restricted_at: fairPlayStatus === 'restricted' ? 1 : null,
    rated_restriction_note: fairPlayStatus === 'restricted' ? 'Restricted from rated play' : null,
    rating: 500,
    rated_games: 0,
    wins: 0,
    losses: 0,
    draws: 0,
    created_at: 0,
    updated_at: 0,
    last_login_at: null,
  };
}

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

vi.mock('../lib/auth', () => ({
  useAuth: () => authState,
}));

vi.mock('../components/Header', () => ({
  default: () => <div data-testid="header" />,
}));

function wrapper({ children }: { children: ReactNode }) {
  return (
    <MemoryRouter>
      <I18nProvider>{children}</I18nProvider>
    </MemoryRouter>
  );
}

function autostartWrapper({ children }: { children: ReactNode }) {
  return (
    <MemoryRouter initialEntries={['/quick-play?autostart=1']}>
      <I18nProvider>{children}</I18nProvider>
    </MemoryRouter>
  );
}

describe('QuickPlay', () => {
  beforeEach(async () => {
    await preloadDetectedTranslations();
    vi.useFakeTimers();
    navigateMock.mockReset();
    connectSocketMock.mockReset();
    socketMock.connected = false;
    socketMock.emit.mockReset();
    socketMock.on.mockReset();
    socketMock.off.mockReset();
    socketMock.once.mockReset();
    authState.user = createUser();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('does not emit cancel_matchmaking on unmount when no search was started', () => {
    socketMock.connected = true;

    const { unmount } = render(<QuickPlay />, { wrapper });

    unmount();

    expect(socketMock.emit).not.toHaveBeenCalledWith('cancel_matchmaking');
  });

  it('cancels matchmaking on unmount when a search is in progress', () => {
    socketMock.connected = true;

    const { unmount } = render(<QuickPlay />, { wrapper });

    const matchmakingStartedHandler = socketMock.on.mock.calls.find((call) => call[0] === 'matchmaking_started')?.[1];
    expect(matchmakingStartedHandler).toBeTypeOf('function');

    act(() => {
      matchmakingStartedHandler();
    });

    unmount();

    expect(socketMock.emit).toHaveBeenCalledWith('cancel_matchmaking');
  });

  it('still emits find_game after a StrictMode remount when the socket connects late', () => {
    socketMock.connected = false;

    render(
      <StrictMode>
        <QuickPlay />
      </StrictMode>,
      { wrapper: autostartWrapper },
    );

    const connectHandlers = socketMock.on.mock.calls
      .filter((call) => call[0] === 'connect')
      .map((call) => call[1]);
    expect(connectHandlers.length).toBeGreaterThan(0);
    const connectHandler = connectHandlers[connectHandlers.length - 1];

    act(() => {
      socketMock.connected = true;
      connectHandler();
    });

    expect(socketMock.emit).toHaveBeenCalledWith('find_game', {
      timeControl: { initial: 300, increment: 0 },
    });
  });

  it('emits find_game via the persistent connect handler and stops after cancel', () => {
    render(<QuickPlay />, { wrapper });

    fireEvent.click(screen.getByRole('button', { name: /find opponent/i }));

    const connectHandler = socketMock.on.mock.calls.find((call) => call[0] === 'connect')?.[1];
    expect(connectSocketMock).toHaveBeenCalled();
    expect(connectHandler).toBeTypeOf('function');

    act(() => {
      socketMock.connected = true;
      connectHandler();
    });
    expect(socketMock.emit).toHaveBeenCalledWith('find_game', {
      timeControl: { initial: 300, increment: 0 },
    });

    const matchmakingStartedHandler = socketMock.on.mock.calls.find((call) => call[0] === 'matchmaking_started')?.[1];
    act(() => {
      matchmakingStartedHandler();
    });

    fireEvent.click(screen.getByRole('button', { name: /cancel/i }));
    expect(socketMock.emit).toHaveBeenCalledWith('cancel_matchmaking');

    socketMock.emit.mockClear();
    act(() => {
      connectHandler();
    });
    expect(socketMock.emit).not.toHaveBeenCalled();
  });

  it('emits find_game immediately when already connected and ignores duplicate requests while pending', () => {
    socketMock.connected = true;

    render(<QuickPlay />, { wrapper });

    fireEvent.click(screen.getByRole('button', { name: /find opponent/i }));
    fireEvent.click(screen.getByRole('button', { name: /sending/i }));

    expect(connectSocketMock).toHaveBeenCalledTimes(2);
    expect(socketMock.emit).toHaveBeenCalledTimes(1);
    expect(socketMock.emit).toHaveBeenCalledWith('find_game', {
      timeControl: { initial: 300, increment: 0 },
    });
  });

  it('shows rated disabled copy for restricted accounts', () => {
    authState.user = createUser('restricted');

    render(<QuickPlay />, { wrapper });

    expect(screen.getByText('Rated Disabled')).toBeInTheDocument();
    expect(screen.getByText('This account can still quick-play casually, but rated pairings are disabled.')).toBeInTheDocument();
  });

  it('shows queue and timer while searching, then navigates when a match is found', async () => {
    render(<QuickPlay />, { wrapper });

    fireEvent.click(screen.getByRole('button', { name: /find opponent/i }));

    const matchmakingStartedHandler = socketMock.on.mock.calls.find((call) => call[0] === 'matchmaking_started')?.[1];
    const queueStatusHandler = socketMock.on.mock.calls.find((call) => call[0] === 'queue_status')?.[1];
    const matchFoundHandler = socketMock.on.mock.calls.find((call) => call[0] === 'matchmaking_found')?.[1];

    act(() => {
      matchmakingStartedHandler();
      queueStatusHandler({ playersInQueue: 7 });
    });

    expect(screen.getByText('Finding opponent...')).toBeInTheDocument();
    expect(screen.getByText('6 more waiting for a game')).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(3000);
    });

    expect(screen.getByText('Searching for 3s')).toBeInTheDocument();

    act(() => {
      matchFoundHandler({ gameId: 'matched-room', color: 'black' });
    });

    expect(navigateMock).toHaveBeenCalledWith('/game/matched-room');

    expect(screen.queryByText('Finding opponent...')).not.toBeInTheDocument();
  });

  it('shows live online count and waiting players per time control in the lobby', () => {
    render(<QuickPlay />, { wrapper });

    const lobbyStatusHandler = socketMock.on.mock.calls.find((call) => call[0] === 'lobby_status')?.[1];

    expect(screen.queryByTestId('lobby-online-status')).not.toBeInTheDocument();

    act(() => {
      lobbyStatusHandler({
        onlinePlayers: 4,
        waiting: [{ initial: 300, increment: 0, count: 2 }],
      });
    });

    expect(screen.getByTestId('lobby-online-status')).toHaveTextContent('4 online');
    expect(screen.getByText('2 waiting')).toBeInTheDocument();

    act(() => {
      lobbyStatusHandler({ onlinePlayers: 1, waiting: [] });
    });

    expect(screen.getByTestId('lobby-online-status')).toHaveTextContent(
      'No one else is online right now',
    );
    expect(screen.queryByText('2 waiting')).not.toBeInTheDocument();
    expect(screen.getByTestId('quick-play-alternatives')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /play bot now/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /challenge a friend by link/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /try the daily puzzle/i })).toBeInTheDocument();
  });

  it('offers an honest bot fallback after 25 seconds of searching', () => {
    socketMock.connected = true;

    render(<QuickPlay />, { wrapper });

    fireEvent.click(screen.getByRole('button', { name: /find opponent/i }));

    const matchmakingStartedHandler = socketMock.on.mock.calls.find((call) => call[0] === 'matchmaking_started')?.[1];
    act(() => {
      matchmakingStartedHandler();
    });

    expect(screen.queryByRole('button', { name: /play bot now/i })).not.toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(24_000);
    });
    expect(screen.queryByRole('button', { name: /play bot now/i })).not.toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(1_000);
    });

    expect(screen.getByText('No opponent yet')).toBeInTheDocument();
    expect(screen.getByText('No opponent yet. Play a bot, challenge a friend, try the daily puzzle, or keep searching.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /play bot now/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /challenge a friend by link/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /try the daily puzzle/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /keep searching/i })).toBeInTheDocument();
  });

  it('cancels matchmaking and navigates to bot play when the fallback is chosen', () => {
    socketMock.connected = true;

    render(<QuickPlay />, { wrapper });

    fireEvent.click(screen.getByRole('button', { name: /find opponent/i }));

    const matchmakingStartedHandler = socketMock.on.mock.calls.find((call) => call[0] === 'matchmaking_started')?.[1];
    act(() => {
      matchmakingStartedHandler();
    });

    act(() => {
      vi.advanceTimersByTime(25_000);
    });

    fireEvent.click(screen.getByRole('button', { name: /play bot now/i }));

    expect(socketMock.emit).toHaveBeenCalledWith('cancel_matchmaking');
    expect(navigateMock).toHaveBeenCalledWith('/bot?source=matchmaking_fallback&start=1&initial=300&increment=0');
  });

  it('keeps matchmaking active when the user chooses to keep searching', () => {
    socketMock.connected = true;

    render(<QuickPlay />, { wrapper });

    fireEvent.click(screen.getByRole('button', { name: /find opponent/i }));

    const matchmakingStartedHandler = socketMock.on.mock.calls.find((call) => call[0] === 'matchmaking_started')?.[1];
    act(() => {
      matchmakingStartedHandler();
    });
    socketMock.emit.mockClear();

    act(() => {
      vi.advanceTimersByTime(25_000);
    });

    fireEvent.click(screen.getByRole('button', { name: /keep searching/i }));

    expect(socketMock.emit).not.toHaveBeenCalledWith('cancel_matchmaking');
    expect(screen.queryByText('No opponent yet')).not.toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(2_000);
    });

    expect(screen.getByText('Searching for 27s')).toBeInTheDocument();
  });

  it('uses measured Makruk copy that does not promise instant human pairing', () => {
    render(<QuickPlay />, { wrapper });

    expect(screen.getByTestId('quick-play-makruk-mark')).toBeInTheDocument();
    expect(screen.getByTestId('quick-play-lobby')).toBeInTheDocument();
    expect(screen.getByText('Find a human Makruk game. If nobody is around, switch to a bot without waiting.')).toBeInTheDocument();
    expect(screen.queryByText(/find an opponent instantly/i)).not.toBeInTheDocument();
  });

  it('recovers from matchmaking errors and lets the user return home', () => {
    render(<QuickPlay />, { wrapper });

    fireEvent.click(screen.getByRole('button', { name: /find opponent/i }));

    const errorHandler = socketMock.on.mock.calls.find((call) => call[0] === 'error')?.[1];

    act(() => {
      errorHandler({ message: 'No servers available.' });
    });

    expect(screen.getByText('Unable to start quick play right now.')).toBeInTheDocument();
    expect(screen.queryByText('No servers available.')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /find opponent/i })).toBeEnabled();

    fireEvent.click(screen.getByRole('button', { name: /back to home/i }));
    expect(navigateMock).toHaveBeenCalledWith('/');
  });

  it('clears Sending state when the socket fails to connect', () => {
    render(<QuickPlay />, { wrapper });

    fireEvent.click(screen.getByRole('button', { name: /find opponent/i }));
    expect(screen.getByRole('button', { name: /sending/i })).toBeDisabled();

    const connectErrorHandler = socketMock.on.mock.calls.find((call) => call[0] === 'connect_error')?.[1];
    expect(connectErrorHandler).toBeTypeOf('function');

    act(() => {
      connectErrorHandler();
    });

    expect(screen.getByRole('button', { name: /find opponent/i })).toBeEnabled();
    expect(screen.getByText('Unable to start quick play right now.')).toBeInTheDocument();
  });

  it('allows changing the time preset before searching', () => {
    socketMock.connected = true;

    render(<QuickPlay />, { wrapper });

    fireEvent.click(screen.getByRole('button', { name: /more times/i }));
    expect(screen.getByRole('button', { name: /fewer times/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: /^Rapid/i }));
    fireEvent.click(screen.getByRole('button', { name: /10\+5/i }));
    fireEvent.click(screen.getByRole('button', { name: /find opponent/i }));

    expect(socketMock.emit).toHaveBeenCalledWith('find_game', {
      timeControl: { initial: 600, increment: 5 },
    });
  });

  it('autostarts 5+0 matchmaking when opened with autostart=1', () => {
    socketMock.connected = true;

    render(<QuickPlay />, { wrapper: autostartWrapper });

    expect(connectSocketMock).toHaveBeenCalled();
    expect(socketMock.emit).toHaveBeenCalledWith('find_game', {
      timeControl: { initial: 300, increment: 0 },
    });
  });

  it('shows rated availability for signed-in users and casual-only for anonymous users', () => {
    const { rerender } = render(<QuickPlay />, { wrapper });

    expect(screen.getByText('Rated Available')).toBeInTheDocument();
    expect(screen.getByText('Rated if your opponent is also signed in.')).toBeInTheDocument();

    authState.user = null;
    rerender(<QuickPlay />);

    expect(screen.getByText('Casual Only')).toBeInTheDocument();
    expect(screen.getByText('Sign in to unlock rated games.')).toBeInTheDocument();
  });

  it('expands more times as pace chips plus one pace of clocks', () => {
    render(<QuickPlay />, { wrapper });

    fireEvent.click(screen.getByRole('button', { name: 'More times' }));

    const blitzTab = screen.getByRole('tab', { name: /^Blitz/i });
    expect(blitzTab).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('5+0')).toBeInTheDocument();
    expect(screen.getByText('3+2')).toBeInTheDocument();
    expect(screen.queryByText('1+0')).not.toBeInTheDocument();
    expect(screen.queryByText('30+0')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /^Classical/i }));

    expect(screen.getByRole('tab', { name: /^Classical/i })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: /^Blitz/i })).toHaveAttribute('aria-selected', 'false');
    expect(screen.getByText('30+0')).toBeInTheDocument();
    expect(screen.getByText('15+10')).toBeInTheDocument();
    expect(screen.queryByText('5+0')).not.toBeInTheDocument();
    expect(screen.queryByText('1+0')).not.toBeInTheDocument();
  });

  it('lands in a bot game on the first tap when nobody else is online', () => {
    socketMock.connected = true;

    render(<QuickPlay />, { wrapper });

    const lobbyStatusHandler = socketMock.on.mock.calls.find((call) => call[0] === 'lobby_status')?.[1];
    act(() => {
      lobbyStatusHandler({ onlinePlayers: 1, waiting: [] });
    });

    fireEvent.click(screen.getByRole('button', { name: /find opponent/i }));

    expect(navigateMock).toHaveBeenCalledWith('/bot?source=matchmaking_fallback&start=1&initial=300&increment=0');
    expect(socketMock.emit).not.toHaveBeenCalledWith('find_game', expect.anything());
  });

  it('auto-starts a bot game when matchmaking finds nobody', () => {
    socketMock.connected = true;

    render(<QuickPlay />, { wrapper });

    fireEvent.click(screen.getByRole('button', { name: /find opponent/i }));
    const matchmakingStartedHandler = socketMock.on.mock.calls.find((call) => call[0] === 'matchmaking_started')?.[1];
    act(() => {
      matchmakingStartedHandler();
    });

    act(() => {
      vi.advanceTimersByTime(35_000);
    });

    expect(navigateMock).toHaveBeenCalledWith('/bot?source=matchmaking_fallback&start=1&initial=300&increment=0');
  });
});
