import { beforeEach, describe, expect, it } from 'vitest';
import { createInitialGameState } from '@shared/engine';
import {
  BOT_GAME_SESSION_KEY,
  clearBotGameSession,
  loadBotGameSession,
  saveBotGameSession,
} from '../lib/botGameSession';

describe('bot game session persistence', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
  });

  it('stores and restores a live bot game', () => {
    const gameState = createInitialGameState(300_000, 300_000);
    saveBotGameSession({
      version: 1,
      gameId: 'bot-1',
      botId: 'somchai',
      playerColor: 'white',
      gameState,
    });

    const restored = loadBotGameSession();
    expect(restored?.gameId).toBe('bot-1');
    expect(restored?.botId).toBe('somchai');
    expect(restored?.gameState.moveHistory).toEqual([]);
  });

  it('ignores finished or malformed sessions', () => {
    window.sessionStorage.setItem(BOT_GAME_SESSION_KEY, '{bad json');
    expect(loadBotGameSession()).toBeNull();

    const gameState = createInitialGameState(300_000, 300_000);
    saveBotGameSession({
      version: 1,
      gameId: 'bot-2',
      botId: 'somchai',
      playerColor: 'white',
      gameState: { ...gameState, gameOver: true },
    });
    expect(loadBotGameSession()).toBeNull();
  });

  it('clears the saved session', () => {
    const gameState = createInitialGameState(300_000, 300_000);
    saveBotGameSession({ version: 1, gameId: 'bot-3', botId: 'somchai', playerColor: 'black', gameState });
    clearBotGameSession();
    expect(loadBotGameSession()).toBeNull();
  });
});
