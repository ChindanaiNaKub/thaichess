import type {
  StudyChatSendAck,
  StudyChatSendPayload,
  StudyChatMessageBroadcast,
  StudyChapterUpdateAck,
  StudyChapterUpdatePayload,
  StudyJoinAck,
  StudyJoinPayload,
  StudyLeavePayload,
  StudyPresenceBroadcast,
  StudyUpdatedBroadcast,
} from './studySocket';

export type PieceColor = 'white' | 'black';
export type PrivateGameColorPreference = PieceColor | 'random';
export type GameMode = 'quick_play' | 'private' | 'bot' | 'local';
export type PlayerPresenceStatus = 'active' | 'idle' | 'away' | 'disconnected';
export type ResultReason =
  | 'checkmate'
  | 'stalemate'
  | 'insufficient_material'
  | 'counting_rule'
  | 'repetition'
  | 'draw_agreement'
  | 'resignation'
  | 'timeout'
  | null;

export type CountingRuleType = 'board_honor' | 'pieces_honor';
export type MakrukRulesProfile = 'legacy-playok' | 'federation-2569';

export type PieceType = 'K' | 'M' | 'S' | 'R' | 'N' | 'P' | 'PM';
// K = Khun (King), M = Met (Queen), S = Khon (Bishop/Silver)
// R = Ruea (Rook), N = Ma (Knight), P = Bia (Pawn), PM = Bia Ngai (Promoted Pawn = Met)

export interface Piece {
  type: PieceType;
  color: PieceColor;
}

export interface Position {
  row: number; // 0-7, where 0 = rank 1 (white's back rank)
  col: number; // 0-7, where 0 = a-file
}

export interface Move {
  from: Position;
  to: Position;
  movedPiece?: Piece;
  captured?: Piece | null;
  capturedPiece?: Piece | null;
  promoted?: boolean;
  promotion?: PieceType | null;
}

export type LastMove = Pick<Move, 'from' | 'to' | 'capturedPiece' | 'promotion'> & {
  movedPiece: Piece;
};

export type Board = (Piece | null)[][];

export interface CountingState {
  active: boolean;
  type: CountingRuleType;
  countingColor: PieceColor;
  strongerColor: PieceColor;
  currentCount: number;
  startCount?: number;
  limit: number;
  finalAttackPending: boolean;
}

export interface GameState {
  board: Board;
  turn: PieceColor;
  moveHistory: Move[];
  lastMove: LastMove | null;
  isCheck: boolean;
  isCheckmate: boolean;
  isStalemate: boolean;
  isDraw: boolean;
  gameOver: boolean;
  winner: PieceColor | null;
  resultReason: ResultReason;
  counting: CountingState | null;
  rulesProfile?: MakrukRulesProfile;
  repetitionKeys?: string[];
  whiteTime: number; // milliseconds remaining
  blackTime: number;
  lastMoveTime: number;
  moveCount: number;
}

export type TimeControl = {
  initial: number;  // seconds
  increment: number; // seconds per move
};

export interface PlayerPresence {
  status: PlayerPresenceStatus;
  latencyMs: number | null;
  lastSeenAt: number | null;
}

export interface GameRoom {
  id: string;
  white: string | null;  // socket id
  black: string | null;
  whitePlayerId: string | null;
  blackPlayerId: string | null;
  whiteUserId: string | null;
  blackUserId: string | null;
  whitePlayerName: string | null;
  blackPlayerName: string | null;
  whiteRating: number | null;
  blackRating: number | null;
  whiteAvatarUrl?: string | null;
  blackAvatarUrl?: string | null;
  spectators: string[];
  gameState: GameState;
  timeControl: TimeControl;
  status: 'waiting' | 'playing' | 'finished';
  createdAt: number;
  drawOffer: PieceColor | null;
  ownerColorPreference: PrivateGameColorPreference;
  gameMode: GameMode;
  rated: boolean;
  whitePresence: PlayerPresence;
  blackPresence: PlayerPresence;
}

