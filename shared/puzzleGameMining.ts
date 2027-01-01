import { centipawnToWinPercent, evaluatePosition } from './analysis';
import {
  cloneBoard,
  createInitialGameState,
  createPositionState,
  getAllLegalMoves,
  makeMove,
  posToAlgebraic,
} from './engine';
import { PIECE_VALUES } from './makrukEval';
import { finalizePuzzle } from './puzzleCatalog';
import { buildPuzzlePositionKey, derivePuzzleTags } from './puzzleMetadata';
import { assessPuzzleSoundness } from './puzzleSoundness';
import { validatePuzzle } from './puzzleValidation';
import type { Puzzle, PuzzleCandidateDraft } from './puzzleTypes';
import type { Board, GameState, Move, PieceColor } from './types';

const MATE_SCORE = 100000;
const MATE_SCORE_THRESHOLD = MATE_SCORE - 1000;
const DEFAULT_DEPTH = 2;
const DEFAULT_MIN_WINNING_CP = 200;
const DEFAULT_BLUNDER_SWING = 0.6;
const DEFAULT_UNIQUE_MOVE_GAP = 0.3;
const DEFAULT_MIN_SOLUTION_PLIES = 3;
const DEFAULT_MAX_SOLUTION_PLIES = 5;
const DEFAULT_MIN_SOURCE_MOVES = 16;
const DEFAULT_STARTING_ID = 20000;
const DEFAULT_REJECT_RESULT_REASONS = new Set(['agreement', 'max_plies', 'stopped']);
const MAX_SOLVER_ALREADY_WINNING_CP = 300;

export interface MinedGameSource {
  id: string;
  moves: Move[];
  source?: string;
  result?: string;
  resultReason?: string;
  rated?: boolean;
  whiteName?: string;
  blackName?: string;
  whiteRating?: number | null;
  blackRating?: number | null;
  sourceGameUrl?: string | null;
}

export interface GamePuzzleMiningOptions {
  startingId?: number;
  depth?: number;
  minSourceMoves?: number;
  minWinningCp?: number;
  blunderWinChanceSwing?: number;
  uniqueMoveWinChanceGap?: number;
  minSolutionPlies?: number;
  maxSolutionPlies?: number;
  maxCandidatesPerGame?: number;
  rejectResultReasons?: string[];
  allowResultReasons?: string[];
}

export interface MinedPuzzleEvidence {
  blunderPly: number;
  blunderMove: Move;
  blunderColor: PieceColor;
  evalBeforeCp: number;
  evalAfterCp: number;
  winChanceBefore: number;
  winChanceAfter: number;
  winChanceSwing: number;
  multiPvGap: number;
  solutionPlies: number;
  searchDepth: number;
}

export interface MinedGamePuzzle {
  draft: PuzzleCandidateDraft;
  puzzle: Puzzle;
  evidence: MinedPuzzleEvidence;
  sourceId: string;
  score: number;
  fingerprint: string;
  validationWarnings: string[];
}

interface RootMoveEvaluation {
  move: { from: Move['from']; to: Move['to'] };
  score: number;
  mateIn: number | null;
}

function isMateScore(score: number): boolean {
  return score >= MATE_SCORE_THRESHOLD;
}

function decodeMateIn(score: number): number | null {
  if (!isMateScore(score)) return null;
  return Math.max(1, Math.ceil((MATE_SCORE - score) / 2));
}

function winChances(score: number): number {
  if (isMateScore(score)) return 1;
  if (score <= -MATE_SCORE_THRESHOLD) return -1;
  return centipawnToWinPercent(score) / 50 - 1;
}

function materialCount(board: Board, color: PieceColor): number {
  let total = 0;

  for (const row of board) {
    for (const piece of row) {
      if (!piece || piece.type === 'K' || piece.color !== color) continue;
      total += PIECE_VALUES[piece.type];
    }
  }

  return total;
}

function materialDiff(board: Board, color: PieceColor): number {
  const opponent: PieceColor = color === 'white' ? 'black' : 'white';
  return materialCount(board, color) - materialCount(board, opponent);
}

function getOpponent(color: PieceColor): PieceColor {
  return color === 'white' ? 'black' : 'white';
}

