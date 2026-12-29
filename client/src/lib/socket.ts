import { io, Socket } from 'socket.io-client';
import type { ServerToClientEvents, ClientToServerEvents } from '@shared/types';
import { ensureGuestCredentials } from './guestCredentials';

export {
  ensureGuestCredentials,
  getGuestAuthHeaders,
  resetGuestCredentials,
} from './guestCredentials';

/**
 * Socket.IO base URL.
 * - Browser: always the page origin. In Vite DEV that hits the `/socket.io` proxy;
 *   in production Express serves Socket.IO on the same host.
 * - Do NOT use `''` — socket.io-client treats it as host-less `http://` and never connects
 *   (Quick Play freezes on "Sending…").
 * - Non-browser fallback: direct API port for Node scripts/tests.
 */
function getSocketUrl() {
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin;
  }
  return import.meta.env.DEV ? 'http://localhost:3000' : 'http://127.0.0.1:3000';
}

export const socket: Socket<ServerToClientEvents, ClientToServerEvents> = io(getSocketUrl(), {
  autoConnect: false,
  transports: ['websocket'],
  reconnection: true,
  reconnectionAttempts: 10,
  reconnectionDelay: 1000,
  reconnectionDelayMax: 5000,
  timeout: 10000,
  auth: {},
});

export function connectSocket() {
  void ensureGuestCredentials().then((credentials) => {
    if (!credentials) {
      return;
    }
    socket.auth = { guestPlayerId: credentials.playerId, guestToken: credentials.token };
    if (!socket.connected) {
      socket.connect();
    }
  });
}

export function disconnectSocket() {
  if (socket.connected) {
    socket.disconnect();
  }
}