export interface ClientGameState extends Omit<GameState, 'lastMoveTime'> {
  status: 'waiting' | 'playing' | 'finished';
  playerColor: PieceColor | null;
  whitePlayerName: string | null;
  blackPlayerName: string | null;
  whiteRating: number | null;
  blackRating: number | null;
  whiteAvatarUrl?: string | null;
  blackAvatarUrl?: string | null;
  drawOffer: PieceColor | null;
  gameId: string;
  gameMode: GameMode;
  rated: boolean;
  whitePresence: PlayerPresence;
  blackPresence: PlayerPresence;
}

// Per-move payload omits moveHistory: the client already holds it and appends
// the single new Move, which keeps the payload small as games get longer.
export type ClientMoveGameState = Omit<ClientGameState, 'moveHistory'>;

export interface RatingChangeSummary {
  whiteBefore: number;
  blackBefore: number;
  whiteAfter: number;
  blackAfter: number;
}

export type PublicLiveGameSummary = Omit<
  Pick<
    GameRoom,
    | 'id'
    | 'status'
    | 'whitePlayerName'
    | 'blackPlayerName'
    | 'whiteRating'
    | 'blackRating'
    | 'timeControl'
    | 'gameMode'
    | 'rated'
    | 'createdAt'
  >,
  'status'
> & {
  status: 'playing' | 'finished';
  moveCount: number;
  spectatorCount: number;
  lastMoveAt: number;
};

export interface LobbyQueueCount {
  initial: number;
  increment: number;
  count: number;
}

export interface LobbyStatus {
  onlinePlayers: number;
  waiting: LobbyQueueCount[];
}

// Socket.IO Event types
export interface ServerToClientEvents {
  game_created: (data: { gameId: string }) => void;
  game_joined: (data: { color: PieceColor | null; gameState: ClientGameState }) => void;
  game_state: (data: ClientGameState) => void;
  presence_update: (data: { gameId: string; whitePresence: PlayerPresence; blackPresence: PlayerPresence }) => void;
  heartbeat_ack: (data: { sentAt: number }) => void;
  move_made: (data: { move: Move; gameState: ClientMoveGameState }) => void;
  game_over: (data: { reason: string; winner: PieceColor | null; gameState: ClientGameState; ratingChange: RatingChangeSummary | null }) => void;
  clock_update: (data: { whiteTime: number; blackTime: number }) => void;
  draw_offered: (data: { by: PieceColor }) => void;
  draw_declined: () => void;
  rematch_offered: (data: { by: PieceColor }) => void;
  opponent_disconnected: () => void;
  opponent_reconnected: () => void;
  error: (data: { message: string }) => void;
  matchmaking_started: () => void;
  matchmaking_found: (data: { gameId: string; color: PieceColor }) => void;
  matchmaking_cancelled: () => void;
  queue_status: (data: { playersInQueue: number }) => void;
  lobby_status: (data: LobbyStatus) => void;
  game_left: (data: { gameId: string }) => void;
  study_updated: (data: StudyUpdatedBroadcast) => void;
  study_presence: (data: StudyPresenceBroadcast) => void;
  study_chat_message: (data: StudyChatMessageBroadcast) => void;
}

export interface ClientToServerEvents {
  create_game: (data: { timeControl: TimeControl; colorPreference: PrivateGameColorPreference }) => void;
  join_game: (data: { gameId: string }) => void;
  spectate_game: (data: { gameId: string }) => void;
  presence_heartbeat: (data: {
    gameId: string;
    sentAt: number;
    clientStatus: Exclude<PlayerPresenceStatus, 'disconnected'>;
    latencyMs?: number | null;
  }) => void;
  leave_game: (data: { gameId?: string }) => void;
  make_move: (data: { from: Position; to: Position }) => void;
  resign: () => void;
  start_counting: () => void;
  stop_counting: () => void;
  offer_draw: () => void;
  respond_draw: (data: { accept: boolean }) => void;
  request_rematch: () => void;
  find_game: (data: { timeControl: TimeControl }) => void;
  cancel_matchmaking: () => void;
  study_join: (data: StudyJoinPayload, ack: (result: StudyJoinAck) => void) => void;
  study_leave: (data: StudyLeavePayload) => void;
  study_chapter_update: (data: StudyChapterUpdatePayload, ack: (result: StudyChapterUpdateAck) => void) => void;
  study_chat_send: (data: StudyChatSendPayload, ack: (result: StudyChatSendAck) => void) => void;
}