function boardKey(board: Board, turn: PieceColor): string {
  return `${buildPuzzlePositionKey(board, turn, null)}:${turn}`;
}

function searchStateOf(state: GameState): GameState {
  return createPositionState(cloneBoard(state.board), state.turn, null);
}

function orderMovesForSearch(state: GameState): Array<{ from: Move['from']; to: Move['to'] }> {
  const moves = getAllLegalMoves(state.board, state.turn);

  return moves.sort((left, right) => {
    const leftTarget = state.board[left.to.row]?.[left.to.col];
    const rightTarget = state.board[right.to.row]?.[right.to.col];
    const leftGain = leftTarget ? PIECE_VALUES[leftTarget.type] : 0;
    const rightGain = rightTarget ? PIECE_VALUES[rightTarget.type] : 0;
    return rightGain - leftGain;
  });
}

function negamax(state: GameState, depth: number, alpha: number, beta: number, ply: number): number {
  if (state.gameOver) {
    if (state.isCheckmate) return -(MATE_SCORE - ply);
    return 0;
  }

  if (depth <= 0) {
    return Math.round(evaluatePosition(state.board, state.turn));
  }

  const moves = orderMovesForSearch(state);
  if (moves.length === 0) {
    return -(MATE_SCORE - ply);
  }

  let best = -Infinity;
  let currentAlpha = alpha;

  for (const move of moves) {
    const nextState = makeMove(state, move.from, move.to);
    if (!nextState) continue;

    const value = -negamax(nextState, depth - 1, -beta, -currentAlpha, ply + 1);
    if (value > best) best = value;
    if (best > currentAlpha) currentAlpha = best;
    if (currentAlpha >= beta) break;
  }

  return best === -Infinity ? -(MATE_SCORE - ply) : best;
}

export function rankPositionMoves(state: GameState, depth: number): RootMoveEvaluation[] {
  const searchState = searchStateOf(state);
  if (searchState.gameOver) return [];

  const ranked: RootMoveEvaluation[] = [];

  for (const move of orderMovesForSearch(searchState)) {
    const nextState = makeMove(searchState, move.from, move.to);
    if (!nextState) continue;

    let score: number;
    if (nextState.gameOver) {
      score = nextState.isCheckmate ? MATE_SCORE - 1 : 0;
    } else {
      score = -negamax(nextState, Math.max(0, depth - 1), -Infinity, Infinity, 1);
    }

    ranked.push({
      move,
      score,
      mateIn: decodeMateIn(score),
    });
  }

  return ranked.sort((left, right) => right.score - left.score);
}

function moveLabel(move: Move): string {
  return `${posToAlgebraic(move.from)}-${posToAlgebraic(move.to)}`;
}

function sideLabel(color: PieceColor): string {
  return color === 'white' ? 'White' : 'Black';
}

function classifyMinedTheme(
  finalState: GameState,
  winner: PieceColor,
  line: Move[],
): { theme: 'MateIn1' | 'MateIn2' | 'MateIn3' | 'Promotion' | 'Tactic'; mateIn: number | null } {
  if (finalState.isCheckmate && finalState.winner === winner) {
    const mateIn = Math.ceil(line.length / 2);
    return {
      theme: mateIn <= 1 ? 'MateIn1' : mateIn === 2 ? 'MateIn2' : 'MateIn3',
      mateIn,
    };
  }

  if (finalState.lastMove?.promotion) {
    return { theme: 'Promotion', mateIn: null };
  }

  return { theme: 'Tactic', mateIn: null };
}

