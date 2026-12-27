import type { LobbyStatus } from '../../shared/types';
import type { MatchmakingQueue } from './matchmaking';

export const PRESENCE_DISCONNECT_GRACE_MS = 15_000;
export const LOBBY_STATUS_BROADCAST_INTERVAL_MS = 5_000;

/**
 * Counts distinct players with at least one live socket. A player stays counted
 * for a short grace period after their last socket drops so flaky reconnects do
 * not make the lobby counter flicker.
 */
export class OnlinePresence {
  private socketsByPlayer = new Map<string, Set<string>>();
  private playerBySocket = new Map<string, string>();
  private pendingRemoval = new Map<string, ReturnType<typeof setTimeout>>();

  connect(playerId: string, socketId: string): void {
    const removal = this.pendingRemoval.get(playerId);
    if (removal) {
      clearTimeout(removal);
      this.pendingRemoval.delete(playerId);
    }

    this.playerBySocket.set(socketId, playerId);
    let sockets = this.socketsByPlayer.get(playerId);
    if (!sockets) {
      sockets = new Set();
      this.socketsByPlayer.set(playerId, sockets);
    }
    sockets.add(socketId);
  }

  disconnect(socketId: string): void {
    const playerId = this.playerBySocket.get(socketId);
    if (!playerId) return;
    this.playerBySocket.delete(socketId);

    const sockets = this.socketsByPlayer.get(playerId);
    if (!sockets) return;
    sockets.delete(socketId);
    if (sockets.size > 0) return;

    const removal = setTimeout(() => {
      this.pendingRemoval.delete(playerId);
      if ((this.socketsByPlayer.get(playerId)?.size ?? 0) === 0) {
        this.socketsByPlayer.delete(playerId);
      }
    }, PRESENCE_DISCONNECT_GRACE_MS);
    removal.unref?.();
    this.pendingRemoval.set(playerId, removal);
  }

  getOnlineCount(): number {
    return this.socketsByPlayer.size;
  }
}

export function buildLobbyStatus(presence: OnlinePresence, matchmaking: MatchmakingQueue): LobbyStatus {
  return {
    onlinePlayers: presence.getOnlineCount(),
    waiting: matchmaking.getQueueCounts(),
  };
}
