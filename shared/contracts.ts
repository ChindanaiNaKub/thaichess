export type FairPlayStatus = 'clear' | 'restricted';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  email_verified: boolean;
  twoFactorEnabled: boolean;
  image: string | null;
  username: string | null;
  username_updated_at?: number | null;
  role: 'user' | 'admin';
  fair_play_status: FairPlayStatus;
  rated_restricted_at: number | null;
  rated_restriction_note: string | null;
  rating: number;
  rated_games: number;
  wins: number;
  losses: number;
  draws: number;
  created_at: number;
  updated_at: number;
  last_login_at: number | null;
}

export interface LeaderboardEntry {
  id: string;
  display_name: string;
  rating: number;
  rated_games: number;
  wins: number;
  losses: number;
  draws: number;
  provisional: boolean;
  last_played_at: number | null;
  recent_games: number;
}

export interface GuestCredentials {
  playerId: string;
  token: string;
  expiresAt: number;
}

export interface BotRecordStats {
  botId: string;
  gamesCount: number;
  botWins: number;
  botLosses: number;
  draws: number;
  botWinRate: number;
  playersWhoBeatBot: number;
}

export interface BotPerformanceStats {
  gamesCount: number;
  winRate: number;
  highestBotLevelDefeated: number | null;
  bots: BotRecordStats[];
}

export interface OpeningMoveStat {
  moveUci: string;
  totalGames: number;
  whiteWins: number;
  blackWins: number;
  draws: number;
  avgWhiteRating: number | null;
  avgBlackRating: number | null;
}

export interface OpeningStatsResult {
  positionHash: string;
  totalGames: number;
  moves: OpeningMoveStat[];
}