function buildMinedDraftText(args: {
  theme: 'MateIn1' | 'MateIn2' | 'MateIn3' | 'Promotion' | 'Tactic';
  mateIn: number | null;
  winner: PieceColor;
  blunderColor: PieceColor;
  blunderMove: Move;
  firstMove: Move;
  sourceId: string;
  sourceGameUrl: string | null;
}): {
  title: string;
  description: string;
  explanation: string;
  motif: string;
  objective: string;
  whyPositionMatters: string;
  ruleImpact: string;
  hint1: string;
  hint2: string;
  keyIdea: string;
  wrongMoveExplanation: string;
  takeaway: string;
} {
  const solver = sideLabel(args.winner);
  const defender = sideLabel(getOpponent(args.winner));
  const blunderer = sideLabel(args.blunderColor);
  const blunder = moveLabel(args.blunderMove);
  const firstMove = moveLabel(args.firstMove);

  if (args.theme === 'MateIn1' || args.theme === 'MateIn2' || args.theme === 'MateIn3') {
    const mateIn = args.mateIn ?? 1;
    return {
      title: `Game-Blunder Mate in ${mateIn} (${args.sourceId})`,
      description: `${solver} to move. Find the checkmate in ${mateIn}.`,
      explanation: `The real game blunder ${blunder} left a mating net. The forcing line starting with ${firstMove} checkmates ${defender}.`,
      motif: `Mined from a real game blunder: forced mate in ${mateIn}`,
      objective: `${solver} to move. Force checkmate in ${mateIn} with the only winning line.`,
      whyPositionMatters: `${blunderer} played ${blunder} in the source game, which gave ${solver} a direct mating chance instead of a safe position.`,
      ruleImpact: 'No counting rule changes the result: the line ends in checkmate before any count expires.',
      hint1: 'Start by looking at the most forcing checks around the king.',
      hint2: 'Only one first move keeps the net closed; every quiet alternative lets the king escape.',
      keyIdea: 'Punish the opponent blunder by finding the forced mating continuation.',
      wrongMoveExplanation: 'The tempting alternatives miss the forcing check and allow the defending king to escape.',
      takeaway: 'When a real-game blunder exposes the king, force the mate before grabbing material.',
    };
  }

  if (args.theme === 'Promotion') {
    return {
      title: `Game-Blunder Promotion (${args.sourceId})`,
      description: `${solver} to move. Force the bia through to promotion.`,
      explanation: `After the real game blunder ${blunder}, the line starting with ${firstMove} clears the promotion path for the bia.`,
      motif: 'Mined from a real game blunder: forced promotion',
      objective: `${solver} to move. Promote the bia with the only winning continuation.`,
      whyPositionMatters: `${blunderer} played ${blunder} in the source game, which opened a promotion route for ${solver}.`,
      ruleImpact: 'No counting rule changes the result: the promotion lands before any count expires.',
      hint1: 'Look for the move that removes the defender of the promotion square.',
      hint2: 'The only first move forces the defender aside so the bia can reach the promotion square.',
      keyIdea: 'Convert the opponent blunder by forcing a bia through to promotion.',
      wrongMoveExplanation: 'The tempting alternatives leave the promotion square guarded and let the defense hold.',
      takeaway: 'When a blunder opens a promotion lane, force the bia through immediately.',
    };
  }

  return {
    title: `Game-Blunder Tactic (${args.sourceId})`,
    description: `${solver} to move. Win a full piece with the only winning tactic.`,
    explanation: `The real game blunder ${blunder} left a decisive tactic. The line starting with ${firstMove} wins material for ${solver}.`,
    motif: 'Mined from a real game blunder: decisive material win',
    objective: `${solver} to move. Win a full piece with the only winning tactic in the position.`,
    whyPositionMatters: `${blunderer} played ${blunder} in the source game, which handed ${solver} a tactical material win.`,
    ruleImpact: 'No counting rule changes the result: the material win is decided inside the forcing line.',
    hint1: 'Start with the most forcing move, beginning with captures and checks.',
    hint2: 'Only one first move keeps the winning tactic; every alternative lets the defense escape.',
    keyIdea: 'Punish the opponent blunder with the only move that wins material cleanly.',
    wrongMoveExplanation: 'The tempting alternatives let the defender reorganize and keep the material balance intact.',
    takeaway: 'When the opponent blunders, find the forcing punishment before counting material.',
  };
}

