import type { PuzzleOrigin } from './puzzleMetadata';
import type { PuzzlePiecePlacement } from './puzzlePosition';
import type { Board, CountingState, PieceColor, Position, ResultReason } from './types';
import type { AnalysisPositionSnapshot } from './engineAdapter';

export interface PuzzleReviewChecklist {
  themeClarity: 'pass' | 'fail' | 'unreviewed';
  teachingValue: 'pass' | 'fail' | 'unreviewed';
  duplicateRisk: 'clear' | 'duplicate' | 'unreviewed';
  reviewNotes: string;
}

export type PuzzleGoalResult = 'white-win' | 'black-win' | 'draw';
export type PuzzleOutcomeReason =
  | Exclude<ResultReason, null>
  | 'material_win'
  | 'promotion'
  | 'draw_saved'
  | 'win_before_count';

export interface PuzzleMoveReference {
  from: Position;
  to: Position;
}

export interface PuzzleGoal {
  kind: 'checkmate' | 'promotion' | 'material-win' | 'draw';
  result: PuzzleGoalResult;
  reason: PuzzleOutcomeReason;
  minMaterialSwing?: number;
}

export interface PuzzleAcceptedMove {
  move: PuzzleMoveReference;
  lineId: string;
  explanation: string;
}

export interface PuzzleSolutionLine {
  id: string;
  label: string;
  moves: PuzzleMoveReference[];
  outcome: {
    result: PuzzleGoalResult;
    reason: PuzzleOutcomeReason;
    explanation: string;
  };
}

export type PuzzleBoardPosition = Pick<AnalysisPositionSnapshot, 'board' | 'counting'>;

export interface PuzzleDifficultyProfile {
  candidateMoveCount: number;
  tacticalVisibility: 'obvious' | 'moderate' | 'hidden';
  countingAwareness: boolean;
  deceptive: boolean;
  moveNature: 'forcing' | 'quiet';
}

export type PuzzleVerificationEngineSource = 'none' | 'local' | 'service' | 'binary';
export type PuzzleVerificationStatus = 'unverified' | 'solver_verified' | 'engine_verified' | 'ambiguous' | 'count_invalid';
export type PuzzleCountCriticality = 'none' | 'active' | 'critical';

export interface PuzzleVerification {
  engineSource: PuzzleVerificationEngineSource;
  searchDepth: number | null;
  searchNodes: number | null;
  multiPvGap: number | null;
  onlyMoveChainLength: number;
  countCriticality: PuzzleCountCriticality;
  verificationStatus: PuzzleVerificationStatus;
}

export type PuzzlePositionAuthority = 'explicit_piece_list' | 'replay_validated';
export type PuzzleSolutionAuthority = 'engine_confirmed' | 'authoritative_line';
export type PuzzleProgressionStage = 'early' | 'mid' | 'late';
export type PuzzleStreakTier = 'foundation' | 'practical_attack' | 'forcing_conversion' | 'mate_pressure';
export type PuzzlePool = 'standard' | 'advanced_only';
export type PuzzleSourcePermissionStatus = 'unknown' | 'position-only' | 'permission-requested' | 'permission-granted';

export interface Puzzle {
  id: number;
  title: string;
  description: string;
  explanation: string;
  source: string;
  origin: PuzzleOrigin;
  sourceGameId: string | null;
  sourcePly: number | null;
  sourceLicense: string | null;
  sourceGameUrl: string | null;
  sourceAuthor: string | null;
  sourcePermissionStatus: PuzzleSourcePermissionStatus;
  theme: string;
  motif: string;
  tags: string[];
  positionKey: string;
  verification: PuzzleVerification;
  duplicateOf: number | null;
  difficultyScore: number;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  difficultyProfile: PuzzleDifficultyProfile;
  progressionStage: PuzzleProgressionStage;
  streakTier: PuzzleStreakTier;
  pool: PuzzlePool;
  minimumStreakRequired: number;
  reviewStatus: 'ship' | 'quarantine';
  reviewChecklist: PuzzleReviewChecklist;
  positionAuthority: PuzzlePositionAuthority;
  solutionAuthority: PuzzleSolutionAuthority;
  boardOrientation: PieceColor;
  pieceList: PuzzlePiecePlacement[];
  objective: string;
  whyPositionMatters: string;
  dependsOnCounting: boolean;
  ruleImpact: string;
  goal: PuzzleGoal;
  acceptedMoves: PuzzleAcceptedMove[];
  solutionLines: PuzzleSolutionLine[];
  hint1: string;
  hint2: string;
  keyIdea: string;
  commonWrongMove: PuzzleMoveReference | null;
  wrongMoveExplanation: string;
  takeaway: string;
  boardPosition: PuzzleBoardPosition;
  setupMoves?: PuzzleMoveReference[];
  sideToMove: PieceColor;
  toMove: PieceColor;
  board: Board;
  counting: CountingState | null;
  solution: PuzzleMoveReference[];
}

