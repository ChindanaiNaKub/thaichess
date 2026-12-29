import { LobbyQueueCount, TimeControl } from '../../shared/types';

export interface QueueEntry {
  socketId: string;
  playerId: string;
  userId: string | null;
  ratedEligible: boolean;
  displayName: string;
  rating: number | null;
  avatarUrl: string | null;
  timeControl: TimeControl;
  joinedAt: number;
  ip: string | null;
}

export class MatchmakingQueue {
  private queue: QueueEntry[] = [];
  private playerInQueue: Map<string, number> = new Map();
  static readonly MAX_QUEUE_SIZE = 200;
  static readonly MAX_QUEUE_PER_IP = 4;

  addToQueue(
    socketId: string,
    timeControl: TimeControl,
    options: { playerId: string; userId?: string | null; ratedEligible?: boolean; displayName: string; rating?: number | null; avatarUrl?: string | null; ip?: string | null },
  ): boolean {
    this.removeFromQueue(socketId);

    if (this.queue.length >= MatchmakingQueue.MAX_QUEUE_SIZE) {
      return false;
    }
    if (options.ip) {
      const queuedForIp = this.queue.filter((entry) => entry.ip === options.ip).length;
      if (queuedForIp >= MatchmakingQueue.MAX_QUEUE_PER_IP) {
        return false;
      }
    }

    this.queue = this.queue.filter(entry => entry.playerId !== options.playerId);
    this.rebuildIndex();

    this.queue.push({
      socketId,
      playerId: options.playerId,
      userId: options.userId ?? null,
      ratedEligible: Boolean(options.ratedEligible),
      displayName: options.displayName,
      rating: options.rating ?? null,
      avatarUrl: options.avatarUrl ?? null,
      timeControl,
      joinedAt: Date.now(),
      ip: options.ip ?? null,
    });
    this.playerInQueue.set(socketId, this.queue.length - 1);
    return true;
  }

  removeFromQueue(socketId: string): boolean {
    const idx = this.queue.findIndex(e => e.socketId === socketId);
    if (idx >= 0) {
      this.queue.splice(idx, 1);
      this.playerInQueue.delete(socketId);
      this.rebuildIndex();
      return true;
    }
    return false;
  }

  findMatch(socketId: string): QueueEntry | null {
    const entry = this.queue.find(e => e.socketId === socketId);
    if (!entry) return null;

    for (const candidate of this.queue) {
      if (candidate.socketId === socketId || candidate.playerId === entry.playerId) continue;

      if (
        candidate.timeControl.initial === entry.timeControl.initial &&
        candidate.timeControl.increment === entry.timeControl.increment
      ) {
        return candidate;
      }
    }

    const FLEXIBLE_WAIT_MS = 10000;
    if (Date.now() - entry.joinedAt > FLEXIBLE_WAIT_MS) {
      for (const candidate of this.queue) {
        if (candidate.socketId === socketId || candidate.playerId === entry.playerId) continue;

        const timeDiff = Math.abs(candidate.timeControl.initial - entry.timeControl.initial);
        const incDiff = Math.abs(candidate.timeControl.increment - entry.timeControl.increment);
        if (timeDiff <= 120 && incDiff <= 3) {
          return candidate;
        }
      }
    }

    return null;
  }

  isInQueue(socketId: string): boolean {
    return this.queue.some(e => e.socketId === socketId);
  }

  getQueueSize(): number {
    return this.queue.length;
  }

  getQueueSizeForTimeControl(timeControl: TimeControl): number {
    return this.queue.filter(e =>
      e.timeControl.initial === timeControl.initial &&
      e.timeControl.increment === timeControl.increment
    ).length;
  }

  getQueueCounts(): LobbyQueueCount[] {
    const counts = new Map<string, LobbyQueueCount>();
    for (const entry of this.queue) {
      const key = `${entry.timeControl.initial}:${entry.timeControl.increment}`;
      const existing = counts.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        counts.set(key, {
          initial: entry.timeControl.initial,
          increment: entry.timeControl.increment,
          count: 1,
        });
      }
    }
    return [...counts.values()].sort((a, b) => a.initial - b.initial || a.increment - b.increment);
  }

  getEntry(socketId: string): QueueEntry | null {
    return this.queue.find(e => e.socketId === socketId) || null;
  }

  getEntryForPlayer(playerId: string): QueueEntry | null {
    return this.queue.find(e => e.playerId === playerId) || null;
  }

  getEntries(): QueueEntry[] {
    return [...this.queue];
  }

  cleanupStale(): QueueEntry[] {
    const fiveMinutesAgo = Date.now() - 300000;
    const stale = this.queue.filter(e => e.joinedAt <= fiveMinutesAgo);
    if (stale.length > 0) {
      this.queue = this.queue.filter(e => e.joinedAt > fiveMinutesAgo);
      this.rebuildIndex();
    }
    return stale;
  }

  private rebuildIndex(): void {
    this.playerInQueue.clear();
    this.queue.forEach((entry, idx) => {
      this.playerInQueue.set(entry.socketId, idx);
    });
  }
}