function createMinedPuzzle(args: {
  state: GameState;
  winner: PieceColor;
  setupMoves: Move[];
  line: Move[];
  source: MinedGameSource;
  startingId: number;
  depth: number;
  evidence: MinedPuzzleEvidence;
  finalState: GameState;
}): MinedGamePuzzle | null {
  const { state, winner, setupMoves, line, source } = args;
  const themeInfo = classifyMinedTheme(args.finalState, winner, line);
  const firstMove = line[0];
  const sourceLabel = source.source ?? `Saved game ${source.id}`;
  const plyLabel = setupMoves.length;
  const copy = buildMinedDraftText({
    theme: themeInfo.theme,
    mateIn: themeInfo.mateIn,
    winner,
    blunderColor: args.evidence.blunderColor,
    blunderMove: args.evidence.blunderMove,
    firstMove,
    sourceId: source.id,
    sourceGameUrl: source.sourceGameUrl ?? null,
  });
  const sourceWithPly = `${sourceLabel} (ply ${plyLabel})`;
  const tags = derivePuzzleTags({
    theme: themeInfo.theme,
    difficulty: line.length >= 5 ? 'advanced' : line.length >= 3 ? 'intermediate' : 'beginner',
    source: sourceWithPly,
    motif: copy.motif,
    board: state.board,
    toMove: winner,
    solution: line,
    tags: ['real-game', 'blunder-punishment', 'mined-from-game'],
  });
  const difficulty = line.length >= 5 ? 'advanced' : line.length >= 3 ? 'intermediate' : 'beginner';

  const draft: PuzzleCandidateDraft = {
    id: args.startingId,
    title: copy.title,
    description: copy.description,
    explanation: copy.explanation,
    source: sourceWithPly,
    origin: 'real-game',
    sourceGameId: source.id,
    sourcePly: plyLabel,
    sourceLicense: 'internal-real-game',
    sourceGameUrl: source.sourceGameUrl ?? null,
    theme: themeInfo.theme,
    motif: copy.motif,
    tags,
    positionKey: buildPuzzlePositionKey(state.board, winner, null),
    verification: {
      engineSource: 'local',
      searchDepth: args.depth,
      searchNodes: null,
      multiPvGap: Math.round(args.evidence.multiPvGap * 100),
      onlyMoveChainLength: line.length,
      countCriticality: 'none',
      verificationStatus: 'solver_verified',
    },
    duplicateOf: null,
    difficulty,
    streakTier: themeInfo.theme === 'MateIn1' || themeInfo.theme === 'MateIn2' || themeInfo.theme === 'MateIn3'
      ? 'mate_pressure'
      : difficulty === 'beginner'
        ? 'foundation'
        : difficulty === 'intermediate'
          ? 'practical_attack'
          : 'forcing_conversion',
    toMove: winner,
    board: cloneBoard(state.board),
    setupMoves: setupMoves.map(move => ({
      from: { ...move.from },
      to: { ...move.to },
    })),
    solution: line.map(move => ({
      from: { ...move.from },
      to: { ...move.to },
    })),
  };

  const puzzle = finalizePuzzle({
    ...draft,
    sideToMove: winner,
    toMove: winner,
    dependsOnCounting: false,
    objective: copy.objective,
    whyPositionMatters: copy.whyPositionMatters,
    ruleImpact: copy.ruleImpact,
    hint1: copy.hint1,
    hint2: copy.hint2,
    keyIdea: copy.keyIdea,
    wrongMoveExplanation: copy.wrongMoveExplanation,
    takeaway: copy.takeaway,
    commonWrongMove: null,
    reviewStatus: 'quarantine',
    reviewChecklist: {
      themeClarity: 'unreviewed',
      teachingValue: 'unreviewed',
      duplicateRisk: 'unreviewed',
      reviewNotes: '',
    },
  });

  const validation = validatePuzzle(puzzle);
  if (validation.errors.length > 0) {
    return null;
  }

  const soundness = assessPuzzleSoundness(puzzle);
  if (!soundness.sound) {
    return null;
  }

  return {
    draft,
    puzzle,
    evidence: args.evidence,
    sourceId: source.id,
    score: Math.round(args.evidence.winChanceSwing * 1000 + args.evidence.multiPvGap * 500),
    fingerprint: puzzle.positionKey,
    validationWarnings: validation.warnings,
  };
}

