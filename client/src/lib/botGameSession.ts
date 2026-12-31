import type { GameState, PieceColor } from '@shared/types';

export const BOT_GAME_SESSION_KEY = 'thaichess_bot_game_session';

export interface StoredBotGameSession {
  version: 1;
  gameId: string;
  botId: string;
  playerColor: PieceColor;
  gameState: GameState;
}

export function saveBotGameSession(session: StoredBotGameSession): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(BOT_GAME_SESSION_KEY, JSON.stringify(session));
  } catch {
    // Storage can be unavailable in private browsing modes.
  }
}

export function loadBotGameSession(): StoredBotGameSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(BOT_GAME_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredBotGameSession> | null;
    if (!parsed || parsed.version !== 1) return null;
    if (typeof parsed.gameId !== 'string' || typeof parsed.botId !== 'string') return null;
    if (!parsed.gameState || parsed.gameState.gameOver) return null;
    if (parsed.playerColor !== 'white' && parsed.playerColor !== 'black') return null;
    return parsed as StoredBotGameSession;
  } catch {
    return null;
  }
}

export function clearBotGameSession(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(BOT_GAME_SESSION_KEY);
  } catch {
    // Ignore storage access failures.
  }
}