export interface PuzzlePoolDiagnostics {
  totalCandidates: number;
  validCandidates: number;
  shippedCandidates: number;
  rejectedCandidates: number;
  rejectionReasons: Array<{ reason: string; count: number }>;
  publishableByDifficulty?: Record<Puzzle['difficulty'], number>;
  publishableBySource?: {
    curated: number;
    generated: number;
  };
}

export interface PuzzlePublishAuditRow {
  id: number;
  title: string;
  sourceType: 'curated' | 'generated';
  sourceLicense: string | null;
  positionKey: string;
  duplicateOf: number | null;
  objective: string;
  motif: string;
  dependsOnCounting: boolean;
  verificationStatus: PuzzleVerificationStatus;
  multiPvGap: number | null;
  legalityStatus: 'valid' | 'invalid';
  validationErrors: string[];
  validationWarnings: string[];
  bestMove: PuzzleMoveReference | null;
  acceptedMoves: PuzzleAcceptedMove[];
  hint1: string;
  hint2: string;
  keyIdea: string;
  commonWrongMove: PuzzleMoveReference | null;
  wrongMoveExplanation: string;
  takeaway: string;
  publishable: boolean;
  classification: 'Keep' | 'Rewrite' | 'Reject';
  classificationReasons: string[];
}

export interface PuzzlePoolBreakdown {
  publishableByDifficulty: Record<Puzzle['difficulty'], number>;
  publishableBySource: {
    curated: number;
    generated: number;
  };
}

export interface PuzzleCandidateDraft extends Omit<
  Puzzle,
  | 'reviewStatus'
  | 'reviewChecklist'
  | 'origin'
  | 'sourceGameId'
  | 'sourcePly'
  | 'sourceLicense'
  | 'sourceGameUrl'
  | 'sourceAuthor'
  | 'sourcePermissionStatus'
  | 'tags'
  | 'positionKey'
  | 'verification'
  | 'duplicateOf'
  | 'difficultyScore'
  | 'difficultyProfile'
  | 'progressionStage'
  | 'streakTier'
  | 'pool'
  | 'minimumStreakRequired'
  | 'boardPosition'
  | 'positionAuthority'
  | 'solutionAuthority'
  | 'boardOrientation'
  | 'pieceList'
  | 'counting'
  | 'solution'
  | 'goal'
  | 'acceptedMoves'
  | 'solutionLines'
  | 'objective'
  | 'whyPositionMatters'
  | 'dependsOnCounting'
  | 'ruleImpact'
  | 'hint1'
  | 'hint2'
  | 'keyIdea'
  | 'commonWrongMove'
  | 'wrongMoveExplanation'
  | 'takeaway'
  | 'sideToMove'
> {
  origin?: PuzzleOrigin;
  sourceGameId?: string | null;
  sourcePly?: number | null;
  sourceLicense?: string | null;
  sourceGameUrl?: string | null;
  sourceAuthor?: string | null;
  sourcePermissionStatus?: Puzzle['sourcePermissionStatus'];
  tags?: string[];
  positionKey?: string;
  verification?: Puzzle['verification'];
  duplicateOf?: number | null;
  difficultyScore?: number;
  streakTier?: PuzzleStreakTier;
  sideToMove?: Puzzle['sideToMove'];
  boardOrientation?: Puzzle['boardOrientation'];
  counting?: Puzzle['counting'];
  dependsOnCounting?: boolean;
  solution?: Puzzle['solution'];
  goal?: Puzzle['goal'];
  acceptedMoves?: Puzzle['acceptedMoves'];
  solutionLines?: Puzzle['solutionLines'];
  objective?: string;
  whyPositionMatters?: string;
  ruleImpact?: string;
  hint1?: string;
  hint2?: string;
  keyIdea?: string;
  commonWrongMove?: Puzzle['commonWrongMove'];
  wrongMoveExplanation?: string;
  takeaway?: string;
}

export function hasPassingReviewChecklist(puzzle: Puzzle): boolean {
  return puzzle.reviewChecklist.themeClarity === 'pass' &&
    puzzle.reviewChecklist.teachingValue === 'pass' &&
    puzzle.reviewChecklist.duplicateRisk === 'clear';
}

export function isPuzzleReadyToShip(puzzle: Puzzle): boolean {
  return puzzle.reviewStatus === 'ship' && hasPassingReviewChecklist(puzzle);
}
