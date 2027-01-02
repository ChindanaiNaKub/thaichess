import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createInitialGameState } from '@shared/engine';
import type { Board, ClientGameState, LastMove, Move, PieceColor } from '@shared/types';
import GamePage from '../components/GamePage';

const {
  navigateMock,
  connectSocketMock,
  requestPositionAnalysisMock,
  playMoveSoundMock,
  playCaptureSoundMock,
  playCheckSoundMock,
  playGameOverSoundMock,
  playGameStartSoundMock,
  playLocalMoveSoundMock,
  getLegalMovesMock,
  interactionState,
  boardPropsMock,
  clockPropsMock,
  moveHistoryPropsMock,
  gameOverModalPropsMock,
  gameOverPanelPropsMock,
  pieceGuidePropsMock,
  socketMock,
  pieceStyleState,
  showToastMock,
} = vi.hoisted(() => ({
  navigateMock: vi.fn(),
  connectSocketMock: vi.fn(),
  requestPositionAnalysisMock: vi.fn(),
  playMoveSoundMock: vi.fn(),
  playCaptureSoundMock: vi.fn(),
  playCheckSoundMock: vi.fn(),
  playGameOverSoundMock: vi.fn(),
  playGameStartSoundMock: vi.fn(),
  playLocalMoveSoundMock: vi.fn(),
  getLegalMovesMock: vi.fn(),
  interactionState: {
    selectedSquare: null,
    legalMoves: [],
    premove: null as { from: { row: number; col: number }; to: { row: number; col: number } } | null,
    handleSquareClick: vi.fn(),
    handlePieceDrop: vi.fn(),
    cancelPremove: vi.fn(),
    clearSelection: vi.fn(),
  },
  boardPropsMock: vi.fn(),
  clockPropsMock: vi.fn(),
  moveHistoryPropsMock: vi.fn(),
  gameOverModalPropsMock: vi.fn(),
  gameOverPanelPropsMock: vi.fn(),
  pieceGuidePropsMock: vi.fn(),
  socketMock: {
    connected: false,
    emit: vi.fn(),
    on: vi.fn(),
    off: vi.fn(),
  },
  pieceStyleState: {
    pieceStyle: 'classic',
    setPieceStyle: vi.fn(),
  },
  showToastMock: vi.fn(),
}));

type EventHandler = (...args: unknown[]) => void;

const listeners = new Map<string, Set<EventHandler>>();

function addListener(event: string, handler: EventHandler) {
  const handlers = listeners.get(event) ?? new Set<EventHandler>();
  handlers.add(handler);
  listeners.set(event, handlers);
}

function removeListener(event: string, handler: EventHandler) {
  listeners.get(event)?.delete(handler);
}

function emitSocketEvent(event: string, payload?: unknown) {
  listeners.get(event)?.forEach((handler) => handler(payload));
}

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');

  return {
    ...actual,
    useNavigate: () => navigateMock,
  };
});

vi.mock('@shared/engine', async () => {
  const actual = await vi.importActual<typeof import('@shared/engine')>('@shared/engine');

  return {
    ...actual,
    getLegalMoves: (...args: Parameters<typeof actual.getLegalMoves>) => getLegalMovesMock(...args),
  };
});

vi.mock('../lib/socket', () => ({
  socket: socketMock,
  connectSocket: connectSocketMock,
}));

vi.mock('../lib/analysis', () => ({
  requestPositionAnalysis: (...args: unknown[]) => requestPositionAnalysisMock(...args),
}));

vi.mock('../lib/sounds', () => ({
  playMoveSound: playMoveSoundMock,
  playCaptureSound: playCaptureSoundMock,
  playCheckSound: playCheckSoundMock,
  playGameOverSound: playGameOverSoundMock,
  playGameStartSound: playGameStartSoundMock,
  playMoveOutcomeSound: (state: { isCheck?: boolean; isCheckmate?: boolean }, move: { captured?: unknown; promoted?: boolean }) => {
    if (state.isCheckmate) playGameOverSoundMock();
    else if (state.isCheck) playCheckSoundMock();
    else if (move.captured) playCaptureSoundMock();
    else playMoveSoundMock();
  },
  playLocalMoveSound: playLocalMoveSoundMock,
}));

vi.mock('../lib/toast', () => ({
  useToast: () => ({
    showToast: showToastMock,
  }),
}));

vi.mock('../lib/i18n', () => ({
  useCurrentLanguage: () => 'en',
  useTranslation: () => ({
    t: (key: string, params?: Record<string, unknown>) => {
      if (!params) return key;
      return `${key}:${JSON.stringify(params)}`;
    },
  }),
}));

vi.mock('../lib/auth', () => ({
  useAuth: () => ({
    user: null,
  }),
}));

vi.mock('../lib/pieceStyle', async () => {
  const actual = await vi.importActual<typeof import('../lib/pieceStyle')>('../lib/pieceStyle');

  return {
    ...actual,
    usePieceStyle: () => pieceStyleState,
  };
});