function cookWinningLine(
  startState: GameState,
  winner: PieceColor,
  options: {
    depth: number;
    minWinningCp: number;
    uniqueMoveGap: number;
    minSolutionPlies: number;
    maxSolutionPlies: number;
  },
): { line: Move[]; finalState: GameState; multiPvGap: number } | null {
  let state = searchStateOf(startState);
  const line: Move[] = [];
  const startMaterial = materialDiff(state.board, winner);
  let firstMoveGap: number | null = null;
  let resolved: { line: Move[]; finalState: GameState; multiPvGap: number } | null = null;

  for (let step = 0; step < options.maxSolutionPlies; step += 1) {
    if (state.gameOver) return resolved;

    const ranked = rankPositionMoves(state, options.depth);
    if (ranked.length === 0) return resolved;

    const best = ranked[0];
    const solverTurn = state.turn === winner;

    if (solverTurn) {
      if (best.score < options.minWinningCp && best.mateIn === null) return resolved;

      if (ranked.length > 1) {
        const gap = winChances(best.score) - winChances(ranked[1].score);
        const onlyMateInOne = best.mateIn === 1 && ranked[1].score < options.minWinningCp;
        if (gap < options.uniqueMoveGap && !onlyMateInOne) return resolved;
        if (firstMoveGap === null) firstMoveGap = gap;
      } else if (firstMoveGap === null) {
        firstMoveGap = 1;
      }
    }

    line.push(best.move);
    const nextState = makeMove(state, best.move.from, best.move.to);
    if (!nextState) return resolved;
    state = nextState;

    if (solverTurn) {
      if (state.gameOver) {
        if (state.isCheckmate && state.winner === winner) {
          return { line: line.slice(), finalState: state, multiPvGap: firstMoveGap ?? 1 };
        }
        return resolved;
      }

      const materialSwing = materialDiff(state.board, winner) - startMaterial;
      const promoted = Boolean(state.lastMove?.promotion);

      if (materialSwing >= 200 || promoted) {
        const completion = {
          line: line.slice(),
          finalState: state,
          multiPvGap: firstMoveGap ?? 1,
        };
        if (line.length >= options.minSolutionPlies) {
          return completion;
        }
        resolved = resolved ?? completion;
      }
    } else if (state.gameOver) {
      return resolved;
    }
  }

  return resolved;
}

