import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { Board, MakrukRulesProfile, Move, PieceColor, TimeControl } from '@shared/types';
import { ensureGuestCredentials, getGuestAuthHeaders } from '../lib/guestCredentials';

export interface BotGameResult {
  id: string;
  playerColor: PieceColor;
  playerName: string;
  level: number;
  botId: string;
  result: PieceColor | 'draw';
  resultReason: string;
  rulesProfile?: MakrukRulesProfile;
  timeControl: TimeControl;
  moves: Move[];
  finalBoard: Board;
  moveCount: number;
}

// API function for saving bot game result
async function saveBotGame(result: BotGameResult): Promise<void> {
  await ensureGuestCredentials().catch(() => null);
  const response = await fetch('/api/games/bot', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...getGuestAuthHeaders() },
    body: JSON.stringify(result),
  });

  if (!response.ok) {
    throw new Error('Failed to save bot game');
  }
}

// Mutation hook for saving bot game
export function useSaveBotGameMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: saveBotGame,
    onSuccess: () => {
      // Bot games are persisted into the shared history/stats surfaces.
      void queryClient.invalidateQueries({ queryKey: ['games'] });
      void queryClient.invalidateQueries({ queryKey: ['bots'] });
      void queryClient.invalidateQueries({ queryKey: ['stats'] });
      void queryClient.invalidateQueries({ queryKey: ['openings'] });
    },
  });
}