vi.mock('../hooks/useGameInteraction', () => ({
  useGameInteraction: () => interactionState,
}));

vi.mock('../components/BoardErrorBoundary', () => ({
  BoardErrorBoundary: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

vi.mock('../components/Board', () => ({
  default: (props: {
    disabled?: boolean;
    isCheck?: boolean;
    onArrowsChange?: (arrows: Array<{ from: { row: number; col: number }; to: { row: number; col: number } }>) => void;
  }) => {
    boardPropsMock(props);
    return (
      <div data-testid="board">
        <span data-testid="board-disabled">{String(props.disabled)}</span>
        <span data-testid="board-is-check">{String(props.isCheck)}</span>
        <button onClick={() => props.onArrowsChange?.([{ from: { row: 0, col: 0 }, to: { row: 1, col: 1 } }])}>
          set arrows
        </button>
      </div>
    );
  },
}));

vi.mock('../components/Clock', () => ({
  default: (props: { playerName?: string; rating?: number }) => {
    clockPropsMock(props);
    return (
      <div data-testid="clock">
        {props.playerName}
        {typeof props.rating === 'number' ? ` (${props.rating})` : ''}
      </div>
    );
  },
}));

vi.mock('../components/MoveHistory', () => ({
  default: (props: { onMoveClick?: (index: number) => void }) => {
    moveHistoryPropsMock(props);
    return (
      <div data-testid="move-history">
        <button onClick={() => props.onMoveClick?.(0)}>jump-first-move</button>
      </div>
    );
  },
}));

vi.mock('../components/GameOverModal', () => ({
  default: (props: { onClose: () => void; onRematch: () => void; onNewGame: () => void; onAnalyze?: () => void }) => {
    gameOverModalPropsMock(props);
    return (
      <div data-testid="game-over-modal">
        <button onClick={props.onClose}>close-modal</button>
        <button onClick={props.onRematch}>modal-rematch</button>
        <button onClick={props.onNewGame}>modal-new-game</button>
        {props.onAnalyze && <button onClick={props.onAnalyze}>modal-analyze</button>}
      </div>
    );
  },
}));

vi.mock('../components/GameOverPanel', () => ({
  default: (props: { onRematch: () => void; onNewGame: () => void; onAnalyze?: () => void }) => {
    gameOverPanelPropsMock(props);
    return (
      <div data-testid="game-over-panel">
        <button onClick={props.onRematch}>panel-rematch</button>
        <button onClick={props.onNewGame}>panel-new-game</button>
        {props.onAnalyze && <button onClick={props.onAnalyze}>panel-analyze</button>}
      </div>
    );
  },
}));

vi.mock('../components/PieceGuide', () => ({
  default: (props: { show?: boolean }) => {
    pieceGuidePropsMock(props);
    return props.show ? <div data-testid="piece-guide">piece-guide-open</div> : null;
  },
}));

vi.mock('../components/ConnectionStatus', () => ({
  default: () => null,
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
      <QueryClientProvider client={queryClient}>
        {children}
      </QueryClientProvider>
    );
  };
}

function renderGamePage(initialRoute = '/game/reconnect-room') {
  const Wrapper = createWrapper();
  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <Routes>
        <Route path="/game/:gameId" element={<GamePage />} />
      </Routes>
    </MemoryRouter>,
    { wrapper: Wrapper }
  );
}

function makeGameState(overrides: Partial<ClientGameState> = {}): ClientGameState {
  const base = createInitialGameState(300_000, 300_000);
  return {
    ...base,
    gameId: 'room-123',
    gameMode: 'private',
    rated: false,
    status: 'playing',
    playerColor: 'white',
    whitePlayerName: 'White Player',
    blackPlayerName: 'Black Player',
    whiteRating: null,
    blackRating: null,
    whitePresence: {
      status: 'active',
      latencyMs: 42,
      lastSeenAt: 1_000,
    },
    blackPresence: {
      status: 'active',
      latencyMs: 58,
      lastSeenAt: 1_000,
    },
    moveHistory: [],
    gameOver: false,
    winner: null,
    drawOffer: null,
    isCheck: false,
    counting: null,
    ...overrides,
  };
}

function joinPayload(overrides: Partial<ClientGameState> = {}, color: PieceColor = 'white') {
  return {
    color,
    gameState: makeGameState(overrides),
  };
}

function getLatestClockProps(playerName: string) {
  return [...clockPropsMock.mock.calls]
    .map(([props]) => props)
    .reverse()
    .find((props) => props.playerName === playerName);
}

describe('GamePage', () => {
  beforeEach(() => {
    listeners.clear();
    navigateMock.mockReset();
    connectSocketMock.mockReset();
    requestPositionAnalysisMock.mockReset();
    playMoveSoundMock.mockReset();
    playCaptureSoundMock.mockReset();
    playCheckSoundMock.mockReset();
    playGameOverSoundMock.mockReset();
    playGameStartSoundMock.mockReset();
    playLocalMoveSoundMock.mockReset();
    getLegalMovesMock.mockReset();
    boardPropsMock.mockReset();
    clockPropsMock.mockReset();
    moveHistoryPropsMock.mockReset();
    gameOverModalPropsMock.mockReset();
    gameOverPanelPropsMock.mockReset();
    pieceGuidePropsMock.mockReset();
    showToastMock.mockReset();
    interactionState.selectedSquare = null;
    interactionState.legalMoves = [];
    interactionState.premove = null;
    interactionState.handleSquareClick.mockReset();
    interactionState.handlePieceDrop.mockReset();
    interactionState.cancelPremove.mockReset();
    interactionState.clearSelection.mockReset();
    socketMock.connected = false;
    socketMock.emit.mockReset();
    pieceStyleState.pieceStyle = 'classic';
    pieceStyleState.setPieceStyle.mockReset();
    socketMock.on.mockImplementation((event: string, handler: EventHandler) => {
      addListener(event, handler);
      return socketMock;
    });
    socketMock.off.mockImplementation((event: string, handler: EventHandler) => {
      removeListener(event, handler);
      return socketMock;
    });
    getLegalMovesMock.mockReturnValue([]);
    requestPositionAnalysisMock.mockResolvedValue({
      evaluation: 0,
      bestMove: null,
      principalVariation: [],
      stats: {
        source: 'local',
        depth: 1,
      },
    });
    vi.stubGlobal('confirm', vi.fn(() => true));
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: vi.fn().mockResolvedValue(undefined),
      },
    });
  });

  it('rejoins the game after a disconnect and reconnect', async () => {
    renderGamePage();

    await act(async () => {
      emitSocketEvent('connect');
    });

    expect(connectSocketMock).toHaveBeenCalledTimes(1);
    expect(socketMock.emit).toHaveBeenCalledTimes(1);
    expect(socketMock.emit).toHaveBeenLastCalledWith('join_game', { gameId: 'reconnect-room' });

    await act(async () => {
      emitSocketEvent('disconnect');
      emitSocketEvent('connect');
    });

    expect(socketMock.emit).toHaveBeenCalledTimes(2);
    expect(socketMock.emit).toHaveBeenLastCalledWith('join_game', { gameId: 'reconnect-room' });
  });

  it('joins immediately on mount when the socket is already connected', () => {
    socketMock.connected = true;

    renderGamePage('/game/connected-room');

    expect(connectSocketMock).toHaveBeenCalledTimes(1);
    expect(socketMock.emit).toHaveBeenCalledWith('join_game', { gameId: 'connected-room' });
  });

  it('shows the opponent username from game state when available', async () => {
    renderGamePage('/game/names-room');

    await act(async () => {
      emitSocketEvent('game_joined', joinPayload({
        whitePlayerName: 'MifiAndPrab',
        blackPlayerName: 'RivalPlayer',
      }));
    });

    expect(screen.getByText('MifiAndPrab')).toBeInTheDocument();
    expect(screen.getByText('RivalPlayer')).toBeInTheDocument();
    expect(screen.queryByText('game.opponent')).not.toBeInTheDocument();
  });

  it('shows live player ratings from the joined game state', async () => {
    renderGamePage('/game/rated-room');

    await act(async () => {
      emitSocketEvent('game_joined', joinPayload({
        whitePlayerName: 'MifiAndPrab',
        blackPlayerName: 'RivalPlayer',
        whiteRating: 1612,
        blackRating: 1588,
      }));
    });

    expect(screen.getByText('MifiAndPrab (1612)')).toBeInTheDocument();
    expect(screen.getByText('RivalPlayer (1588)')).toBeInTheDocument();
  });

  it('keeps countdown timers enabled for online human games', async () => {
    renderGamePage('/game/timers-room');

    await act(async () => {
      emitSocketEvent('game_joined', joinPayload({
        whitePlayerName: 'MifiAndPrab',
        blackPlayerName: 'RivalPlayer',
      }));
    });

    expect(getLatestClockProps('MifiAndPrab')).not.toHaveProperty('showTimer', false);
    expect(getLatestClockProps('RivalPlayer')).not.toHaveProperty('showTimer', false);
  });

  it('renders waiting-room state, copies the invite link, and plays the start sound on transition to playing', async () => {
    renderGamePage('/game/waiting-room');

    await act(async () => {
      emitSocketEvent('game_joined', joinPayload({ status: 'waiting', whiteRating: 1720 }));
    });

    expect(screen.getByText('game.waiting_title')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'game.copy' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'game.open_spectator' })).toHaveAttribute('href', '/spectate/waiting-room');
    expect(screen.getByText('leaderboard.col_rating 1720')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'game.copy' }));

    await waitFor(() => {
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith(window.location.href);
    });

    await act(async () => {
      emitSocketEvent('game_state', makeGameState({ status: 'playing' }));
    });

    expect(playGameStartSoundMock).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('game.waiting_title')).not.toBeInTheDocument();
    expect(screen.getByTestId('board')).toBeInTheDocument();
  });

  it('leaves a waiting private room when returning home', async () => {
    renderGamePage('/game/waiting-room');

    await act(async () => {
      emitSocketEvent('game_joined', joinPayload({ gameId: 'waiting-room', status: 'waiting' }));
    });

    fireEvent.click(screen.getByRole('button', { name: 'common.back_home' }));

    expect(socketMock.emit).toHaveBeenCalledWith('leave_game', { gameId: 'waiting-room' });
    expect(navigateMock).toHaveBeenCalledWith('/');
  });

  it('leaves a waiting private room when switching to bot play', async () => {
    renderGamePage('/game/waiting-room');

    await act(async () => {
      emitSocketEvent('game_joined', joinPayload({ gameId: 'waiting-room', status: 'waiting' }));
    });

    fireEvent.click(screen.getByRole('button', { name: 'game.waiting_play_bot' }));

    expect(socketMock.emit).toHaveBeenCalledWith('leave_game', { gameId: 'waiting-room' });
    expect(navigateMock).toHaveBeenCalledWith('/bot');
  });

  it('handles move sounds, draw flow, and active controls during play', async () => {
    renderGamePage('/game/live-room');

    await act(async () => {
      emitSocketEvent('game_joined', joinPayload({
        counting: {
          active: false,
          type: 'board_honor',
          countingColor: 'white',
          strongerColor: 'black',
          currentCount: 0,
          limit: 64,
          finalAttackPending: false,
        },
      }));
    });

    fireEvent.click(screen.getByRole('button', { name: 'set arrows' }));

    await act(async () => {
      const stateLastMove: LastMove = {
        from: { row: 6, col: 4 },
        to: { row: 5, col: 4 },
        movedPiece: { type: 'P', color: 'white' },
        capturedPiece: null,
        promotion: null,
      };
      emitSocketEvent('move_made', {
        move: { from: { row: 6, col: 4 }, to: { row: 5, col: 4 }, captured: false },
        gameState: makeGameState({
          moveHistory: [{ from: { row: 6, col: 4 }, to: { row: 5, col: 4 } } as Move],
          lastMove: stateLastMove,
        }),
      });
    });

    expect(playMoveSoundMock).toHaveBeenCalledTimes(1);
    expect(interactionState.clearSelection).toHaveBeenCalledTimes(1);
    expect(boardPropsMock.mock.lastCall?.[0].arrows).toEqual([]);
    expect(boardPropsMock.mock.lastCall?.[0].lastMove).toMatchObject({
      from: { row: 6, col: 4 },
      to: { row: 5, col: 4 },
      movedPiece: { type: 'P', color: 'white' },
    });

    await act(async () => {
      emitSocketEvent('move_made', {
        move: { from: { row: 1, col: 4 }, to: { row: 2, col: 4 }, captured: true },
        gameState: makeGameState({
          moveHistory: [{
            from: { row: 1, col: 4 },
            to: { row: 2, col: 4 },
            captured: { type: 'P', color: 'white' },
          } as Move],
        }),
      });
    });
    expect(playCaptureSoundMock).toHaveBeenCalledTimes(1);

    await act(async () => {
      emitSocketEvent('move_made', {
        move: { from: { row: 0, col: 4 }, to: { row: 1, col: 4 }, captured: false },
        gameState: makeGameState({ isCheck: true }),
      });
    });
    expect(playCheckSoundMock).toHaveBeenCalledTimes(1);

    await act(async () => {
      emitSocketEvent('draw_offered');
      emitSocketEvent('opponent_disconnected');
    });

    expect(screen.getByText('game.draw_offer_received')).toBeInTheDocument();
    expect(screen.getByText('game.opponent_dc')).toBeInTheDocument();

    const accept = screen.getByRole('button', { name: 'game.accept' });
    fireEvent.click(accept);
    expect(socketMock.emit).toHaveBeenCalledWith('respond_draw', { accept: true });

    expect(screen.getByTestId('game-mobile-actions')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'game.offer_draw' }));
    expect(socketMock.emit).not.toHaveBeenCalledWith('offer_draw');
    fireEvent.click(screen.getByRole('button', { name: 'game.offer_draw_confirm_action' }));
    expect(socketMock.emit).toHaveBeenCalledWith('offer_draw');

    fireEvent.click(screen.getByRole('button', { name: 'game.resign' }));
    fireEvent.click(screen.getByRole('button', { name: 'game.resign_confirm_action' }));
    expect(socketMock.emit).toHaveBeenCalledWith('resign');
  });

  it('leaves the sound echo of our own move to the moment it is played, and still sounds the opponent move', async () => {
    renderGamePage('/game/live-room');

    await act(async () => {
      emitSocketEvent('game_joined', joinPayload());
    });

    await act(async () => {
      emitSocketEvent('move_made', {
        move: {
          from: { row: 6, col: 4 },
          to: { row: 5, col: 4 },
          movedPiece: { type: 'P', color: 'white' },
          captured: null,
        },
        gameState: makeGameState(),
      });
    });
    expect(playMoveSoundMock).not.toHaveBeenCalled();

    await act(async () => {
      emitSocketEvent('move_made', {
        move: {
          from: { row: 1, col: 4 },
          to: { row: 2, col: 4 },
          movedPiece: { type: 'P', color: 'black' },
          captured: null,
        },
        gameState: makeGameState(),
      });
    });
    expect(playMoveSoundMock).toHaveBeenCalledTimes(1);
  });

  it('restores a pending draw offer banner after reconnect without echoing our own offer', async () => {
    renderGamePage('/game/draw-reconnect');

    await act(async () => {
      emitSocketEvent('game_joined', joinPayload({ drawOffer: 'black' }, 'white'));
    });

    expect(screen.getByTestId('draw-offer-banner')).toBeInTheDocument();

    act(() => {
      emitSocketEvent('game_state', makeGameState({ drawOffer: null }));
    });

    expect(screen.queryByTestId('draw-offer-banner')).not.toBeInTheDocument();

    act(() => {
      emitSocketEvent('game_state', makeGameState({ drawOffer: 'white' }));
    });

    expect(screen.queryByTestId('draw-offer-banner')).not.toBeInTheDocument();
  });

  it('clears a pending rematch offer and shows an opponent-left notice when the opponent disconnects', async () => {
    renderGamePage('/game/rematch-disconnect');

    await act(async () => {
      emitSocketEvent('game_joined', joinPayload({}, 'white'));
    });

    await act(async () => {
      emitSocketEvent('game_over', {
        reason: 'resignation',
        winner: 'white',
        ratingChange: null,
        gameState: makeGameState({
          status: 'finished',
          gameOver: true,
          winner: 'white',
          resultReason: 'resignation',
        }),
      });
    });

    fireEvent.click(screen.getByRole('button', { name: 'modal-rematch' }));
    expect(gameOverModalPropsMock.mock.lastCall?.[0].rematchDisabled).toBe(true);

    act(() => {
      emitSocketEvent('opponent_disconnected');
    });

    expect(gameOverModalPropsMock.mock.lastCall?.[0].rematchDisabled).toBe(true);
    expect(gameOverModalPropsMock.mock.lastCall?.[0].rematchNotice).toBe('gameover.rematch_opponent_left');
  });

  it('updates clocks, clears banners, and supports both counting actions', async () => {
    renderGamePage('/game/counting-room');

    await act(async () => {
      emitSocketEvent('game_joined', joinPayload({
        counting: {
          active: false,
          type: 'board_honor',
          countingColor: 'white',
          strongerColor: 'black',
          currentCount: 0,
          limit: 64,
          finalAttackPending: false,
        },
      }));
    });

    expect(screen.getByTestId('counting-board-strip')).toBeInTheDocument();
    expect(screen.queryByTestId('game-mobile-actions')).not.toBeInTheDocument();
    expect(screen.getByTestId('counting-start-consequence')).toBeInTheDocument();
    expect(screen.queryByTestId('counting-board-strip-details-toggle')).not.toBeInTheDocument();
    expect(screen.queryByTestId('counting-board-strip-exits')).not.toBeInTheDocument();
    expect(screen.queryByTestId('counting-board-strip-leave-toggle')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'game.counting_what' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'game.counting_start' }));
    expect(socketMock.emit).toHaveBeenCalledWith('start_counting');

    await act(async () => {
      emitSocketEvent('clock_update', { whiteTime: 111_000, blackTime: 222_000 });
      emitSocketEvent('draw_offered');
      emitSocketEvent('opponent_disconnected');
      emitSocketEvent('draw_declined');
      emitSocketEvent('opponent_reconnected');
      emitSocketEvent('game_state', makeGameState({
        whiteTime: 111_000,
        blackTime: 222_000,
        counting: {
          active: true,
          type: 'board_honor',
          countingColor: 'white',
          strongerColor: 'black',
          currentCount: 5,
          limit: 64,
          finalAttackPending: false,
        },
      }));
    });

    fireEvent.click(screen.getByRole('button', { name: 'game.counting_what' }));
    expect(screen.getByText('game.counting_explain')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'game.counting_learn_more' })).toHaveAttribute(
      'href',
      '/how-to-play-makruk',
    );
    fireEvent.click(screen.getByRole('button', { name: 'game.counting_what_hide' }));
    expect(screen.queryByText('game.counting_explain')).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId('counting-board-strip-leave-toggle'));
    expect(screen.getByTestId('counting-board-strip-exits')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'game.offer_draw' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'game.resign' })).toBeInTheDocument();

    expect(screen.queryByText('game.draw_offer_received')).not.toBeInTheDocument();
    expect(screen.queryByText('game.opponent_dc')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'game.counting_stop' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'game.counting_stop' }));
    expect(socketMock.emit).toHaveBeenCalledWith('stop_counting');
    expect(boardPropsMock.mock.lastCall?.[0].isMyTurn).toBe(true);
  });

  it('offers the special board-honor request under five minutes with frozen Bia', async () => {
    renderGamePage('/game/special-count-room');

    const base = makeGameState();
    const board: Board = base.board.map((row) => row.map(() => null));
    board[0][0] = { type: 'K', color: 'white' };
    board[2][0] = { type: 'P', color: 'white' };
    board[3][0] = { type: 'P', color: 'black' };
    board[7][7] = { type: 'K', color: 'black' };

    await act(async () => {
      emitSocketEvent('game_joined', joinPayload({
        board,
        turn: 'white',
        counting: null,
        whiteTime: 299_000,
        blackTime: 300_000,
        rulesProfile: 'federation-2569',
      }));
    });

    expect(screen.getByTestId('counting-board-strip')).toBeInTheDocument();
    expect(screen.getByText('game.counting_special_available')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'game.counting_start' }));
    expect(socketMock.emit).toHaveBeenCalledWith('start_counting');
  });

  it('auto-executes a legal premove when the turn changes and allows manual premove cancellation', async () => {
    getLegalMovesMock.mockReturnValue([{ row: 5, col: 4 }]);
    interactionState.premove = { from: { row: 6, col: 4 }, to: { row: 5, col: 4 } };

    renderGamePage('/game/premove-room');

    const state = makeGameState();
    const board = state.board.map((row) => [...row]);
    board[6][4] = { type: 'P', color: 'white' };

    await act(async () => {
      emitSocketEvent('game_joined', {
        color: 'white',
        gameState: {
          ...state,
          board,
          turn: 'black',
        },
      });
    });

    expect(screen.getByText('game.premove_set')).toBeInTheDocument();

    await act(async () => {
      emitSocketEvent('game_state', {
        ...state,
        board,
        turn: 'white',
      });
    });

    expect(socketMock.emit).toHaveBeenCalledWith('make_move', {
      from: { row: 6, col: 4 },
      to: { row: 5, col: 4 },
    });
    expect(interactionState.cancelPremove).toHaveBeenCalled();
    expect(interactionState.clearSelection).toHaveBeenCalled();

    fireEvent.click(screen.getByText('common.cancel'));
    expect(interactionState.cancelPremove).toHaveBeenCalled();
    expect(interactionState.clearSelection).toHaveBeenCalled();
  });

  it('shows game-over UI, supports history navigation, and routes follow-up actions', async () => {
    const moveHistory = [
      { from: { row: 6, col: 4 }, to: { row: 5, col: 4 } } as Move,
      { from: { row: 1, col: 4 }, to: { row: 2, col: 4 } } as Move,
    ];
    const latestLastMove: LastMove = {
      from: { row: 1, col: 4 },
      to: { row: 2, col: 4 },
      movedPiece: { type: 'P', color: 'black' },
      capturedPiece: null,
      promotion: null,
    };

    renderGamePage('/game/endgame-room');

    await act(async () => {
      emitSocketEvent('game_joined', joinPayload({
        moveHistory,
        gameOver: true,
        lastMove: latestLastMove,
      }));
    });

    interactionState.premove = { from: { row: 6, col: 4 }, to: { row: 5, col: 4 } };

    await act(async () => {
      emitSocketEvent('game_over', {
        reason: 'checkmate',
        winner: 'white',
        ratingChange: {
          whiteBefore: 1500,
          blackBefore: 1500,
          whiteAfter: 1512,
          blackAfter: 1488,
        },
        gameState: makeGameState({
          moveHistory,
          gameOver: true,
          lastMove: latestLastMove,
        }),
      });
    });

    expect(screen.queryByTestId('game-over-panel')).not.toBeInTheDocument();
    expect(screen.getByTestId('game-over-modal')).toBeInTheDocument();
    expect(playGameOverSoundMock).toHaveBeenCalledTimes(1);
    expect(interactionState.cancelPremove).toHaveBeenCalled();
    expect(gameOverModalPropsMock.mock.lastCall?.[0].rated).toBe(false);
    expect(gameOverModalPropsMock.mock.lastCall?.[0].ratingChange).toEqual({
      whiteBefore: 1500,
      blackBefore: 1500,
      whiteAfter: 1512,
      blackAfter: 1488,
    });

    fireEvent.click(screen.getByText('close-modal'));
    expect(screen.queryByTestId('game-over-modal')).not.toBeInTheDocument();
    expect(screen.getByTestId('game-over-panel')).toBeInTheDocument();
    expect(gameOverPanelPropsMock.mock.lastCall?.[0].rated).toBe(false);
    expect(gameOverPanelPropsMock.mock.lastCall?.[0].ratingChange).toEqual({
      whiteBefore: 1500,
      blackBefore: 1500,
      whiteAfter: 1512,
      blackAfter: 1488,
    });

    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(boardPropsMock.mock.lastCall?.[0].disabled).toBe(true);
    expect(boardPropsMock.mock.lastCall?.[0].isCheck).toBe(false);
    expect(boardPropsMock.mock.lastCall?.[0].lastMove).toEqual(moveHistory[0]);

    fireEvent.keyDown(window, { key: 'ArrowRight' });
    fireEvent.keyDown(window, { key: 'Home' });
    expect(moveHistoryPropsMock.mock.lastCall?.[0].currentMoveIndex).toBe(-1);

    fireEvent.keyDown(window, { key: 'End' });
    expect(moveHistoryPropsMock.mock.lastCall?.[0].currentMoveIndex).toBe(1);
    expect(boardPropsMock.mock.lastCall?.[0].lastMove).toEqual(latestLastMove);

    fireEvent.click(screen.getByText('jump-first-move'));
    expect(moveHistoryPropsMock.mock.lastCall?.[0].currentMoveIndex).toBe(0);
    expect(boardPropsMock.mock.lastCall?.[0].lastMove).toEqual(moveHistory[0]);

    fireEvent.click(screen.getByText('panel-analyze'));
    expect(navigateMock).toHaveBeenCalledWith('/analysis/endgame-room');

    fireEvent.click(screen.getByText('panel-rematch'));
    expect(socketMock.emit).toHaveBeenCalledWith('request_rematch');
    expect(gameOverPanelPropsMock.mock.lastCall?.[0].rematchDisabled).toBe(true);
    expect(gameOverPanelPropsMock.mock.lastCall?.[0].rematchLabel).toBe('gameover.rematch_sent');

    await act(async () => {
      emitSocketEvent('rematch_offered', { by: 'black' });
    });

    // Rematch peak returns to the modal; rail endgame chrome stays suppressed.
    expect(screen.getByTestId('game-over-modal')).toBeInTheDocument();
    expect(screen.queryByTestId('game-over-panel')).not.toBeInTheDocument();
    expect(gameOverModalPropsMock.mock.lastCall?.[0].rematchNotice).toBe('gameover.rematch_waiting');

    fireEvent.click(screen.getByText('modal-new-game'));
    expect(navigateMock).toHaveBeenCalledWith('/');
  });

  it('leaves finished games on unmount so stale post-game state is cleaned up', async () => {
    const view = renderGamePage('/game/finished-room');

    await act(async () => {
      emitSocketEvent('game_joined', joinPayload({
        gameOver: true,
        gameId: 'finished-room',
        status: 'finished',
      }));
    });

    socketMock.emit.mockClear();
    socketMock.connected = true;
    view.unmount();

    expect(socketMock.emit).toHaveBeenCalledWith('leave_game', { gameId: 'finished-room' });
  });

  it('recovers from server errors, toggles the piece guide, and handles game replacement', async () => {
    renderGamePage('/game/error-room');

    await act(async () => {
      emitSocketEvent('error', { message: 'Game not found' });
    });

    expect(screen.getByText('game.error_not_found')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'game.retry' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'common.back_home' }));
    expect(navigateMock).toHaveBeenCalledWith('/');

    await act(async () => {
      emitSocketEvent('game_joined', joinPayload());
    });

    fireEvent.click(screen.getByTestId('piece-guide-side'));
    expect(screen.getByTestId('piece-guide')).toBeInTheDocument();
    expect(pieceGuidePropsMock.mock.lastCall?.[0].show).toBe(true);

    await act(async () => {
      emitSocketEvent('game_created', { gameId: 'replacement-room' });
    });

    expect(interactionState.clearSelection).toHaveBeenCalled();
    expect(interactionState.cancelPremove).toHaveBeenCalled();
    expect(navigateMock).toHaveBeenCalledWith('/game/replacement-room');
  });

  it('shows a sticky mapped error banner during an active game instead of a full-page takeover', async () => {
    renderGamePage('/game/live-error-room');

    await act(async () => {
      emitSocketEvent('game_joined', joinPayload());
    });

    await act(async () => {
      emitSocketEvent('error', { message: 'Invalid move' });
    });

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('game.error_invalid_move');
    expect(alert.closest('[data-testid="in-game-sticky-chrome"]')).not.toBeNull();
    expect(showToastMock).not.toHaveBeenCalled();
    expect(screen.queryByText('game.error')).not.toBeInTheDocument();
    expect(screen.queryByText('Invalid move')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'common.close' }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('redirects third-party visitors to spectator mode when the live game is already full', async () => {
    renderGamePage('/game/full-room');

    await act(async () => {
      emitSocketEvent('error', { message: 'Game is full. Redirecting to spectator mode.' });
    });

    expect(navigateMock).toHaveBeenCalledWith('/spectate/full-room', { replace: true });
    expect(screen.queryByText('Game is full. Redirecting to spectator mode.')).not.toBeInTheDocument();
  });

  it('copies the share link in playing view, resets copied state, and lets header buttons navigate', async () => {
    vi.useFakeTimers();

    renderGamePage('/game/share-room');

    await act(async () => {
      emitSocketEvent('game_joined', joinPayload());
    });

    fireEvent.click(screen.getByRole('button', { name: 'game.tools' }));
    expect(screen.getByRole('button', { name: 'appearance.open_short' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'appearance.open_short' }));
    expect(screen.getByTestId('appearance-popover')).toBeInTheDocument();
    expect(navigateMock).not.toHaveBeenCalledWith('/settings/board-pieces');
    expect(screen.getByRole('tab', { name: 'appearance.pieces_tab' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: 'appearance.pieces_tab' }));
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByTestId('appearance-popover')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'appearance.open_short' })).toHaveFocus();
    fireEvent.click(screen.getByRole('button', { name: 'game.tools' }));
    fireEvent.click(screen.getByRole('button', { name: 'game.share' }));

    await act(async () => {
      await Promise.resolve();
    });

    expect(navigator.clipboard.writeText).toHaveBeenCalledWith(window.location.href);

    expect(screen.getByRole('button', { name: 'game.copied' })).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(2000);
    });

    expect(screen.getByRole('button', { name: 'game.share' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'game.open_spectator' })).toHaveAttribute('href', '/spectate/share-room');

    fireEvent.click(screen.getByRole('button', { name: 'app.name' }));
    expect(navigateMock).toHaveBeenCalledWith('/');

    vi.useRealTimers();
  });

  it('sends heartbeat updates, reflects idle and away states, and shows reconnecting locally', async () => {
    vi.useFakeTimers();
    socketMock.connected = true;
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      value: 'visible',
    });

    try {
      renderGamePage('/game/presence-room');

      await act(async () => {
        emitSocketEvent('game_joined', joinPayload({
          gameId: 'presence-room',
          whitePlayerName: 'Hero',
          blackPlayerName: 'Rival',
          whitePresence: {
            status: 'active',
            latencyMs: 33,
            lastSeenAt: 1_000,
          },
          blackPresence: {
            status: 'active',
            latencyMs: 91,
            lastSeenAt: 1_000,
          },
        }));
      });

      const initialHeartbeat = socketMock.emit.mock.calls.find((call) => call[0] === 'presence_heartbeat');
      expect(initialHeartbeat?.[1]).toMatchObject({
        gameId: 'presence-room',
        clientStatus: 'active',
      });

      await act(async () => {
        vi.advanceTimersByTime(12_000);
      });

      const heartbeatCalls = socketMock.emit.mock.calls.filter((call) => call[0] === 'presence_heartbeat');
      expect(heartbeatCalls.at(-1)?.[1]).toMatchObject({
        gameId: 'presence-room',
        clientStatus: 'idle',
      });

      await act(async () => {
        emitSocketEvent('presence_update', {
          gameId: 'presence-room',
          whitePresence: {
            status: 'active',
            latencyMs: 44,
            lastSeenAt: 2_000,
          },
          blackPresence: {
            status: 'idle',
            latencyMs: 210,
            lastSeenAt: 2_000,
          },
        });
      });

      expect(getLatestClockProps('Rival')).toMatchObject({
        status: 'idle',
        latencyMs: 210,
      });

      Object.defineProperty(document, 'visibilityState', {
        configurable: true,
        value: 'hidden',
      });

      await act(async () => {
        document.dispatchEvent(new Event('visibilitychange'));
      });

      expect(socketMock.emit.mock.calls.at(-1)).toEqual([
        'presence_heartbeat',
        expect.objectContaining({
          gameId: 'presence-room',
          clientStatus: 'away',
        }),
      ]);

      await act(async () => {
        emitSocketEvent('disconnect');
      });

      expect(getLatestClockProps('Hero')).toMatchObject({
        status: 'reconnecting',
      });
    } finally {
      vi.useRealTimers();
      Object.defineProperty(document, 'visibilityState', {
        configurable: true,
        value: 'visible',
      });
    }
  });

  it('leaves the waiting room when the game disappears and lets retry rejoin', async () => {
    renderGamePage('/game/waiting-room');

    await act(async () => {
      emitSocketEvent('game_joined', joinPayload({ gameId: 'waiting-room', status: 'waiting' }));
    });

    await act(async () => {
      emitSocketEvent('error', { message: 'Game not found' });
    });

    expect(screen.getByText('game.error_not_found')).toBeInTheDocument();
    socketMock.connected = true;
    socketMock.emit.mockClear();
    fireEvent.click(screen.getByRole('button', { name: 'game.retry' }));
    expect(connectSocketMock).toHaveBeenCalled();
    expect(socketMock.emit).toHaveBeenCalledWith('join_game', { gameId: 'waiting-room' });
  });

  it('times out a stuck connecting screen and offers retry', async () => {
    vi.useFakeTimers();
    try {
      renderGamePage('/game/slow-room');
      expect(screen.getByText('game.connecting')).toBeInTheDocument();

      await act(async () => {
        vi.advanceTimersByTime(12_000);
      });

      expect(screen.getByText('game.load_failed')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'game.retry' })).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });
});
