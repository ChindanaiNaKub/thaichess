import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MatchmakingQueue } from '../matchmaking';
import type { TimeControl } from '../../../shared/types';

const blitz: TimeControl = { initial: 300, increment: 0 };
const rapid: TimeControl = { initial: 600, increment: 5 };
const nearbyFlexible: TimeControl = { initial: 360, increment: 2 };

describe('MatchmakingQueue', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-03-21T00:00:00Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('matches exact time controls immediately and tracks queue size per preset', () => {
    const queue = new MatchmakingQueue();

    queue.addToQueue('socket-a', blitz, { playerId: 'player-a', displayName: 'Player A' });
    queue.addToQueue('socket-b', blitz, { playerId: 'player-b', displayName: 'Player B' });
    queue.addToQueue('socket-c', rapid, { playerId: 'player-c', displayName: 'Player C' });

    expect(queue.getQueueSize()).toBe(3);
    expect(queue.getQueueSizeForTimeControl(blitz)).toBe(2);
    expect(queue.getQueueSizeForTimeControl(rapid)).toBe(1);
    expect(queue.findMatch('socket-a')?.socketId).toBe('socket-b');
  });

  it('groups waiting players by time control for lobby status', () => {
    const queue = new MatchmakingQueue();

    queue.addToQueue('socket-a', blitz, { playerId: 'player-a', displayName: 'Player A' });
    queue.addToQueue('socket-b', blitz, { playerId: 'player-b', displayName: 'Player B' });
    queue.addToQueue('socket-c', rapid, { playerId: 'player-c', displayName: 'Player C' });

    expect(queue.getQueueCounts()).toEqual([
      { initial: 300, increment: 0, count: 2 },
      { initial: 600, increment: 5, count: 1 },
    ]);
  });

  it('falls back to flexible matching after enough wait time has passed', () => {
    const queue = new MatchmakingQueue();

    queue.addToQueue('socket-a', blitz, { playerId: 'player-a', displayName: 'Player A' });
    queue.addToQueue('socket-b', nearbyFlexible, { playerId: 'player-b', displayName: 'Player B' });

    expect(queue.findMatch('socket-a')).toBeNull();

    vi.advanceTimersByTime(10_001);

    expect(queue.findMatch('socket-a')?.socketId).toBe('socket-b');
  });

  it('widens the clock window in tiers so a thin queue matches before the bot fallback', () => {
    const queue = new MatchmakingQueue();
    const fast = { initial: 600, increment: 0 };

    queue.addToQueue('socket-a', blitz, { playerId: 'player-a', displayName: 'Player A' });
    queue.addToQueue('socket-b', nearbyFlexible, { playerId: 'player-b', displayName: 'Player B' });
    queue.addToQueue('socket-c', fast, { playerId: 'player-c', displayName: 'Player C' });

    expect(queue.findMatch('socket-a')).toBeNull();

    vi.advanceTimersByTime(3_001);
    expect(queue.findMatch('socket-a')?.socketId).toBe('socket-b');

    expect(queue.findMatch('socket-c')).toBeNull();

    vi.advanceTimersByTime(4_000);
    expect(queue.findMatch('socket-c')?.socketId).toBe('socket-a');
  });

  it('replaces an existing queue entry for the same socket and removes stale entries', () => {
    const queue = new MatchmakingQueue();

    queue.addToQueue('socket-a', blitz, { playerId: 'player-a', displayName: 'Player A' });
    queue.addToQueue('socket-a', rapid, { playerId: 'player-a', displayName: 'Player A' });
    queue.addToQueue('socket-b', blitz, { playerId: 'player-b', displayName: 'Player B' });

    expect(queue.getQueueSize()).toBe(2);
    expect(queue.getEntry('socket-a')?.timeControl).toEqual(rapid);

    vi.advanceTimersByTime(MatchmakingQueue.STALE_ENTRY_MS + 1);
    const dropped = queue.cleanupStale();

    expect(dropped.map((entry) => entry.socketId).sort()).toEqual(['socket-a', 'socket-b']);
    expect(queue.getQueueSize()).toBe(0);
    expect(queue.isInQueue('socket-a')).toBe(false);
    expect(queue.removeFromQueue('missing-socket')).toBe(false);
  });

  it('keeps one queue entry per player and never pairs the same player with itself', () => {
    const queue = new MatchmakingQueue();

    queue.addToQueue('socket-tab-1', blitz, { playerId: 'player-a', displayName: 'Player A' });
    queue.addToQueue('socket-tab-2', blitz, { playerId: 'player-a', displayName: 'Player A' });
    queue.addToQueue('socket-b', blitz, { playerId: 'player-b', displayName: 'Player B' });

    expect(queue.getQueueSize()).toBe(2);
    expect(queue.isInQueue('socket-tab-1')).toBe(false);
    expect(queue.getEntry('socket-tab-2')).not.toBeNull();
    expect(queue.findMatch('socket-tab-2')?.socketId).toBe('socket-b');

    const soloQueue = new MatchmakingQueue();
    soloQueue.addToQueue('socket-only', blitz, { playerId: 'player-only', displayName: 'Only' });
    expect(soloQueue.findMatch('socket-only')).toBeNull();
  });

  it('rejects queue joins after the process or per-IP cap is reached', () => {
    const queue = new MatchmakingQueue();
    for (let index = 0; index < MatchmakingQueue.MAX_QUEUE_PER_IP; index += 1) {
      expect(queue.addToQueue(`socket-${index}`, blitz, {
        playerId: `player-${index}`,
        displayName: `Player ${index}`,
        ip: '203.0.113.10',
      })).toBe(true);
    }

    expect(queue.addToQueue('socket-overflow', blitz, {
      playerId: 'player-overflow',
      displayName: 'Overflow',
      ip: '203.0.113.10',
    })).toBe(false);
  });
});
