import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MatchmakingQueue } from '../matchmaking';
import {
  OnlinePresence,
  PRESENCE_DISCONNECT_GRACE_MS,
  buildLobbyStatus,
} from '../presence';

describe('OnlinePresence', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('counts distinct players, not sockets', () => {
    const presence = new OnlinePresence();

    presence.connect('player-a', 'socket-a1');
    presence.connect('player-a', 'socket-a2');
    presence.connect('player-b', 'socket-b1');

    expect(presence.getOnlineCount()).toBe(2);
  });

  it('keeps a disconnected player counted during the reconnect grace period', () => {
    const presence = new OnlinePresence();

    presence.connect('player-a', 'socket-a');
    presence.disconnect('socket-a');

    expect(presence.getOnlineCount()).toBe(1);

    vi.advanceTimersByTime(PRESENCE_DISCONNECT_GRACE_MS - 1);
    expect(presence.getOnlineCount()).toBe(1);

    vi.advanceTimersByTime(1);
    expect(presence.getOnlineCount()).toBe(0);
  });

  it('cancels the pending removal when the player reconnects within the grace period', () => {
    const presence = new OnlinePresence();

    presence.connect('player-a', 'socket-a1');
    presence.disconnect('socket-a1');
    vi.advanceTimersByTime(PRESENCE_DISCONNECT_GRACE_MS - 1);

    presence.connect('player-a', 'socket-a2');
    vi.advanceTimersByTime(PRESENCE_DISCONNECT_GRACE_MS);

    expect(presence.getOnlineCount()).toBe(1);

    presence.disconnect('socket-a2');
    vi.advanceTimersByTime(PRESENCE_DISCONNECT_GRACE_MS);

    expect(presence.getOnlineCount()).toBe(0);
  });

  it('does not schedule removal while the player still has another socket', () => {
    const presence = new OnlinePresence();

    presence.connect('player-a', 'socket-a1');
    presence.connect('player-a', 'socket-a2');
    presence.disconnect('socket-a1');

    vi.advanceTimersByTime(PRESENCE_DISCONNECT_GRACE_MS * 2);

    expect(presence.getOnlineCount()).toBe(1);
  });

  it('builds lobby status with online players and waiting queue counts', () => {
    const presence = new OnlinePresence();
    const matchmaking = new MatchmakingQueue();

    presence.connect('player-a', 'socket-a');
    matchmaking.addToQueue('socket-b', { initial: 300, increment: 0 }, {
      playerId: 'player-b',
      displayName: 'Player B',
    });

    expect(buildLobbyStatus(presence, matchmaking)).toEqual({
      onlinePlayers: 1,
      waiting: [{ initial: 300, increment: 0, count: 1 }],
    });
  });
});