export function minePuzzlesFromGame(
  source: MinedGameSource,
  options: GamePuzzleMiningOptions = {},
): MinedGamePuzzle[] {
  const depth = Math.max(1, options.depth ?? DEFAULT_DEPTH);
  const minWinningCp = options.minWinningCp ?? DEFAULT_MIN_WINNING_CP;
  const blunderSwing = options.blunderWinChanceSwing ?? DEFAULT_BLUNDER_SWING;
  const uniqueMoveGap = options.uniqueMoveWinChanceGap ?? DEFAULT_UNIQUE_MOVE_GAP;
  const minSolutionPlies = options.minSolutionPlies ?? DEFAULT_MIN_SOLUTION_PLIES;
  const maxSolutionPlies = options.maxSolutionPlies ?? DEFAULT_MAX_SOLUTION_PLIES;
  const maxCandidates = options.maxCandidatesPerGame ?? 2;
  const startingId = options.startingId ?? DEFAULT_STARTING_ID;
  const minSourceMoves = options.minSourceMoves ?? DEFAULT_MIN_SOURCE_MOVES;
  const rejectReasons = new Set(options.rejectResultReasons ?? [...DEFAULT_REJECT_RESULT_REASONS]);
  const allowReasons = options.allowResultReasons ? new Set(options.allowResultReasons) : null;

  if (source.moves.length < minSourceMoves) return [];
  if (allowReasons && source.resultReason && !allowReasons.has(source.resultReason)) return [];
  if (source.resultReason && rejectReasons.has(source.resultReason)) return [];

  let state = createInitialGameState(0, 0);
  let scoreForMoverBefore: number | null = null;
  const seenPositions = new Set<string>();
  const seenPositionKeys = new Set<string>();
  const mined: MinedGamePuzzle[] = [];

  for (let index = 0; index < source.moves.length; index += 1) {
    if (state.gameOver) break;

    const mover = state.turn;

    if (scoreForMoverBefore === null) {
      const initialRanked = rankPositionMoves(state, depth);
      if (initialRanked.length === 0) break;
      scoreForMoverBefore = initialRanked[0].score;
    }

    const nextState = makeMove(state, source.moves[index].from, source.moves[index].to);
    if (!nextState) break;

    const nextPositionKey = boardKey(nextState.board, nextState.turn);
    const isRepetition = seenPositions.has(nextPositionKey);
    seenPositions.add(nextPositionKey);

    const nextRanked = nextState.gameOver ? [] : rankPositionMoves(nextState, depth);
    const evalAfter = nextState.gameOver
      ? nextState.isCheckmate
        ? MATE_SCORE
        : 0
      : nextRanked[0]?.score ?? 0;

    if (!nextState.gameOver && !isRepetition && nextRanked.length >= 2) {
      const evalBeforeForNext = -scoreForMoverBefore;
      const winChanceBefore = winChances(evalBeforeForNext);
      const winChanceAfter = winChances(evalAfter);
      const swing = winChanceAfter - winChanceBefore;
      const blundererAlreadyWinning = scoreForMoverBefore > MAX_SOLVER_ALREADY_WINNING_CP && !isMateScore(scoreForMoverBefore);
      const winnerAlreadyUpMaterial = materialDiff(nextState.board, nextState.turn) > 0;

      if (
        !blundererAlreadyWinning &&
        !winnerAlreadyUpMaterial &&
        evalAfter >= minWinningCp &&
        swing >= blunderSwing
      ) {
        const cooked = cookWinningLine(nextState, nextState.turn, {
          depth,
          minWinningCp,
          uniqueMoveGap,
          minSolutionPlies,
          maxSolutionPlies,
        });

        if (cooked) {
          const positionKey = buildPuzzlePositionKey(nextState.board, nextState.turn, null);
          if (!seenPositionKeys.has(positionKey)) {
            const evidence: MinedPuzzleEvidence = {
              blunderPly: index + 1,
              blunderMove: { from: { ...source.moves[index].from }, to: { ...source.moves[index].to } },
              blunderColor: mover,
              evalBeforeCp: evalBeforeForNext,
              evalAfterCp: evalAfter,
              winChanceBefore,
              winChanceAfter,
              winChanceSwing: swing,
              multiPvGap: cooked.multiPvGap,
              solutionPlies: cooked.line.length,
              searchDepth: depth,
            };

            const minedCandidate = createMinedPuzzle({
              state: nextState,
              winner: nextState.turn,
              setupMoves: source.moves.slice(0, index + 1),
              line: cooked.line,
              source,
              startingId: startingId + mined.length,
              depth,
              evidence,
              finalState: cooked.finalState,
            });

            if (minedCandidate) {
              seenPositionKeys.add(positionKey);
              mined.push(minedCandidate);
            }
          }
        }
      }
    }

    state = nextState;
    if (state.gameOver) break;

    scoreForMoverBefore = state.turn === mover
      ? scoreForMoverBefore
      : nextRanked.length > 0
        ? nextRanked[0].score
        : 0;
  }

  return mined
    .sort((left, right) => right.score - left.score || left.evidence.blunderPly - right.evidence.blunderPly)
    .slice(0, maxCandidates)
    .map((candidate, offset) => ({
      ...candidate,
      draft: { ...candidate.draft, id: startingId + offset },
      puzzle: { ...candidate.puzzle, id: startingId + offset },
    }));
}

export function minePuzzlesFromGames(
  sources: MinedGameSource[],
  options: GamePuzzleMiningOptions = {},
): MinedGamePuzzle[] {
  const startingId = options.startingId ?? DEFAULT_STARTING_ID;
  const seenKeys = new Set<string>();
  const mined: MinedGamePuzzle[] = [];
  let nextId = startingId;

  for (const source of sources) {
    const candidates = minePuzzlesFromGame(source, {
      ...options,
      startingId: nextId,
    });

    for (const candidate of candidates) {
      if (seenKeys.has(candidate.fingerprint)) continue;
      seenKeys.add(candidate.fingerprint);
      mined.push(candidate);
      nextId += 1;
    }
  }

  return mined;
}

export { moveLabel as formatMinedMoveLabel };
