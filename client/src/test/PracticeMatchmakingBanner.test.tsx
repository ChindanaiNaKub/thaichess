import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import PracticeMatchmakingBanner from '../components/PracticeMatchmakingBanner';
import { I18nProvider } from '../lib/i18n';
import { preloadDetectedTranslations } from '../lib/i18nRuntime';
import { clearPracticeQueue, readPracticeQueue, startPracticeQueue } from '../lib/practiceQueue';

const { navigateMock, connectSocketMock, socketMock } = vi.hoisted(() => ({
  navigateMock: vi.fn(),
  connectSocketMock: vi.fn(),
  socketMock: {
    connected: true,
    emit: vi.fn(),
    on: vi.fn(),
    off: vi.fn(),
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

vi.mock('../lib/analytics', () => ({
  captureProductEvent: vi.fn(),
}));

function socketHandler(event: string) {
  return socketMock.on.mock.calls.find((call: any[]) => call[0] === event)?.[1];
}

function renderBanner() {
  return render(
    <MemoryRouter>
      <I18nProvider>
        <PracticeMatchmakingBanner />
      </I18nProvider>
    </MemoryRouter>,
  );
}

describe('PracticeMatchmakingBanner', () => {
  beforeEach(async () => {
    await preloadDetectedTranslations();
    vi.useFakeTimers();
    clearPracticeQueue();
    navigateMock.mockReset();
    connectSocketMock.mockReset();
    socketMock.connected = true;
    socketMock.emit.mockReset();
    socketMock.on.mockReset();
    socketMock.off.mockReset();
  });

  afterEach(() => {
    clearPracticeQueue();
    vi.useRealTimers();
  });

  it('stays hidden when the player is not queued for a human opponent', () => {
    renderBanner();

    expect(screen.queryByTestId('practice-matchmaking-banner')).not.toBeInTheDocument();
  });

  it('hands the player to the real game the moment a match is found', () => {
    startPracticeQueue({ initial: 300, increment: 0 });

    renderBanner();

    expect(screen.getByTestId('practice-matchmaking-banner')).toBeInTheDocument();

    act(() => {
      socketHandler('matchmaking_found')({ gameId: 'human-room', color: 'white' });
    });

    expect(navigateMock).toHaveBeenCalledWith('/game/human-room');
    expect(readPracticeQueue()).toBeNull();
    expect(screen.queryByTestId('practice-matchmaking-banner')).not.toBeInTheDocument();
  });

  it('cancels the queue when the player leaves the practice screen', () => {
    startPracticeQueue({ initial: 300, increment: 0 });

    const { unmount } = renderBanner();
    unmount();

    expect(socketMock.emit).toHaveBeenCalledWith('cancel_matchmaking');
    expect(readPracticeQueue()).toBeNull();
  });

  it('drops out of the queue while the tab is hidden and can resume', () => {
    startPracticeQueue({ initial: 300, increment: 0 });

    renderBanner();
    socketMock.emit.mockClear();

    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });

    expect(socketMock.emit).toHaveBeenCalledWith('cancel_matchmaking');

    act(() => {
      socketHandler('matchmaking_cancelled')();
    });

    expect(screen.getByText('Search paused')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /keep searching/i }));

    expect(socketMock.emit).toHaveBeenCalledWith('find_game', { timeControl: { initial: 300, increment: 0 } });
    expect(screen.getByText('Still looking for a real opponent')).toBeInTheDocument();
  });
});
