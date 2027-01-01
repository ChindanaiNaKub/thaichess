import type { Puzzle, PuzzleCandidateDraft, PuzzleStreakTier } from './puzzleTypes';
import { finalizePuzzle } from './puzzleCatalog';
import { GENERATED_PUZZLE_CANDIDATE_DRAFTS } from './generatedPuzzleCandidates';
import { isCountingTheme, isDefensiveTheme, isMateTheme, isPromotionTheme, isTacticalTheme } from './puzzleThemes';
import type { Board, PieceColor, PieceType, Position } from './types';

export type { PuzzleCandidateDraft };

export function createImportedPuzzleCandidate(draft: PuzzleCandidateDraft): Puzzle {
  return finalizePuzzle({
    ...draft,
    reviewStatus: 'quarantine',
    reviewChecklist: {
      themeClarity: 'unreviewed',
      teachingValue: 'unreviewed',
      duplicateRisk: 'unreviewed',
      reviewNotes: '',
    },
  });
}

function getSolverLabel(sideToMove: Puzzle['sideToMove']): string {
  return sideToMove === 'white' ? 'White' : 'Black';
}

function getDefenderLabel(sideToMove: Puzzle['sideToMove']): string {
  return sideToMove === 'white' ? 'Black' : 'White';
}

function getSolutionMoveCount(draft: Pick<PuzzleCandidateDraft, 'solution'>): number {
  return Math.max(1, Math.ceil((draft.solution?.length ?? 1) / 2));
}

function candidateSquare(name: string): Position {
  return {
    col: name.charCodeAt(0) - 97,
    row: parseInt(name[1], 10) - 1,
  };
}

function candidateMove(from: string, to: string): { from: Position; to: Position } {
  return {
    from: candidateSquare(from),
    to: candidateSquare(to),
  };
}

function candidateLine(...steps: string[]): Array<{ from: Position; to: Position }> {
  return steps.map((step) => {
    const [from, to] = step.split('-');
    if (!from || !to) {
      throw new Error(`Invalid editorial line step: ${step}`);
    }

    return candidateMove(from, to);
  });
}

function candidateBoard(...placements: Array<[string, PieceType, PieceColor]>): Board {
  const board: Board = Array.from({ length: 8 }, () => Array(8).fill(null));

  for (const [squareName, type, color] of placements) {
    const { row, col } = candidateSquare(squareName);
    board[row][col] = { type, color };
  }

  return board;
}

function deriveGeneratedObjective(draft: PuzzleCandidateDraft): string {
  const sideToMove = draft.sideToMove ?? draft.toMove;
  const solver = getSolverLabel(sideToMove);
  const defender = getDefenderLabel(sideToMove);
  const moveCount = getSolutionMoveCount(draft);

  if (isMateTheme(draft.theme)) {
    return `Checkmate ${defender} in ${moveCount} move${moveCount === 1 ? '' : 's'} with the only forcing line.`;
  }

  if (isDefensiveTheme(draft.theme)) {
    return `${solver} to move. Find the only defensive move that preserves the draw.`;
  }

  if (isCountingTheme(draft.theme)) {
    return `${solver} to move. Find the only move that preserves the Makruk result before counting changes it.`;
  }

  if (isPromotionTheme(draft.theme)) {
    return `${solver} to move. Find the only move that forces promotion or preserves the promotion plan.`;
  }

  if (isTacticalTheme(draft.theme)) {
    return `${solver} to move. Find the only move that preserves the tactical win and does not let ${defender} reorganize.`;
  }

  return `${solver} to move. Find the only move that preserves the published objective.`;
}

function deriveGeneratedHint1(draft: PuzzleCandidateDraft): string {
  if (draft.tags?.includes('mate-preparation')) {
    return 'Look for the move that seals key squares before the final mate appears.';
  }

  if (isMateTheme(draft.theme)) {
    return 'Look for the forcing check first.';
  }

  if (isDefensiveTheme(draft.theme)) {
    return 'Start by asking which move leaves the opponent with the fewest useful threats.';
  }

  if (isCountingTheme(draft.theme)) {
    return 'Count before you move. Makruk timing matters here.';
  }

  if (isPromotionTheme(draft.theme)) {
    return 'Look for the move that keeps the promotion route alive.';
  }

  return 'Look for the forcing move before you count material.';
}

function deriveGeneratedHint2(draft: PuzzleCandidateDraft): string {
  if (draft.tags?.includes('mate-preparation')) {
    return 'The right move does not mate immediately, but it leaves the defender with a collapsing king net and no healthy regrouping move.';
  }

  if (isMateTheme(draft.theme)) {
    return 'Do not cash out for small material if it gives the defender a second reply or an escape square.';
  }

  if (isDefensiveTheme(draft.theme)) {
    return 'A decent move is not enough. Only the move that shuts down the opponent’s best continuation will hold.';
  }

  if (isCountingTheme(draft.theme)) {
    return 'The right move must respect Sak Mak or Sak Kradan. A slow improvement can still fail the real objective.';
  }

  if (isPromotionTheme(draft.theme)) {
    return 'Material grabs that delay promotion are usually wrong if they let the defender regroup.';
  }

  return 'Reject tempting captures that release pressure or give the defender time to untangle.';
}

function deriveGeneratedKeyIdea(draft: PuzzleCandidateDraft): string {
  if (draft.tags?.includes('mate-preparation')) {
    return 'Strong Makruk attacking puzzles often start by restricting squares first, then cashing in once every defense points to the same mating net.';
  }

  if (isMateTheme(draft.theme)) {
    return 'The winning move is the one that keeps the attack forcing and reduces the defender to a single plan.';
  }

  if (isDefensiveTheme(draft.theme)) {
    return 'Defensive Makruk puzzles are about exact survival, not activity for its own sake.';
  }

  if (isCountingTheme(draft.theme)) {
    return 'Makruk counting can change a winning-looking position into a draw, so the move must preserve the real rule-aware result.';
  }

  if (isPromotionTheme(draft.theme)) {
    return 'Promotion puzzles are about preserving the conversion route, not collecting side material.';
  }

  return 'The best move is the one that preserves the tactic and the initiative at the same time.';
}

function deriveGeneratedWhyPositionMatters(draft: PuzzleCandidateDraft): string {
  return draft.whyPositionMatters ??
    `${draft.motif} appears here in a real Makruk game structure, so the puzzle should teach an exact decision rather than a loose material grab.`;
}

function deriveGeneratedRuleImpact(draft: PuzzleCandidateDraft): string {
  if (draft.dependsOnCounting || draft.counting) {
    return draft.ruleImpact ?? 'Counting affects this position, so the puzzle must be judged with Sak Mak or Sak Kradan awareness instead of raw material alone.';
  }

  return draft.ruleImpact ?? 'No counting issue changes the result here; the puzzle is decided by legal Makruk movement, king safety, and exact tactical force.';
}

function deriveGeneratedWrongMoveExplanation(draft: PuzzleCandidateDraft): string {
  if (draft.tags?.includes('mate-preparation')) {
    return draft.wrongMoveExplanation ??
      'That move looks active, but it does not tighten the king net. The defender keeps extra squares or a healthier regrouping move, so the mating idea never becomes forced.';
  }

  return draft.wrongMoveExplanation ??
    'That move may look active or win small material, but it does not preserve the published objective and gives the defender time to reorganize.';
}

function deriveGeneratedTakeaway(draft: PuzzleCandidateDraft): string {
  return draft.takeaway ??
    `The ${draft.motif.toLowerCase()} only works if you keep the initiative and preserve the exact Makruk objective.`;
}

function createGeneratedPuzzleCandidate(draft: PuzzleCandidateDraft): Puzzle {
  return finalizePuzzle({
    ...draft,
    sideToMove: draft.sideToMove ?? draft.toMove,
    origin: draft.origin ?? 'engine-generated',
    objective: draft.objective ?? deriveGeneratedObjective(draft),
    whyPositionMatters: deriveGeneratedWhyPositionMatters(draft),
    ruleImpact: deriveGeneratedRuleImpact(draft),
    hint1: draft.hint1 ?? deriveGeneratedHint1(draft),
    hint2: draft.hint2 ?? deriveGeneratedHint2(draft),
    keyIdea: draft.keyIdea ?? deriveGeneratedKeyIdea(draft),
    wrongMoveExplanation: deriveGeneratedWrongMoveExplanation(draft),
    takeaway: deriveGeneratedTakeaway(draft),
    reviewStatus: 'ship',
    reviewChecklist: {
      themeClarity: 'pass',
      teachingValue: 'pass',
      duplicateRisk: 'clear',
      reviewNotes: 'Auto-promoted generated candidate: explicit source, replay-backed position, and publish-gate validation required.',
    },
  });
}

function createReviewedImportedPuzzleCandidate(draft: PuzzleCandidateDraft, reviewNotes: string): Puzzle {
  return finalizePuzzle({
    ...draft,
    sideToMove: draft.sideToMove ?? draft.toMove,
    origin: 'engine-generated',
    reviewStatus: 'ship',
    reviewChecklist: {
      themeClarity: 'pass',
      teachingValue: 'pass',
      duplicateRisk: 'clear',
      reviewNotes,
    },
  });
}

type EditorialLiveOverride = Pick<
  PuzzleCandidateDraft,
  'title' | 'description' | 'explanation' | 'source' | 'motif' | 'difficulty' | 'difficultyScore'
> & {
  tags: string[];
  streakTier: PuzzleStreakTier;
};

type EditorialLiveManualDraft = PuzzleCandidateDraft & {
  tags: string[];
  streakTier: PuzzleStreakTier;
};

type ManualReviewDraft = PuzzleCandidateDraft & {
  tags: string[];
};

const EDITORIAL_LIVE_OVERRIDES = new Map<number, EditorialLiveOverride>([
  [9004, {
    title: 'Practical Fork Through the Shell',
    description: 'Win material in 2. Start with the fork that attacks the king and the rook, then collect it after White answers.',
    explanation: 'The first move creates the fork, but the real point is the next turn: after White responds, the same knight still collects the rook cleanly.',
    source: 'Editorial training collection · reviewed practical fragment',
    motif: 'Practical Ma fork that wins the khon',
    difficulty: 'intermediate',
    difficultyScore: 1288,
    tags: ['editorial-live', 'reviewed-practical', 'fork', 'real-game', 'middlegame'],
    streakTier: 'foundation',
  }],
  [9018, {
    title: 'Box the Piece Before You Cash In',
    description: 'Win material in 2. Restrict the trapped piece first, then collect it after the replies run dry.',
    explanation: 'The key Makruk lesson is prophylaxis: do not grab too early when one restricting move makes the win certain.',
    source: 'Editorial training collection · reviewed practical fragment',
    motif: 'Restriction before capture',
    difficulty: 'advanced',
    difficultyScore: 1700,
    tags: ['editorial-live', 'reviewed-practical', 'trap-conversion', 'quiet-but-forcing'],
    streakTier: 'forcing_conversion',
  }],
  [9023, {
    title: 'Take the Loose Knight, Keep the Initiative',
    description: 'Win material in 2. Start with the forcing line that punishes the loose knight without giving counterplay.',
    explanation: 'Loose-piece tactics are strongest when the first move keeps the initiative; otherwise the defender may still regroup.',
    source: 'Editorial training collection · reviewed practical fragment',
    motif: 'Loose-piece punishment',
    difficulty: 'advanced',
    difficultyScore: 1620,
    tags: ['editorial-live', 'reviewed-practical', 'hanging-piece', 'forcing-sequence'],
    streakTier: 'forcing_conversion',
  }],
  [9002, {
    title: 'Fork the Khun, Then Collect',
    description: 'Win material in 2. Jump the Ma in with check so the Khun must move, then take the Ruea.',
    explanation: 'The fork works because the check comes first: White has to answer the Khun before saving the Ruea.',
    source: 'Editorial training collection · reviewed practical fragment',
    motif: 'Check-first Ma fork',
    difficulty: 'intermediate',
    difficultyScore: 1110,
    tags: ['editorial-live', 'reviewed-practical', 'fork', 'forcing-check', 'middlegame'],
    streakTier: 'practical_attack',
  }],
]);

const EDITORIAL_MANUAL_DRAFTS: EditorialLiveManualDraft[] = [
  {
    id: 9100,
    title: 'Seal The H-File, Then Mate',
    description: 'White to move. Start with the rook move that fences the black king in, then finish on the next move.',
    explanation: 'Rh6+ is the point. The rook does not mate yet, but it blocks the king’s path, forces Kg8, and only then does Ra8# land because every flight square is already fenced off.',
    source: 'Editorial training collection · reviewed practical fragment',
    theme: 'MateIn2',
    motif: 'Rook barrier before mate',
    difficulty: 'intermediate',
    difficultyScore: 1380,
    streakTier: 'mate_pressure',
    objective: 'Checkmate Black in two moves with the rook barrier that removes the last escape squares.',
    whyPositionMatters: 'This is the kind of Makruk attack strong players actually remember: one rook steps in to block the Khun before the second rook gives mate.',
    dependsOnCounting: false,
    ruleImpact: 'No counting issue applies. The puzzle is about rook coordination, forced king geometry, and exact mating squares.',
    goal: {
      kind: 'checkmate',
      result: 'white-win',
      reason: 'checkmate',
    },
    acceptedMoves: [
      {
        move: candidateMove('g6', 'h6'),
        lineId: 'main',
        explanation: 'Rh6+ is the only move that forces the king onto g8 while the other rook keeps the final back-rank mate ready.',
      },
    ],
    solutionLines: [
      {
        id: 'main',
        label: 'Rook barrier and finish',
        moves: candidateLine('g6-h6', 'h8-g8', 'a7-a8'),
        outcome: {
          result: 'white-win',
          reason: 'checkmate',
          explanation: 'The h-file rook fences off the escape squares first, and Ra8# finishes once the king is pushed to g8.',
        },
      },
    ],
    solution: candidateLine('g6-h6', 'h8-g8', 'a7-a8'),
    commonWrongMove: candidateMove('a7', 'a8'),
    hint1: 'Use one rook to shut the king in before you look for the final mate.',
    hint2: 'The best move checks, but its real job is to take away h7 and support the back-rank finish.',
    keyIdea: 'Makruk rook mates often come in two steps: one rook seals the escape route, and the other rook lands the final check.',
    wrongMoveExplanation: 'Rxa8+ looks natural because it wins a rook with check, but it removes the coordination. Black keeps extra flight squares and the clean mate disappears.',
    takeaway: 'Do not rush to cash out a rook if a preparatory rook move can fence the king in first.',
    toMove: 'white',
    sideToMove: 'white',
    board: candidateBoard(
      ['f6', 'K', 'white'],
      ['a7', 'R', 'white'],
      ['g6', 'R', 'white'],
      ['h8', 'K', 'black'],
      ['a8', 'R', 'black'],
    ),
    tags: ['editorial-live', 'reviewed-practical', 'mate-preparation', 'rook-barrier', 'mating-net', 'forcing-check'],
  },
  {
    id: 9101,
    title: 'Mate Before The Count Closes',
    description: 'White to move. Sak Mak is nearly over, so only the direct mating move keeps the win alive.',
    explanation: 'Rh8# ends the game before Black can spend the last count. Any slower move lets the counting rule rescue the defender.',
    source: 'Editorial training collection · reviewed counted ending',
    theme: 'WinBeforeCountExpires',
    motif: 'Final attack before Sak Mak draw',
    difficulty: 'intermediate',
    difficultyScore: 1440,
    streakTier: 'mate_pressure',
    objective: 'Checkmate now before Black reaches the last counted Sak Mak move.',
    whyPositionMatters: 'This is pure Makruk texture: a rook ending that looks trivially winning is only a real win if you respect the count and finish on time.',
    dependsOnCounting: true,
    ruleImpact: 'Counting matters here. Sak Mak is already active at 15 of 16 counted moves for the stronger side, so any move that is not mate throws away the win.',
    goal: {
      kind: 'checkmate',
      result: 'white-win',
      reason: 'win_before_count',
    },
    acceptedMoves: [
      {
        move: candidateMove('h7', 'h8'),
        lineId: 'main',
        explanation: 'Rh8# is the only move that wins before the count closes.',
      },
    ],
    solutionLines: [
      {
        id: 'main',
        label: 'Beat the count',
        moves: candidateLine('h7-h8'),
        outcome: {
          result: 'white-win',
          reason: 'win_before_count',
          explanation: 'White mates immediately, so the Sak Mak count never reaches the draw phase.',
        },
      },
    ],
    solution: candidateLine('h7-h8'),
    commonWrongMove: candidateMove('f6', 'e6'),
    hint1: 'Count first. You do not have time for a waiting move.',
    hint2: 'If the move does not finish the game immediately, Black survives by rule instead of by board play.',
    keyIdea: 'In Makruk, a winning rook ending can still be a draw if the count is about to close.',
    wrongMoveExplanation: 'A quiet king move feels safe, but it burns the last useful tempo. Black reaches the count limit and the win disappears.',
    takeaway: 'Always ask whether the count leaves enough time for the finish.',
    toMove: 'white',
    sideToMove: 'white',
    counting: {
      active: true,
      type: 'pieces_honor',
      countingColor: 'black',
      strongerColor: 'white',
      currentCount: 15,
      startCount: 3,
      limit: 16,
      finalAttackPending: false,
    },
    board: candidateBoard(
      ['f6', 'K', 'white'],
      ['h7', 'R', 'white'],
      ['f8', 'K', 'black'],
    ),
    tags: ['editorial-live', 'reviewed-practical', 'count-pressure', 'mate-finish', 'count-critical'],
  },
  {
    id: 9102,
    title: 'Interfere, Invade, Mate',
    description: 'White to move. Do not grab side material; use the interference move that forces the mating net.',
    explanation: 'Nd6+ is the only move that drags the defender away from the kingside shell. Once Black is forced to recapture, the rook invasion on f8 becomes forcing and the final mate appears.',
    source: 'Facebook photo source (credited by community contributor)',
    sourceGameUrl: 'https://www.facebook.com/photo/?fbid=963382199531406&set=a.143857031483931',
    sourceLicense: 'community-attribution',
    origin: 'curated-manual',
    theme: 'MateIn3',
    motif: 'Interference before rook invasion',
    difficulty: 'advanced',
    difficultyScore: 1840,
    streakTier: 'mate_pressure',
    objective: 'Checkmate Black in three moves with the only interference move that keeps the mating net alive.',
    whyPositionMatters: 'This is the kind of Makruk puzzle that feels like real attacking play: you refuse a tempting capture, interfere with the short-range defender, then bring the rook through for mate.',
    dependsOnCounting: false,
    ruleImpact: 'No counting issue applies. The line is decided by interference, forced recapture, and a coordinated mating net.',
    goal: {
      kind: 'checkmate',
      result: 'white-win',
      reason: 'checkmate',
    },
    acceptedMoves: [
      {
        move: candidateMove('f5', 'd6'),
        lineId: 'main',
        explanation: 'Nd6+ is the only move that forces the recapture and strips Black of the defender that was holding the rook line together.',
      },
    ],
    solutionLines: [
      {
        id: 'main',
        label: 'Interference mate',
        moves: candidateLine('f5-d6', 'e7-d6', 'f3-f8', 'g8-f8', 'e6-g7'),
        outcome: {
          result: 'white-win',
          reason: 'checkmate',
          explanation: 'White mates after the interference check, the forced recapture, and the rook invasion on f8.',
        },
      },
    ],
    solution: candidateLine('f5-d6', 'e7-d6', 'f3-f8', 'g8-f8', 'e6-g7'),
    commonWrongMove: candidateMove('e6', 'd8'),
    hint1: 'Start with the move that forces a defender onto the wrong square.',
    hint2: 'The rook only becomes decisive after Black is compelled to recapture on d6.',
    keyIdea: 'In strong Makruk attacks, a preparatory interference move often matters more than grabbing loose material immediately.',
    wrongMoveExplanation: 'Nxd8 wins a side piece, but it abandons the interference. Black keeps enough defenders to survive and the mating net never becomes forced.',
    takeaway: 'The strongest attacking move is often the one that removes a defender’s choice before the rook comes through.',
    toMove: 'white',
    sideToMove: 'white',
    board: candidateBoard(
      ['a7', 'R', 'white'],
      ['e6', 'N', 'white'],
      ['c5', 'P', 'white'],
      ['f5', 'N', 'white'],
      ['c3', 'K', 'white'],
      ['f3', 'R', 'white'],
      ['b8', 'R', 'black'],
      ['d8', 'M', 'black'],
      ['e8', 'K', 'black'],
      ['e7', 'S', 'black'],
      ['f8', 'S', 'black'],
      ['g8', 'R', 'black'],
    ),
    tags: ['editorial-live', 'reviewed-practical', 'mate-preparation', 'interference', 'rook-invasion', 'forcing-sequence'],
  },
  {
    id: 9103,
    title: 'Fork Through The Shell',
    description: 'White to move. Find the only Ma fork that checks the Khun and wins the trapped Ruea next.',
    explanation: 'Nf6+ is forcing, and after the only king move the Ma lands on h7 to collect the Ruea.',
    source: 'Editorial training collection · reviewed practical fragment',
    theme: 'Fork',
    motif: 'Ma fork',
    difficulty: 'intermediate',
    difficultyScore: 1160,
    streakTier: 'forcing_conversion',
    objective: 'Win the black Ruea with the only forcing Ma fork.',
    whyPositionMatters: 'This is a practical Makruk middlegame shell, not an empty fork diagram. White must use a forcing jump before Black untangles the clustered defense.',
    dependsOnCounting: false,
    ruleImpact: 'No counting issue applies. The puzzle is judged by Makruk movement and tactical force.',
    goal: {
      kind: 'material-win',
      result: 'white-win',
      reason: 'material_win',
      minMaterialSwing: 500,
    },
    acceptedMoves: [
      {
        move: candidateMove('e4', 'f6'),
        lineId: 'main',
        explanation: 'The Ma jump to f6 is the only move that checks the Khun and attacks the Ruea on h7 at the same time.',
      },
    ],
    solutionLines: [
      {
        id: 'main',
        label: 'Forced fork',
        moves: candidateLine('e4-f6', 'e8-f8', 'f6-h7'),
        outcome: {
          result: 'white-win',
          reason: 'material_win',
          explanation: 'White wins the full Ruea after a single forced king move.',
        },
      },
    ],
    solution: candidateLine('e4-f6', 'e8-f8', 'f6-h7'),
    commonWrongMove: candidateMove('e4', 'd6'),
    hint1: 'Look for the Ma jump that gives check and creates a second threat at the same time.',
    hint2: 'Do not settle for a quiet knight move. The right move must force the black Khun to answer while leaving the Ruea hanging.',
    keyIdea: 'The fork works because check removes Black’s choice. A forcing Ma jump is stronger than a loose attack on the rook.',
    wrongMoveExplanation: 'Nd6+ is tempting because it also gives check, but it misses the clean fork follow-up on the rook and turns the tactic into a slower chase.',
    takeaway: 'A forcing Ma fork is strongest when the check also leaves the second target hanging immediately.',
    toMove: 'white',
    sideToMove: 'white',
    board: candidateBoard(
      ['c2', 'K', 'white'],
      ['e4', 'N', 'white'],
      ['f4', 'S', 'white'],
      ['c4', 'P', 'white'],
      ['d4', 'P', 'white'],
      ['g3', 'P', 'white'],
      ['e8', 'K', 'black'],
      ['h7', 'R', 'black'],
      ['d8', 'M', 'black'],
      ['e7', 'N', 'black'],
      ['f6', 'P', 'black'],
      ['g6', 'P', 'black'],
      ['h6', 'P', 'black'],
      ['c5', 'P', 'black'],
    ),
    tags: ['editorial-live', 'reviewed-practical', 'fork', 'ma-fork', 'forcing-check', 'middlegame'],
  },
  {
    id: 9104,
    title: 'Take the Ma, Net the Khun',
    description: 'White to move. Start with the bia-ngai capture that checks, then let the Ma pair finish the net.',
    explanation: 'Bxg3+ is stronger than a loose Ma check because it removes the black Ma and forces Black into a cramped king net. If Black blocks with the f-pawn, Nf5# ends it at once. If the Khun captures on g3, Nf5+ drives it to f3 and Ng5# finishes.',
    source: 'Facebook group: คุยหมากรุกกับเซียนบอล · post "ตาขาวเดินชนะ"',
    sourceLicense: 'ดัดแปลงเฉพาะตำแหน่งเพื่อการศึกษา · ไม่นำภาพต้นฉบับมาใช้',
    sourceAuthor: 'คุยหมากรุกกับเซียนบอล',
    sourcePermissionStatus: 'position-only',
    theme: 'MateIn3',
    motif: 'Pawn capture clears the Ma net',
    difficulty: 'advanced',
    difficultyScore: 1780,
    streakTier: 'mate_pressure',
    objective: 'Checkmate Black by taking the Ma on g3 with check and preserving the knight net.',
    whyPositionMatters: 'This is a practical Makruk attacking puzzle adapted from a Facebook community board post: White must see that the pawn capture is not just material, it is the move that clears the mating net.',
    dependsOnCounting: false,
    ruleImpact: 'No counting issue applies. The win is decided by check, forced replies, and the two Ma coordinating around the exposed Khun.',
    goal: {
      kind: 'checkmate',
      result: 'white-win',
      reason: 'checkmate',
    },
    acceptedMoves: [
      {
        move: candidateMove('h2', 'g3'),
        lineId: 'pawn-block',
        explanation: 'Bxg3+ removes the black Ma with check and forces Black into a mating net.',
      },
    ],
    solutionLines: [
      {
        id: 'pawn-block',
        label: 'Pawn recapture fails immediately',
        moves: candidateLine('h2-g3', 'f4-g3', 'e7-f5'),
        outcome: {
          result: 'white-win',
          reason: 'checkmate',
          explanation: 'If Black answers by recapturing with the f-pawn, Nf5# lands immediately.',
        },
      },
      {
        id: 'king-capture',
        label: 'Khun capture walks into the Ma net',
        moves: candidateLine('h2-g3', 'h4-g3', 'e7-f5', 'g3-f3', 'e6-g5'),
        outcome: {
          result: 'white-win',
          reason: 'checkmate',
          explanation: 'If the Khun captures on g3, Nf5+ forces Kf3 and the second Ma finishes with Ng5#.',
        },
      },
    ],
    solution: candidateLine('h2-g3', 'h4-g3', 'e7-f5', 'g3-f3', 'e6-g5'),
    commonWrongMove: candidateMove('e7', 'f5'),
    hint1: 'Do not start with the Ma check. First remove the black Ma with check.',
    hint2: 'After Bxg3+, both black replies leave the Khun trapped by the Ma pair.',
    keyIdea: 'The bia-ngai capture is a forcing clearance move: it wins material, gives check, and opens the exact squares the two Ma need for mate.',
    wrongMoveExplanation: 'Nf5+ is tempting because it checks right away, but it leaves the black Ma on g3 and gives Black more ways to untangle.',
    takeaway: 'When a bia-ngai capture gives check and removes a key defender, calculate the king net before rushing to the obvious Ma check.',
    toMove: 'white',
    sideToMove: 'white',
    board: candidateBoard(
      ['g1', 'K', 'white'],
      ['h1', 'R', 'white'],
      ['e7', 'N', 'white'],
      ['e6', 'N', 'white'],
      ['a3', 'P', 'white'],
      ['g4', 'P', 'white'],
      ['h3', 'P', 'white'],
      ['h2', 'PM', 'white'],
      ['f1', 'PM', 'white'],
      ['h4', 'K', 'black'],
      ['h8', 'R', 'black'],
      ['b7', 'M', 'black'],
      ['g3', 'N', 'black'],
      ['e1', 'N', 'black'],
      ['h7', 'PM', 'black'],
      ['a6', 'P', 'black'],
      ['b5', 'P', 'black'],
      ['g5', 'P', 'black'],
      ['d4', 'P', 'black'],
      ['f4', 'P', 'black'],
      ['e3', 'PM', 'black'],
    ),
    tags: ['editorial-live', 'reviewed-practical', 'mate-preparation', 'ma-net', 'branching-mate', 'forcing-check', 'image-import'],
  },
  {
    id: 9105,
    title: 'Ruea to the Back Rank',
    description: 'White to move. The tempting capture wins material, but the back-rank ruea move wins the game.',
    explanation: 'Rg8# works because the black Khun on c8 is boxed in by the back rank and White’s supporting pieces cover the escape squares. Grabbing the rook on a5 is material, but it misses the immediate mate.',
    source: 'User-supplied Facebook Makruk board image · post "ตาขาวเดินชนะ"',
    sourceLicense: 'ดัดแปลงเฉพาะตำแหน่งเพื่อการศึกษา · ไม่นำภาพต้นฉบับมาใช้',
    sourceAuthor: null,
    sourcePermissionStatus: 'position-only',
    theme: 'MateIn1',
    motif: 'Back-rank ruea mate',
    difficulty: 'intermediate',
    difficultyScore: 1260,
    streakTier: 'mate_pressure',
    objective: 'White to move. Checkmate by lifting the ruea to the back rank.',
    whyPositionMatters: 'Black has loose material on a5, but the Khun on c8 has no room if the ruea reaches g8 with check.',
    dependsOnCounting: false,
    ruleImpact: 'No counting issue applies. This is a direct checkmate pattern: the back-rank line matters more than material.',
    goal: {
      kind: 'checkmate',
      result: 'white-win',
      reason: 'checkmate',
    },
    acceptedMoves: [
      {
        move: candidateMove('g7', 'g8'),
        lineId: 'main',
        explanation: 'Rg8# attacks along the eighth rank while the support pieces cover the Khun’s flight squares.',
      },
    ],
    solutionLines: [
      {
        id: 'main',
        label: 'Back-rank ruea mate',
        moves: candidateLine('g7-g8'),
        outcome: {
          result: 'white-win',
          reason: 'checkmate',
          explanation: 'The ruea check from g8 leaves the black Khun with no legal capture, block, or escape.',
        },
      },
    ],
    solution: candidateLine('g7-g8'),
    commonWrongMove: candidateMove('b6', 'a5'),
    hint1: 'Do not start by collecting the loose ruea on a5.',
    hint2: 'Put your ruea on the eighth rank so it checks through the black Khun’s whole row.',
    keyIdea: 'The immediate mate is stronger than the material grab: the supporting pieces already seal b7, c7, and d7.',
    wrongMoveExplanation: 'Bxa5 wins a rook, but it gives Black a move. The position has a direct mate available right now.',
    takeaway: 'When the enemy Khun is trapped on the back rank, checkmate comes before material.',
    toMove: 'white',
    sideToMove: 'white',
    board: candidateBoard(
      ['c1', 'K', 'white'],
      ['g7', 'R', 'white'],
      ['c6', 'S', 'white'],
      ['f5', 'S', 'white'],
      ['b6', 'PM', 'white'],
      ['c8', 'K', 'black'],
      ['a8', 'R', 'black'],
      ['a5', 'R', 'black'],
      ['a6', 'P', 'black'],
    ),
    tags: ['editorial-live', 'reviewed-practical', 'mate-in-one', 'back-rank-mate', 'ruea-mate', 'material-vs-mate', 'image-import'],
  },
  {
    id: 9106,
    title: 'Ma Check, Close the Score',
    description: 'White to move. The fastest finish starts with the Ma check, not the obvious ruea check.',
    explanation: 'Na6-c5+ is the engine-confirmed forcing start. After the Khun steps to c7, the second Ma joins from c2-b4 and White keeps forcing until the ruea lands on c7 for mate.',
    source: 'User-supplied Facebook Makruk board image · prompt "ทีขาวเดิน จะปิดสกอร์อย่างไรให้เร็วที่สุด"',
    sourceLicense: 'ดัดแปลงเฉพาะตำแหน่งเพื่อการศึกษา · ไม่นำภาพต้นฉบับมาใช้',
    sourceAuthor: null,
    sourcePermissionStatus: 'position-only',
    theme: 'MateIn3',
    motif: 'Ma check starts a long forced mate',
    difficulty: 'advanced',
    difficultyScore: 2140,
    streakTier: 'mate_pressure',
    verification: {
      engineSource: 'binary',
      searchDepth: 16,
      searchNodes: 1718233,
      multiPvGap: 700,
      onlyMoveChainLength: 15,
      countCriticality: 'none',
      verificationStatus: 'engine_verified',
    },
    objective: 'White to move. Start with the Ma check and keep the forcing line until the ruea mates on c7.',
    whyPositionMatters: 'This imported position is a practical speed-finishing puzzle: the flashy ruea check is slower, while the Ma check fixes the Khun route and starts the forced net.',
    dependsOnCounting: false,
    ruleImpact: 'No counting issue applies. The result is decided by a forced checking net around the black Khun.',
    goal: {
      kind: 'checkmate',
      result: 'white-win',
      reason: 'checkmate',
    },
    acceptedMoves: [
      {
        move: candidateMove('a6', 'c5'),
        lineId: 'main',
        explanation: 'Nc5+ forces the Khun into the net and lets the second Ma join before the ruea finishes.',
      },
    ],
    solutionLines: [
      {
        id: 'main',
        label: 'Ma check starts the fastest mate',
        moves: candidateLine(
          'a6-c5',
          'b7-c7',
          'c2-b4',
          'h2-d2',
          'e3-d2',
          'c4-d6',
          'b4-a6',
          'c7-c6',
          'f8-d8',
          'e7-f5',
          'd8-c8',
          'h7-c7',
          'a6-b4',
          'c6-c5',
          'c8-c7',
        ),
        outcome: {
          result: 'white-win',
          reason: 'checkmate',
          explanation: 'The Ma checks pull the Khun into c-file pressure, and the final Rc7# ends the game.',
        },
      },
    ],
    solution: candidateLine(
      'a6-c5',
      'b7-c7',
      'c2-b4',
      'h2-d2',
      'e3-d2',
      'c4-d6',
      'b4-a6',
      'c7-c6',
      'f8-d8',
      'e7-f5',
      'd8-c8',
      'h7-c7',
      'a6-b4',
      'c6-c5',
      'c8-c7',
    ),
    commonWrongMove: candidateMove('f8', 'b8'),
    hint1: 'The ruea check looks natural, but the fastest finish starts with a Ma check.',
    hint2: 'After Nc5+, bring the other Ma into the net before the ruea delivers the final mate.',
    keyIdea: 'When the Khun has one narrow path, a Ma check can decide the route before the ruea closes the file.',
    wrongMoveExplanation: 'Rb8+ checks, but it lets the Khun step away without entering the forced mate net. The Ma check is more exact.',
    takeaway: 'In Makruk mating attacks, the fastest finish is often the move that fixes the Khun first, not the loudest ruea check.',
    toMove: 'white',
    sideToMove: 'white',
    board: candidateBoard(
      ['d3', 'K', 'white'],
      ['f8', 'R', 'white'],
      ['e6', 'R', 'white'],
      ['a6', 'N', 'white'],
      ['c2', 'N', 'white'],
      ['a3', 'S', 'white'],
      ['e3', 'M', 'white'],
      ['a5', 'P', 'white'],
      ['g4', 'P', 'white'],
      ['b7', 'K', 'black'],
      ['h7', 'R', 'black'],
      ['h2', 'R', 'black'],
      ['e7', 'N', 'black'],
      ['c4', 'N', 'black'],
      ['g6', 'S', 'black'],
      ['g3', 'S', 'black'],
      ['b5', 'P', 'black'],
      ['g5', 'P', 'black'],
    ),
    tags: ['editorial-live', 'reviewed-practical', 'mate-preparation', 'ma-net', 'long-forced-mate', 'forcing-check', 'image-import'],
  },
  {
    id: 9107,
    title: 'Quiet Ruea Net Before Ma Mate',
    description: 'White to move. The quickest win is the quiet ruea net, not the immediate Ma check.',
    explanation: 'Rh7-b7 is a quiet mate threat that shuts the Khun in. Black can try to give the Khun air with ...Na4-c3, but Ne6-c7# still finishes immediately.',
    source: 'Facebook group: หมากรุกไทย อ.ไพโรจน์ สุวรรณ์ · post "ตาขาวเดินชนะ!!"',
    sourceLicense: 'ดัดแปลงเฉพาะตำแหน่งเพื่อการศึกษา · ไม่นำภาพต้นฉบับมาใช้',
    sourceAuthor: 'หมากรุกไทย อ.ไพโรจน์ สุวรรณ์',
    sourcePermissionStatus: 'position-only',
    theme: 'MateIn2',
    motif: 'Quiet ruea net threatens unavoidable ma mate',
    difficulty: 'advanced',
    difficultyScore: 1820,
    streakTier: 'mate_pressure',
    verification: {
      engineSource: 'binary',
      searchDepth: 102,
      searchNodes: 6523692,
      multiPvGap: 100,
      onlyMoveChainLength: 3,
      countCriticality: 'none',
      verificationStatus: 'engine_verified',
    },
    objective: 'White to move. Play the quiet ruea net that leaves Black unable to stop Nc7 mate.',
    whyPositionMatters: 'This Facebook group position is a strong Makruk lesson because the winning move is not a capture or an immediate check. The ruea move first closes the Khun’s route, then the Ma finishes.',
    dependsOnCounting: false,
    ruleImpact: 'No counting issue applies. The win is decided by a forced mating net around the exposed black Khun.',
    goal: {
      kind: 'checkmate',
      result: 'white-win',
      reason: 'checkmate',
    },
    acceptedMoves: [
      {
        move: candidateMove('h7', 'b7'),
        lineId: 'main',
        explanation: 'Rb7! creates an unavoidable Nc7 mate while keeping the black Khun boxed on the a-file.',
      },
    ],
    solutionLines: [
      {
        id: 'main',
        label: 'Quiet ruea net, then Ma mate',
        moves: candidateLine('h7-b7', 'a4-c3', 'e6-c7'),
        outcome: {
          result: 'white-win',
          reason: 'checkmate',
          explanation: 'The black Ma move cannot open enough space; Nc7# covers the escape squares and ends the game.',
        },
      },
    ],
    solution: candidateLine('h7-b7', 'a4-c3', 'e6-c7'),
    commonWrongMove: candidateMove('e6', 'c7'),
    hint1: 'The Ma check is tempting, but first ask whether Black can be denied every useful reply.',
    hint2: 'Move the ruea sideways to b7 so the next Ma jump becomes unstoppable.',
    keyIdea: 'A quiet ruea move can be stronger than a check when it builds a one-move mate threat the defender cannot parry.',
    wrongMoveExplanation: 'Nc7+ is a natural check, but it is slower. The engine-confirmed quickest finish starts by sealing the net with Rb7.',
    takeaway: 'In Makruk mating nets, do not rush the first check if a quiet ruea move creates an unavoidable mate.',
    toMove: 'white',
    sideToMove: 'white',
    board: candidateBoard(
      ['c6', 'K', 'white'],
      ['h7', 'R', 'white'],
      ['e6', 'N', 'white'],
      ['c4', 'P', 'white'],
      ['d4', 'P', 'white'],
      ['a6', 'K', 'black'],
      ['b2', 'R', 'black'],
      ['a4', 'N', 'black'],
      ['a5', 'P', 'black'],
      ['b6', 'P', 'black'],
    ),
    tags: ['editorial-live', 'reviewed-practical', 'mate-preparation', 'quiet-move', 'ruea-net', 'ma-mate', 'image-import'],
  },
  {
    id: 9600,
    title: 'Two Ruea Close the File',
    description: 'White to move. Finish the attack with the only checkmate.',
    explanation: 'Rh6# checks down the h-file while the second Ruea on g5 already covers g8 and g7, so the Khun has no legal square.',
    source: 'Editorial training collection · reviewed practical fragment',
    theme: 'MateIn1',
    motif: 'Two rook file mate',
    difficulty: 'beginner',
    difficultyScore: 1000,
    streakTier: 'foundation',
    objective: 'Checkmate Black with the only rook check.',
    whyPositionMatters: 'Two Ruea against an exposed Khun is the simplest mating tool in Makruk; the puzzle shows how the second rook covers the flight squares so one check finishes the game.',
    dependsOnCounting: false,
    ruleImpact: 'No counting issue applies. The finish is a direct checkmate with two Ruea.',
    goal: {
      kind: 'checkmate',
      result: 'white-win',
      reason: 'checkmate',
    },
    acceptedMoves: [
      {
        move: candidateMove('a6', 'h6'),
        lineId: 'main',
        explanation: 'Rh6# is the only check that covers the h-file while every flight square stays guarded.',
      },
    ],
    solutionLines: [
      {
        id: 'main',
        label: 'Rook file mate',
        moves: candidateLine('a6-h6'),
        outcome: {
          result: 'white-win',
          reason: 'checkmate',
          explanation: 'The Khun on h8 is boxed in by the two Ruea.',
        },
      },
    ],
    solution: candidateLine('a6-h6'),
    commonWrongMove: candidateMove('g5', 'g6'),
    hint1: 'Both rooks already control the flight squares — look for the check.',
    hint2: 'Slide the rook on a6 over to the h-file.',
    keyIdea: 'One rook checks, the other rook covers the escapes.',
    wrongMoveExplanation: 'A rook retreat gives Black time to free the Khun, and the mate disappears.',
    takeaway: 'When two rooks cover the escape squares, one check ends the game.',
    toMove: 'white',
    sideToMove: 'white',
    board: candidateBoard(
      ['g2', 'K', 'white'],
      ['f3', 'P', 'white'],
      ['g5', 'R', 'white'],
      ['a6', 'R', 'white'],
      ['h8', 'K', 'black'],
      ['f7', 'S', 'black'],
      ['a8', 'S', 'black'],
      ['g4', 'M', 'black'],
    ),
    tags: ['editorial-live', 'reviewed-practical', 'mate-in-one', 'rook-mate', 'makruk-native'],
  },
  {
    id: 9601,
    title: 'Ruea Drops to the Third Rank',
    description: 'White to move. Deliver the only checkmate.',
    explanation: 'Rh3# cuts off the third rank. The other Ruea on g4 covers the remaining flights and the black bia on d5 blocks its own Khun.',
    source: 'Editorial training collection · reviewed practical fragment',
    theme: 'MateIn1',
    motif: 'Rook cut-off mate',
    difficulty: 'beginner',
    difficultyScore: 990,
    streakTier: 'foundation',
    objective: 'Checkmate Black with the rook cut-off.',
    whyPositionMatters: 'A rook that seals the rank next to the enemy Khun is the classic Makruk finish; the puzzle trains seeing the cut-off before hunting for captures.',
    dependsOnCounting: false,
    ruleImpact: 'No counting issue applies. The position is decided by a direct checkmate.',
    goal: {
      kind: 'checkmate',
      result: 'white-win',
      reason: 'checkmate',
    },
    acceptedMoves: [
      {
        move: candidateMove('h6', 'h3'),
        lineId: 'main',
        explanation: 'Rh3# gives check and seals the third rank at once.',
      },
    ],
    solutionLines: [
      {
        id: 'main',
        label: 'Cut-off mate',
        moves: candidateLine('h6-h3'),
        outcome: {
          result: 'white-win',
          reason: 'checkmate',
          explanation: 'The Khun has no flight square left.',
        },
      },
    ],
    solution: candidateLine('h6-h3'),
    commonWrongMove: candidateMove('h6', 'h1'),
    hint1: 'Look for the rook check that removes the Khun’s neighbouring squares.',
    hint2: 'Drop the ruea from h6 to h3.',
    keyIdea: 'Cutting off a rank can be stronger than capturing material.',
    wrongMoveExplanation: 'A rook retreat lets the Khun walk out and the mate disappears.',
    takeaway: 'Rook mates start by taking squares away, not pieces.',
    toMove: 'white',
    sideToMove: 'white',
    board: candidateBoard(
      ['d1', 'K', 'white'],
      ['g4', 'R', 'white'],
      ['h6', 'R', 'white'],
      ['d3', 'K', 'black'],
      ['d5', 'P', 'black'],
      ['a8', 'S', 'black'],
    ),
    tags: ['editorial-live', 'reviewed-practical', 'mate-in-one', 'rook-mate', 'cut-off', 'makruk-native'],
  },
  {
    id: 9602,
    title: 'Back-Rank Finish on h4',
    description: 'White to move. Find the only checkmate.',
    explanation: 'Rh4# checks down the h-file while the second Ruea on g7 seals the seventh rank, so the Khun on h2 cannot step out.',
    source: 'Editorial training collection · reviewed practical fragment',
    theme: 'MateIn1',
    motif: 'Seventh-rank barrier mate',
    difficulty: 'beginner',
    difficultyScore: 1010,
    streakTier: 'foundation',
    objective: 'Checkmate Black with the rook on the fourth rank.',
    whyPositionMatters: 'This is the practical version of a back-rank mate: one Ruea seals the rank above the Khun and the other lands the check.',
    dependsOnCounting: false,
    ruleImpact: 'No counting issue applies. The position ends with a direct checkmate.',
    goal: {
      kind: 'checkmate',
      result: 'white-win',
      reason: 'checkmate',
    },
    acceptedMoves: [
      {
        move: candidateMove('b4', 'h4'),
        lineId: 'main',
        explanation: 'Rh4# is the only checkmate on the board.',
      },
    ],
    solutionLines: [
      {
        id: 'main',
        label: 'Rank barrier mate',
        moves: candidateLine('b4-h4'),
        outcome: {
          result: 'white-win',
          reason: 'checkmate',
          explanation: 'The sealed seventh rank leaves the Khun with no escape square.',
        },
      },
    ],
    solution: candidateLine('b4-h4'),
    commonWrongMove: candidateMove('g7', 'g8'),
    hint1: 'The Khun is already short of squares — find the rook check.',
    hint2: 'Bring the b4 rook all the way to h4.',
    keyIdea: 'Seal the rank, then check.',
    wrongMoveExplanation: 'A rook shuffle throws away the net and lets the Khun escape.',
    takeaway: 'A sealed rank turns any rook check into mate.',
    toMove: 'white',
    sideToMove: 'white',
    board: candidateBoard(
      ['a5', 'K', 'white'],
      ['b4', 'R', 'white'],
      ['g7', 'R', 'white'],
      ['h2', 'K', 'black'],
      ['g1', 'S', 'black'],
      ['a6', 'N', 'black'],
      ['c6', 'P', 'black'],
    ),
    tags: ['editorial-live', 'reviewed-practical', 'mate-in-one', 'rook-mate', 'back-rank-mate', 'makruk-native'],
  },
  {
    id: 9603,
    title: 'Two Ruea on the First Rank',
    description: 'White to move. Finish with the mate on the first rank.',
    explanation: 'Rg1# checks along the first rank; the Ruea on e2 guards the second-rank flights and the black Khun’s own pieces block the rest.',
    source: 'Editorial training collection · reviewed practical fragment',
    theme: 'MateIn1',
    motif: 'First-rank rook mate',
    difficulty: 'beginner',
    difficultyScore: 1030,
    streakTier: 'foundation',
    objective: 'Checkmate Black with the rook check on the first rank.',
    whyPositionMatters: 'When the Khun is stuck in a corner, a rook check along the first rank with every flight covered is the fastest win in the game.',
    dependsOnCounting: false,
    ruleImpact: 'No counting issue applies. The Khun is mated before any counting phase matters.',
    goal: {
      kind: 'checkmate',
      result: 'white-win',
      reason: 'checkmate',
    },
    acceptedMoves: [
      {
        move: candidateMove('g5', 'g1'),
        lineId: 'main',
        explanation: 'Rg1# is the only mating move because e2 already covers the second rank.',
      },
    ],
    solutionLines: [
      {
        id: 'main',
        label: 'First-rank mate',
        moves: candidateLine('g5-g1'),
        outcome: {
          result: 'white-win',
          reason: 'checkmate',
          explanation: 'The Khun on a1 is boxed in by the rook check and its own pieces.',
        },
      },
    ],
    solution: candidateLine('g5-g1'),
    commonWrongMove: candidateMove('e2', 'e8'),
    hint1: 'The flanking rook already covers the escape squares.',
    hint2: 'Slide the rook on g5 down to the first rank.',
    keyIdea: 'Rook check from the back + covering rook = checkmate.',
    wrongMoveExplanation: 'A rook lift gives the Khun a chance to move and the mate disappears.',
    takeaway: 'Look for the back-rank check when the Khun is fenced in.',
    toMove: 'white',
    sideToMove: 'white',
    board: candidateBoard(
      ['a6', 'K', 'white'],
      ['a3', 'P', 'white'],
      ['e2', 'R', 'white'],
      ['g5', 'R', 'white'],
      ['a1', 'K', 'black'],
      ['d5', 'P', 'black'],
      ['f6', 'P', 'black'],
      ['f7', 'S', 'black'],
      ['f8', 'S', 'black'],
    ),
    tags: ['editorial-live', 'reviewed-practical', 'mate-in-one', 'rook-mate', 'back-rank-mate', 'makruk-native'],
  },
  {
    id: 9604,
    title: 'Ruea and Khon Mate the Corner',
    description: 'White to move. Deliver the only checkmate.',
    explanation: 'Rd8# checks along the eighth rank. The Khun on b6 covers b7 and the black bia on b4 blocks the last escape, so the corner Khun has no move.',
    source: 'Editorial training collection · reviewed practical fragment',
    theme: 'MateIn1',
    motif: 'King-supported corner mate',
    difficulty: 'beginner',
    difficultyScore: 1060,
    streakTier: 'foundation',
    objective: 'Checkmate Black with the supported rook check.',
    whyPositionMatters: 'Corner king mates in Makruk depend on your own Khun taking away the escape squares; this puzzle shows the supported rook check that ends the game.',
    dependsOnCounting: false,
    ruleImpact: 'No counting issue applies. The puzzle ends on a direct checkmate.',
    goal: {
      kind: 'checkmate',
      result: 'white-win',
      reason: 'checkmate',
    },
    acceptedMoves: [
      {
        move: candidateMove('d5', 'd8'),
        lineId: 'main',
        explanation: 'Rd8# is mate because the Khun on b6 guards b7 and the black bia blocks b4.',
      },
    ],
    solutionLines: [
      {
        id: 'main',
        label: 'Supported back-rank mate',
        moves: candidateLine('d5-d8'),
        outcome: {
          result: 'white-win',
          reason: 'checkmate',
          explanation: 'The Khun on a8 has no legal move and cannot block the check.',
        },
      },
    ],
    solution: candidateLine('d5-d8'),
    commonWrongMove: candidateMove('d5', 'd1'),
    hint1: 'The Khun is already trapped in the corner — find the rook check.',
    hint2: 'Send the ruea to d8.',
    keyIdea: 'Your own Khun covers the last escape square.',
    wrongMoveExplanation: 'Going after the loose Khon lets the corner Khun breathe again.',
    takeaway: 'Check the corner first: the supporting Khun often does the real work.',
    toMove: 'white',
    sideToMove: 'white',
    board: candidateBoard(
      ['b6', 'K', 'white'],
      ['d5', 'R', 'white'],
      ['g8', 'S', 'white'],
      ['a8', 'K', 'black'],
      ['d1', 'S', 'black'],
      ['b4', 'P', 'black'],
    ),
    tags: ['editorial-live', 'reviewed-practical', 'mate-in-one', 'rook-mate', 'corner-mate', 'makruk-native'],
  },
  {
    id: 9700,
    title: 'Ruea to the First Rank',
    description: 'White to move. Deliver the only checkmate.',
    explanation: 'Rc1# checks along the first rank, while the Khun on g3 already covers g2 and h2 so the cornered Khun has no flight square.',
    source: 'Editorial training collection · reviewed practical fragment',
    theme: 'MateIn1',
    motif: 'First-rank rook mate',
    difficulty: 'beginner',
    difficultyScore: 1040,
    streakTier: 'foundation',
    objective: 'Checkmate Black with the rook check on the first rank.',
    whyPositionMatters: 'A corner Khun without flight squares falls to a single rook check; the puzzle trains spotting that the escape squares are already covered.',
    dependsOnCounting: false,
    ruleImpact: 'No counting issue applies. The puzzle ends on a direct checkmate.',
    goal: {
      kind: 'checkmate',
      result: 'white-win',
      reason: 'checkmate',
    },
    acceptedMoves: [
      {
        move: candidateMove('c5', 'c1'),
        lineId: 'main',
        explanation: 'Rc1# is the only mate because every Khun flight square is already covered.',
      },
    ],
    solutionLines: [
      {
        id: 'main',
        label: 'First-rank mate',
        moves: candidateLine('c5-c1'),
        outcome: {
          result: 'white-win',
          reason: 'checkmate',
          explanation: 'The Khun has no legal move against the rook check.',
        },
      },
    ],
    solution: candidateLine('c5-c1'),
    commonWrongMove: candidateMove('g3', 'f2'),
    hint1: 'The Khun has no squares left — look for the check.',
    hint2: 'Slide the ruea down the c-file to the first rank.',
    keyIdea: 'Cover the escapes first, then check.',
    wrongMoveExplanation: 'Walking the Khun away gives Black time to free the corner and the mate disappears.',
    takeaway: 'Check the enemy Khun’s flight squares before choosing the move.',
    toMove: 'white',
    sideToMove: 'white',
    board: candidateBoard(
      ['g3', 'K', 'white'],
      ['c5', 'R', 'white'],
      ['b6', 'S', 'white'],
      ['h1', 'K', 'black'],
      ['d4', 'P', 'black'],
      ['f6', 'P', 'black'],
      ['c8', 'S', 'black'],
      ['h8', 'S', 'black'],
    ),
    tags: ['editorial-live', 'reviewed-practical', 'mate-in-one', 'rook-mate', 'corner-mate', 'makruk-native'],
  },
  {
    id: 9701,
    title: 'Ruea Drops Behind the Khun',
    description: 'White to move. Find the only checkmate.',
    explanation: 'Rh8# checks down the h-file while the second Ruea on g2 and Black’s own pieces take away every escape square.',
    source: 'Editorial training collection · reviewed practical fragment',
    theme: 'MateIn1',
    motif: 'File mate with supporting rook',
    difficulty: 'beginner',
    difficultyScore: 1000,
    streakTier: 'foundation',
    objective: 'Checkmate Black with the rook on the h-file.',
    whyPositionMatters: 'Two Ruea against a Khun boxed in by its own pieces is the most common Makruk mating finish; this shows the check that uses both rooks.',
    dependsOnCounting: false,
    ruleImpact: 'No counting issue applies. The position is decided by a direct checkmate.',
    goal: {
      kind: 'checkmate',
      result: 'white-win',
      reason: 'checkmate',
    },
    acceptedMoves: [
      {
        move: candidateMove('e8', 'h8'),
        lineId: 'main',
        explanation: 'Rh8# is the only checkmate on the board.',
      },
    ],
    solutionLines: [
      {
        id: 'main',
        label: 'File mate',
        moves: candidateLine('e8-h8'),
        outcome: {
          result: 'white-win',
          reason: 'checkmate',
          explanation: 'The Khun on h6 cannot escape the rook check.',
        },
      },
    ],
    solution: candidateLine('e8-h8'),
    commonWrongMove: candidateMove('a1', 'b1'),
    hint1: 'Both rooks are already aimed at the Khun’s escape squares.',
    hint2: 'Send the ruea on e8 across to h8.',
    keyIdea: 'Check along the file while the other rook seals the exits.',
    wrongMoveExplanation: 'A quiet Khun move lets Black escape and the mate disappears.',
    takeaway: 'When escape squares are covered, any rook check on the right file is mate.',
    toMove: 'white',
    sideToMove: 'white',
    board: candidateBoard(
      ['a1', 'K', 'white'],
      ['g2', 'R', 'white'],
      ['e8', 'R', 'white'],
      ['h6', 'K', 'black'],
      ['e1', 'N', 'black'],
      ['h1', 'S', 'black'],
      ['e2', 'M', 'black'],
      ['h4', 'P', 'black'],
    ),
    tags: ['editorial-live', 'reviewed-practical', 'mate-in-one', 'rook-mate', 'makruk-native'],
  },
  {
    id: 9702,
    title: 'Sideways Ruea Mate',
    description: 'White to move. Deliver the only checkmate.',
    explanation: 'Ra2# swings the Ruea across to the a-file and checks the Khun on a5; the other Ruea on f6 covers the squares above it.',
    source: 'Editorial training collection · reviewed practical fragment',
    theme: 'MateIn1',
    motif: 'Rook switch to the a-file',
    difficulty: 'beginner',
    difficultyScore: 1020,
    streakTier: 'foundation',
    objective: 'Checkmate Black with the rook on the a-file.',
    whyPositionMatters: 'Switching a rook to the right file is a core Makruk skill; here the second rook already covers the squares the Khun needs.',
    dependsOnCounting: false,
    ruleImpact: 'No counting issue applies. The puzzle ends on a direct checkmate.',
    goal: {
      kind: 'checkmate',
      result: 'white-win',
      reason: 'checkmate',
    },
    acceptedMoves: [
      {
        move: candidateMove('h2', 'a2'),
        lineId: 'main',
        explanation: 'Ra2# is the only mating move on the board.',
      },
    ],
    solutionLines: [
      {
        id: 'main',
        label: 'Side switch mate',
        moves: candidateLine('h2-a2'),
        outcome: {
          result: 'white-win',
          reason: 'checkmate',
          explanation: 'The Khun on a5 is checked with no escape square.',
        },
      },
    ],
    solution: candidateLine('h2-a2'),
    commonWrongMove: candidateMove('h2', 'h1'),
    hint1: 'Look for the rook switch to the file where the Khun stands.',
    hint2: 'Send the ruea on h2 all the way to a2.',
    keyIdea: 'Switch to the Khun’s file when the other rook controls its escape.',
    wrongMoveExplanation: 'A rook shuffle gives the Khun room and the mate is gone.',
    takeaway: 'Rooks are strongest when one checks and the other takes squares away.',
    toMove: 'white',
    sideToMove: 'white',
    board: candidateBoard(
      ['c6', 'K', 'white'],
      ['h2', 'R', 'white'],
      ['f6', 'R', 'white'],
      ['c3', 'P', 'white'],
      ['a5', 'K', 'black'],
      ['e1', 'M', 'black'],
      ['e4', 'P', 'black'],
      ['b8', 'S', 'black'],
      ['g8', 'S', 'black'],
    ),
    tags: ['editorial-live', 'reviewed-practical', 'mate-in-one', 'rook-mate', 'makruk-native'],
  },
  {
    id: 9703,
    title: 'Ruea to the e-file',
    description: 'White to move. Find the only checkmate.',
    explanation: 'Re2# checks the Khun on the e-file; the Ruea on d1 and the Khun on g5 take away the neighbouring squares.',
    source: 'Editorial training collection · reviewed practical fragment',
    theme: 'MateIn1',
    motif: 'File check with rook support',
    difficulty: 'beginner',
    difficultyScore: 1010,
    streakTier: 'foundation',
    objective: 'Checkmate Black with the check on the e-file.',
    whyPositionMatters: 'This is a clean example of a supported rook check: one Ruea checks, the other covers the escape routes.',
    dependsOnCounting: false,
    ruleImpact: 'No counting issue applies. The position ends on a direct checkmate.',
    goal: {
      kind: 'checkmate',
      result: 'white-win',
      reason: 'checkmate',
    },
    acceptedMoves: [
      {
        move: candidateMove('g2', 'e2'),
        lineId: 'main',
        explanation: 'Re2# is the only checkmate because the flights are already covered.',
      },
    ],
    solutionLines: [
      {
        id: 'main',
        label: 'Supported file mate',
        moves: candidateLine('g2-e2'),
        outcome: {
          result: 'white-win',
          reason: 'checkmate',
          explanation: 'The Khun on e5 has no legal reply to the rook check.',
        },
      },
    ],
    solution: candidateLine('g2-e2'),
    commonWrongMove: candidateMove('d1', 'd2'),
    hint1: 'Look for the check on the file where the Khun stands.',
    hint2: 'Move the ruea from g2 to e2.',
    keyIdea: 'A second rook makes the checkmate instead of a check.',
    wrongMoveExplanation: 'A rook shuffle lets the Khun slip out and the mate disappears.',
    takeaway: 'Support your checking rook and the mate follows.',
    toMove: 'white',
    sideToMove: 'white',
    board: candidateBoard(
      ['g5', 'K', 'white'],
      ['d1', 'R', 'white'],
      ['g2', 'R', 'white'],
      ['e5', 'K', 'black'],
      ['h3', 'S', 'black'],
      ['a4', 'P', 'black'],
      ['h4', 'P', 'black'],
      ['h8', 'S', 'black'],
    ),
    tags: ['editorial-live', 'reviewed-practical', 'mate-in-one', 'rook-mate', 'makruk-native'],
  },
  {
    id: 9706,
    title: 'Ruea Around the Corner',
    description: 'White to move. Deliver the only checkmate.',
    explanation: 'Rh3# checks the Khun on h1 while the Ruea on b6 covers the sixth rank and Black’s own pieces block the rest.',
    source: 'Editorial training collection · reviewed practical fragment',
    theme: 'MateIn1',
    motif: 'Corner file mate',
    difficulty: 'beginner',
    difficultyScore: 1000,
    streakTier: 'foundation',
    objective: 'Checkmate Black with the rook check on the h-file.',
    whyPositionMatters: 'Corner Khun checks are the first mating pattern every Makruk player should see instantly.',
    dependsOnCounting: false,
    ruleImpact: 'No counting issue applies. The puzzle ends on a direct checkmate.',
    goal: {
      kind: 'checkmate',
      result: 'white-win',
      reason: 'checkmate',
    },
    acceptedMoves: [
      {
        move: candidateMove('e3', 'h3'),
        lineId: 'main',
        explanation: 'Rh3# is the only checkmate because the corner squares are already covered.',
      },
    ],
    solutionLines: [
      {
        id: 'main',
        label: 'Corner file mate',
        moves: candidateLine('e3-h3'),
        outcome: {
          result: 'white-win',
          reason: 'checkmate',
          explanation: 'The Khun on h1 has no legal move.',
        },
      },
    ],
    solution: candidateLine('e3-h3'),
    commonWrongMove: candidateMove('f1', 'e1'),
    hint1: 'The Khun is already cornered — find the check.',
    hint2: 'Slide the ruea on e3 to h3.',
    keyIdea: 'A corner Khun dies to one rook check when its squares are covered.',
    wrongMoveExplanation: 'A quiet Khun move lets the corner open up and the mate is lost.',
    takeaway: 'Finish the corner Khun with a check, not a shuffle.',
    toMove: 'white',
    sideToMove: 'white',
    board: candidateBoard(
      ['f1', 'K', 'white'],
      ['e3', 'R', 'white'],
      ['b6', 'R', 'white'],
      ['h1', 'K', 'black'],
      ['a2', 'S', 'black'],
      ['c2', 'S', 'black'],
      ['h5', 'P', 'black'],
      ['f6', 'N', 'black'],
    ),
    tags: ['editorial-live', 'reviewed-practical', 'mate-in-one', 'rook-mate', 'corner-mate', 'makruk-native'],
  },
  {
    id: 9707,
    title: 'Ruea Up the a-file',
    description: 'White to move. Find the only checkmate.',
    explanation: 'Ra6# checks the Khun on a2 along the a-file, and the Ruea on b7 seals the seventh rank so there is no escape.',
    source: 'Editorial training collection · reviewed practical fragment',
    theme: 'MateIn1',
    motif: 'File mate with rank barrier',
    difficulty: 'beginner',
    difficultyScore: 1030,
    streakTier: 'foundation',
    objective: 'Checkmate Black with the check on the a-file.',
    whyPositionMatters: 'A rook on the open file plus the second rook sealing the rank is a standard mating net in Makruk endgames.',
    dependsOnCounting: false,
    ruleImpact: 'No counting issue applies. The puzzle ends on a direct checkmate.',
    goal: {
      kind: 'checkmate',
      result: 'white-win',
      reason: 'checkmate',
    },
    acceptedMoves: [
      {
        move: candidateMove('c6', 'a6'),
        lineId: 'main',
        explanation: 'Ra6# is the only checkmate on the board.',
      },
    ],
    solutionLines: [
      {
        id: 'main',
        label: 'File and rank mate',
        moves: candidateLine('c6-a6'),
        outcome: {
          result: 'white-win',
          reason: 'checkmate',
          explanation: 'The Khun on a2 is checked along the file with the rank sealed.',
        },
      },
    ],
    solution: candidateLine('c6-a6'),
    commonWrongMove: candidateMove('e1', 'd1'),
    hint1: 'The a-file is open — check along it.',
    hint2: 'Bring the ruea on c6 to a6.',
    keyIdea: 'One rook checks the file, the other seals the rank.',
    wrongMoveExplanation: 'A quiet Khun move lets the Khun slip off the file and the mate disappears.',
    takeaway: 'Open file plus sealed rank equals mate.',
    toMove: 'white',
    sideToMove: 'white',
    board: candidateBoard(
      ['e1', 'K', 'white'],
      ['c6', 'R', 'white'],
      ['b7', 'R', 'white'],
      ['a2', 'K', 'black'],
      ['a1', 'N', 'black'],
      ['f4', 'P', 'black'],
      ['c7', 'S', 'black'],
      ['e7', 'S', 'black'],
    ),
    tags: ['editorial-live', 'reviewed-practical', 'mate-in-one', 'rook-mate', 'makruk-native'],
  },
  {
    id: 9110,
    title: 'Pinned Met Cannot Recapture',
    description: 'White to move. Win the loose ruea while the black met is pinned to the khun.',
    explanation: 'Nxd4 wins the whole ruea because the met on e5 is pinned along the e-file by the ruea on e1, so it is not allowed to take the ma back.',
    source: 'Editorial training collection · authored lesson',
    theme: 'Pin',
    motif: 'Pinned defender',
    difficulty: 'intermediate',
    difficultyScore: 1320,
    streakTier: 'practical_attack',
    objective: 'White to move. Win the black ruea while the met on e5 is pinned to the khun.',
    whyPositionMatters: 'Black has stacked the met and the ruea on the same diagonal, but the met is frozen by the pin, so the ruea is defended only on paper.',
    dependsOnCounting: false,
    ruleImpact: 'No counting rule applies: the result is decided inside the forcing line.',
    goal: {
      kind: 'material-win',
      result: 'white-win',
      reason: 'material_win',
      minMaterialSwing: 300,
    },
    acceptedMoves: [
      {
        move: candidateMove('f5', 'd4'),
        lineId: 'main',
        explanation: 'Nxd4 wins the ruea because the met on e5 is pinned.',
      },
    ],
    solutionLines: [
      {
        id: 'main',
        label: 'Pin the defender',
        moves: candidateLine('f5-d4'),
        outcome: {
          result: 'white-win',
          reason: 'material_win',
          explanation: 'Nxd4 wins the ruea; the met on e5 is pinned and cannot take back.',
        },
      },
    ],
    solution: candidateLine('f5-d4'),
    commonWrongMove: candidateMove('e1', 'e5'),
    hint1: 'Find the piece that is frozen because the khun stands behind it.',
    hint2: 'The met on e5 defends d4, but it is pinned along the e-file.',
    keyIdea: 'A pinned defender is not a defender: the met on e5 never gets to move, so the ruea on d4 hangs.',
    wrongMoveExplanation: 'Rxe5 grabs the met, but the bia on f6 recaptures the ruea and White has traded a ruea for a met.',
    takeaway: 'Before you count defenders, check whether the defender is allowed to move.',
    toMove: 'white',
    sideToMove: 'white',
    board: candidateBoard(
      ['g1', 'K', 'white'],
      ['e1', 'R', 'white'],
      ['f5', 'N', 'white'],
      ['c4', 'P', 'white'],
      ['g3', 'P', 'white'],
      ['h3', 'P', 'white'],
      ['e8', 'K', 'black'],
      ['e5', 'M', 'black'],
      ['d4', 'R', 'black'],
      ['f6', 'P', 'black'],
      ['a6', 'P', 'black'],
      ['h6', 'P', 'black'],
    ),
    tags: ['editorial-live', 'reviewed-practical', 'pin', 'middlegame'],
  },
  {
    id: 9111,
    title: 'Skewer The Khun And The Ma',
    description: 'White to move. The check on the eighth rank leaves the black ma behind the khun.',
    explanation: 'Ra8+ checks the khun on e8, and the ma on h8 stands on the same rank behind it. Wherever the khun goes, Rxh8 collects the ma.',
    source: 'Editorial training collection · authored lesson',
    theme: 'Skewer',
    motif: 'Ruea skewer along the back rank',
    difficulty: 'intermediate',
    difficultyScore: 1340,
    streakTier: 'practical_attack',
    objective: 'White to move. Win the black ma with the only skewer check.',
    whyPositionMatters: 'The black khun and ma share the eighth rank, so a check from the side lines them both up and the ma cannot step out of the way.',
    dependsOnCounting: false,
    ruleImpact: 'No counting rule applies: the result is decided inside the forcing line.',
    acceptedMoves: [
      {
        move: candidateMove('a1', 'a8'),
        lineId: 'main',
        explanation: 'Ra8+ skewers the khun and the ma on h8.',
      },
    ],
    solutionLines: [
      {
        id: 'main',
        label: 'Skewer on the eighth rank',
        moves: candidateLine('a1-a8', 'e8-e7', 'a8-h8'),
        outcome: {
          result: 'white-win',
          reason: 'material_win',
          explanation: 'After the khun steps off the eighth rank, Rxh8 wins the ma.',
        },
      },
    ],
    solution: candidateLine('a1-a8', 'e8-e7', 'a8-h8'),
    commonWrongMove: candidateMove('a1', 'b1'),
    hint1: 'Look for a check that puts two black pieces on the same line.',
    hint2: 'The khun and the ma are both on the eighth rank, and the a-file is wide open.',
    keyIdea: 'A skewer attacks the more valuable piece first: the khun must move, and the ma behind it is collected on the next move.',
    wrongMoveExplanation: 'A quiet ruea move loses the chance: Black steps the khun off the eighth rank and the ma is no longer lined up.',
    takeaway: 'When the khun and a piece share a rank or file, check the khun first and take the piece behind it.',
    toMove: 'white',
    sideToMove: 'white',
    board: candidateBoard(
      ['g1', 'K', 'white'],
      ['a1', 'R', 'white'],
      ['f3', 'P', 'white'],
      ['g3', 'P', 'white'],
      ['e8', 'K', 'black'],
      ['h8', 'N', 'black'],
      ['b6', 'P', 'black'],
      ['d6', 'P', 'black'],
      ['h6', 'P', 'black'],
    ),
    tags: ['editorial-live', 'reviewed-practical', 'skewer', 'back-rank'],
  },
  {
    id: 9112,
    title: 'Move The Ma, Open The Ruea',
    description: 'White to move. The ma on e5 blocks its own ruea; move it with a threat and win the ruea.',
    explanation: 'Nxg6+ steps off the e-file so the ruea on e1 gives check, and at the same time the ma attacks the ruea on h8. Black must answer the check, then Nxh8 wins the ruea.',
    source: 'Editorial training collection · authored lesson',
    theme: 'Discovery',
    motif: 'Discovered check that also attacks the ruea',
    difficulty: 'advanced',
    difficultyScore: 1760,
    streakTier: 'forcing_conversion',
    objective: 'White to move. Win the black ruea with a discovered check from the e-file.',
    whyPositionMatters: 'The ma on e5 is both a blocker and a weapon: the moment it moves, the ruea behind it starts checking and the ma lands on a square that hits h8.',
    dependsOnCounting: false,
    ruleImpact: 'No counting rule applies: the result is decided inside the forcing line.',
    acceptedMoves: [
      {
        move: candidateMove('e5', 'g6'),
        lineId: 'main',
        explanation: 'Nxg6+ uncovers the e-file check and attacks the ruea on h8.',
      },
    ],
    solutionLines: [
      {
        id: 'main',
        label: 'Discovered check wins the ruea',
        moves: candidateLine('e5-g6', 'e8-f7', 'g6-h8'),
        outcome: {
          result: 'white-win',
          reason: 'material_win',
          explanation: 'The khun must step away from the e-file check, and Nxh8 wins the ruea.',
        },
      },
    ],
    solution: candidateLine('e5-g6', 'e8-f7', 'g6-h8'),
    commonWrongMove: candidateMove('e1', 'c1'),
    hint1: 'One of your pieces is standing in front of another. Move it with a threat.',
    hint2: 'The ma on e5 hides the ruea on e1 from the black khun, and h8 is on the ma menu.',
    keyIdea: 'A discovery is strongest when the moving piece gains a second job: Nxg6+ checks by discovery and attacks the ruea at the same time.',
    wrongMoveExplanation: 'Moving the ruea away gives up the discovery: the khun is no longer under attack and Black saves the ruea.',
    takeaway: 'When your own piece blocks a line, look for a move that opens the line and creates a second threat.',
    toMove: 'white',
    sideToMove: 'white',
    board: candidateBoard(
      ['g1', 'K', 'white'],
      ['e1', 'R', 'white'],
      ['e5', 'N', 'white'],
      ['a3', 'P', 'white'],
      ['b3', 'P', 'white'],
      ['h3', 'P', 'white'],
      ['e8', 'K', 'black'],
      ['h8', 'R', 'black'],
      ['g6', 'P', 'black'],
      ['d6', 'P', 'black'],
      ['a6', 'P', 'black'],
      ['b6', 'P', 'black'],
    ),
    tags: ['editorial-live', 'reviewed-practical', 'discovery', 'forcing-check', 'middlegame'],
  },
  {
    id: 9114,
    title: 'Khon Steps In Between Two Pieces',
    description: 'White to move. One khon move attacks the ruea and the ma at the same time.',
    explanation: 'Sd5 attacks the ruea on e6 and the ma on c6 together. Black can only move one of them, so White collects the other and wins a full piece.',
    source: 'Editorial training collection · authored lesson',
    theme: 'DoubleAttack',
    motif: 'Khon fork on two pieces',
    difficulty: 'intermediate',
    difficultyScore: 1400,
    streakTier: 'practical_attack',
    objective: 'White to move. Win a full piece with the only khon fork.',
    whyPositionMatters: 'Black is a whole ruea ahead, so White cannot afford a quiet move: the khon on d4 has one step that hits two black pieces at once.',
    dependsOnCounting: false,
    ruleImpact: 'No counting rule applies: the result is decided inside the forcing line.',
    acceptedMoves: [
      {
        move: candidateMove('d4', 'd5'),
        lineId: 'main',
        explanation: 'Sd5 forks the ruea on e6 and the ma on c6.',
      },
    ],
    solutionLines: [
      {
        id: 'main',
        label: 'Khon fork',
        moves: candidateLine('d4-d5', 'e6-e7', 'd5-c6'),
        outcome: {
          result: 'white-win',
          reason: 'material_win',
          explanation: 'The ruea steps away and Sxc6 wins the ma.',
        },
      },
    ],
    solution: candidateLine('d4-d5', 'e6-e7', 'd5-c6'),
    commonWrongMove: candidateMove('g3', 'g4'),
    hint1: 'The khon moves one step diagonally or one step forward. Which step hits two pieces?',
    hint2: 'Look at the square where the diagonals of the ruea on e6 and the ma on c6 cross.',
    keyIdea: 'A fork works when one piece attacks two targets at once: Sd5 hits the ruea and the ma, and Black can only save one.',
    wrongMoveExplanation: 'A bia move does nothing about the material deficit, and Black simply improves the position with both pieces still safe.',
    takeaway: 'When you are behind in material, look for the single move that attacks two pieces at the same time.',
    toMove: 'white',
    sideToMove: 'white',
    board: candidateBoard(
      ['b1', 'K', 'white'],
      ['d4', 'S', 'white'],
      ['e3', 'P', 'white'],
      ['g3', 'P', 'white'],
      ['e8', 'K', 'black'],
      ['e6', 'R', 'black'],
      ['c6', 'N', 'black'],
      ['a6', 'P', 'black'],
      ['b6', 'P', 'black'],
    ),
    tags: ['editorial-live', 'reviewed-practical', 'fork', 'double-attack', 'middlegame'],
  },
  {
    id: 9115,
    title: 'Take The Defender And Attack The Ruea',
    description: 'White to move. The black khon is the only piece guarding the ruea on f8.',
    explanation: 'Mxg7 removes the khon that defended the ruea on f8, and the met on g7 attacks the ruea at the same time. Black has to move the ruea, so White wins a full khon.',
    source: 'Editorial training collection · authored lesson',
    theme: 'RemovalOfDefender',
    motif: 'Remove the defender with tempo',
    difficulty: 'intermediate',
    difficultyScore: 1360,
    streakTier: 'practical_attack',
    objective: 'White to move. Win the black khon by taking the defender of the ruea.',
    whyPositionMatters: 'The khon on g7 is the only piece that guards the ruea on f8, so removing it wins material and forces the ruea to run at the same time.',
    dependsOnCounting: false,
    ruleImpact: 'No counting rule applies: the result is decided inside the forcing line.',
    acceptedMoves: [
      {
        move: candidateMove('f6', 'g7'),
        lineId: 'main',
        explanation: 'Mxg7 removes the defender and attacks the ruea on f8.',
      },
    ],
    solutionLines: [
      {
        id: 'main',
        label: 'Removal of the defender',
        moves: candidateLine('f6-g7'),
        outcome: {
          result: 'white-win',
          reason: 'material_win',
          explanation: 'Mxg7 wins the khon and attacks the ruea on f8, so Black must spend a move saving it.',
        },
      },
    ],
    solution: candidateLine('f6-g7'),
    commonWrongMove: candidateMove('b3', 'b4'),
    hint1: 'Which black piece is doing the defending?',
    hint2: 'The met on f6 is one diagonal step away from the defender of the ruea.',
    keyIdea: 'Removing the defender is strongest when the capturing piece also attacks the piece it used to guard.',
    wrongMoveExplanation: 'A bia move leaves the khon on g7 guarding the ruea, and Black keeps the material advantage.',
    takeaway: 'Find the defender first: taking it is worth more than taking the piece it guards.',
    toMove: 'white',
    sideToMove: 'white',
    board: candidateBoard(
      ['g1', 'K', 'white'],
      ['f6', 'M', 'white'],
      ['b3', 'P', 'white'],
      ['c3', 'P', 'white'],
      ['e8', 'K', 'black'],
      ['f8', 'R', 'black'],
      ['g7', 'S', 'black'],
      ['a6', 'P', 'black'],
      ['b6', 'P', 'black'],
    ),
    tags: ['editorial-live', 'reviewed-practical', 'removal-of-defender', 'trap', 'middlegame'],
  },
  {
    id: 9116,
    title: 'Stalemate Saves A Lost Ending',
    description: 'White to move. White is a ruea down; find the only move that saves the draw.',
    explanation: 'Mxh7 takes the ruea that was keeping Black mobile. Afterwards the black khun on a8 has no square: b8 and b7 are covered by the white khun on c7 and a7 is covered by the met on b6, while the black bia on a6 is blocked by the bia on a5. Black is stalemated and the game is drawn.',
    source: 'Editorial training collection · authored lesson',
    theme: 'SaveTheDraw',
    motif: 'Stalemate save',
    difficulty: 'intermediate',
    difficultyScore: 1320,
    streakTier: 'mate_pressure',
    objective: 'White to move. Find the only move that saves the draw by stalemate.',
    whyPositionMatters: 'White has a met and a promoted bia against a ruea, so normal play loses. The black khun is already boxed in and the ruea on h7 is the only black piece that still has a move.',
    dependsOnCounting: false,
    ruleImpact: 'Stalemate ends the game at once as a draw in Makruk, so no counting phase is ever reached.',
    goal: {
      kind: 'draw',
      result: 'draw',
      reason: 'stalemate',
    },
    acceptedMoves: [
      {
        move: candidateMove('g6', 'h7'),
        lineId: 'main',
        explanation: 'Mxh7 leaves Black with no legal move, so the game is drawn by stalemate.',
      },
    ],
    solutionLines: [
      {
        id: 'main',
        label: 'Stalemate',
        moves: candidateLine('g6-h7'),
        outcome: {
          result: 'draw',
          reason: 'stalemate',
          explanation: 'Black has no legal move and is not in check: stalemate, a draw.',
        },
      },
    ],
    solution: candidateLine('g6-h7'),
    commonWrongMove: candidateMove('c7', 'd8'),
    hint1: 'You cannot win this ending. Ask what a drawn position looks like.',
    hint2: 'The black khun has no squares left; only the ruea on h7 can still move.',
    keyIdea: 'The khun on c7 covers b8 and b7, the met on b6 covers a7, and the bia on a5 blocks the bia on a6. Taking the ruea on h7 leaves Black with no legal move at all.',
    wrongMoveExplanation: 'A khun move releases the black khun from the corner, and a ruea against a met and a promoted bia is a lost ending for White.',
    takeaway: 'When you are material down, check whether the opponent is one move away from having no legal move.',
    toMove: 'white',
    sideToMove: 'white',
    board: candidateBoard(
      ['c7', 'K', 'white'],
      ['a5', 'P', 'white'],
      ['b6', 'M', 'white'],
      ['g6', 'PM', 'white'],
      ['a8', 'K', 'black'],
      ['a6', 'P', 'black'],
      ['h7', 'R', 'black'],
    ),
    tags: ['editorial-live', 'reviewed-practical', 'defense', 'stalemate', 'save-the-draw', 'endgame'],
  },
  {
    id: 9118,
    title: 'Hold The Draw Until The Count Closes',
    description: 'White to move. White has only a khun against a ruea; the count is at 15 of 16, so find the only move that reaches the draw.',
    explanation: 'Kc1 keeps the khun out of the mating net: after Rh1+ the khun escapes to d2 and the game is not mate. The count then closes at 16 and the final attack fails, so the game is drawn by rule.',
    source: 'Editorial training collection · authored lesson',
    theme: 'CountingDraw',
    motif: 'Counting draw with a bare khun',
    difficulty: 'intermediate',
    difficultyScore: 1420,
    streakTier: 'mate_pressure',
    objective: 'White to move. Find the only move that reaches the counting draw.',
    whyPositionMatters: 'White is a whole ruea down, but the count is at 15 of the 16 moves Black is allowed. Black gets one final attack and must mate with it, so White only needs one move that survives.',
    dependsOnCounting: true,
    ruleImpact: 'Sak Mak counting is active at 15 of 16 for the bare khun side. White moves first, the count reaches 16, and Black gets one final attack: if that attack is not checkmate the game is drawn by counting.',
    counting: {
      active: true,
      type: 'pieces_honor',
      countingColor: 'white',
      strongerColor: 'black',
      currentCount: 15,
      startCount: 3,
      limit: 16,
      finalAttackPending: false,
    },
    goal: {
      kind: 'draw',
      result: 'draw',
      reason: 'counting_rule',
    },
    acceptedMoves: [
      {
        move: candidateMove('b1', 'c1'),
        lineId: 'main',
        explanation: 'Kc1 steps out of the mating net so the final attack cannot mate.',
      },
    ],
    solutionLines: [
      {
        id: 'main',
        label: 'Counting draw',
        moves: candidateLine('b1-c1', 'h2-h1'),
        outcome: {
          result: 'draw',
          reason: 'counting_rule',
          explanation: 'Black uses the final attack with Rh1+, the khun escapes to d2, and the count closes the game as a draw.',
        },
      },
    ],
    solution: candidateLine('b1-c1', 'h2-h1'),
    commonWrongMove: candidateMove('b1', 'a1'),
    hint1: 'Count first: Black gets only one more attack move before the game is drawn.',
    hint2: 'The ruea wants the first rank. Keep a square free for the khun on the d-file.',
    keyIdea: 'The count is at 15 of 16, so Black gets a single final attack. Kc1 leaves d2 free for the khun and the mate never lands.',
    wrongMoveExplanation: 'Ka1 walks into the corner: Rh1# is mate on the final attack, and the counting draw disappears.',
    takeaway: 'When the count is about to close, surviving one more move is worth more than saving material.',
    toMove: 'white',
    sideToMove: 'white',
    board: candidateBoard(
      ['b1', 'K', 'white'],
      ['b3', 'K', 'black'],
      ['h2', 'R', 'black'],
    ),
    tags: ['editorial-live', 'reviewed-practical', 'counting', 'counting-draw', 'sak-mak', 'endgame'],
  },
];

const MANUAL_REVIEW_DRAFTS: ManualReviewDraft[] = [
  {
    id: 9199,
    title: 'Imported Black Conversion Candidate: Met Takes Ma, Then Win the Ruea',
    description: 'Black to move. Begin with met takes ma and use the rook checks to pick up the white ruea on e6.',
    explanation: 'Imported from the same board image for manual review. This user-supplied conversion branch starts with met takes ma, then if White grabs on e6, Black checks with the h-file rook, swings to e2 with check, and finally takes the white ruea on e6.',
    source: 'Curated manual: image intake 2026-04-12 black met-takes-ma conversion candidate',
    theme: 'TrappedPiece',
    motif: 'Met takes ma, then rook win from imported board image',
    difficulty: 'advanced',
    difficultyScore: 1500,
    streakTier: 'forcing_conversion',
    verification: {
      engineSource: 'none',
      searchDepth: null,
      searchNodes: null,
      multiPvGap: null,
      onlyMoveChainLength: 1,
      countCriticality: 'none',
      verificationStatus: 'unverified',
    },
    objective: 'Black to move. Win a full knight with the checking rook capture on f3.',
    whyPositionMatters: 'This draft comes from the same user-supplied board image and reframes the practical question around the cleanest conversion: Black should take on f3 with check instead of grabbing with the met first.',
    dependsOnCounting: false,
    ruleImpact: 'No counting issue is part of the image intake yet. This conversion draft remains quarantined until the full practical replay is reviewed against Makruk movement.',
    goal: {
      kind: 'material-win',
      result: 'black-win',
      reason: 'material_win',
      minMaterialSwing: 300,
    },
    acceptedMoves: [
      {
        move: candidateMove('e4', 'f3'),
        lineId: 'main',
        explanation: 'The imported conversion branch starts with the met capture on f3.',
      },
    ],
    solutionLines: [
      {
        id: 'main',
        label: 'Imported conversion branch',
        moves: candidateLine('e4-f3'),
        outcome: {
          result: 'black-win',
          reason: 'material_win',
          explanation: 'The imported branch begins by taking the ma. The reviewed continuation after White grabs on e6 keeps the rook checks going and continues toward winning the white ruea.',
        },
      },
    ],
    solution: candidateLine('e4-f3'),
    hint1: 'Start with the met capture before you switch to the rook chase.',
    hint2: 'After Rh2+ and Re2+, the attack keeps going and the reviewed continuation targets the white ruea on e6.',
    keyIdea: 'The attack forces the king away so the rook on e6 can be collected in the continuation.',
    commonWrongMove: candidateMove('g3', 'g2'),
    wrongMoveExplanation: 'Checking with the g-file rook first looks natural, but this imported conversion branch is about taking the ma first and only then using the rook checks to win the ruea.',
    takeaway: 'An attack that does not finish in mate can still be the right practical line if it wins a full ruea cleanly afterwards.',
    toMove: 'black',
    sideToMove: 'black',
    boardOrientation: 'black',
    board: candidateBoard(
      ['f2', 'K', 'white'],
      ['b3', 'M', 'white'],
      ['c3', 'S', 'white'],
      ['e3', 'R', 'white'],
      ['f3', 'N', 'white'],
      ['a4', 'P', 'white'],
      ['b4', 'P', 'white'],
      ['e4', 'M', 'black'],
      ['b5', 'P', 'black'],
      ['g3', 'R', 'black'],
      ['h3', 'R', 'black'],
      ['b6', 'S', 'black'],
      ['c6', 'P', 'black'],
      ['e6', 'S', 'black'],
      ['c7', 'K', 'black'],
    ),
    tags: ['image-import', 'candidate-from-photo', 'conversion-candidate', 'material-vs-mate', 'needs-line-review'],
    origin: 'curated-manual',
  },
  {
    id: 9200,
    title: 'Imported Black Mate Candidate: Met Takes Ma, Then Ruea',
    description: 'Black to move. Begin with met takes ma, then continue the imported rook attack toward mate.',
    explanation: 'Imported from a board image for manual review. The current user-supplied branch starts with met takes ma. If White grabs on e6, Black checks with the rook on g2 and the second rook swings to h1 for mate.',
    source: 'Curated manual: image intake 2026-04-12 black met-takes-ma mate candidate (Facebook group source credited by community contributor)',
    sourceGameUrl: 'https://www.facebook.com/groups/351651509523917/permalink/1670793417609713/',
    sourceLicense: 'community-attribution',
    theme: 'MateIn3',
    motif: 'Met takes ma, then rook mate from imported board image',
    difficulty: 'advanced',
    difficultyScore: 1560,
    streakTier: 'mate_pressure',
    verification: {
      engineSource: 'none',
      searchDepth: null,
      searchNodes: null,
      multiPvGap: null,
      onlyMoveChainLength: 3,
      countCriticality: 'none',
      verificationStatus: 'unverified',
    },
    objective: 'Black to move. Checkmate White by starting with met takes ma.',
    whyPositionMatters: 'This draft comes from a user-supplied board image where the practical question is whether Black can take the ma first and still keep the mating net alive afterwards.',
    dependsOnCounting: false,
    ruleImpact: 'No counting issue is part of the image intake yet. This draft is quarantined until the exact mating replay is reviewed against Makruk movement.',
    goal: {
      kind: 'checkmate',
      result: 'black-win',
      reason: 'checkmate',
    },
    acceptedMoves: [
      {
        move: candidateMove('e4', 'f3'),
        lineId: 'main',
        explanation: 'The imported idea starts with the met capture on f3 before the rook checks begin.',
      },
    ],
    solutionLines: [
      {
        id: 'main',
        label: 'Imported attacking branch',
        moves: candidateLine('e4-f3', 'e3-e6', 'g3-g2', 'f2-e1', 'h3-h1'),
        outcome: {
          result: 'black-win',
          reason: 'checkmate',
          explanation: 'After White grabs on e6, the imported branch continues with a rook check on g2 and the second rook swing to h1 for mate.',
        },
      },
    ],
    solution: candidateLine('e4-f3', 'e3-e6', 'g3-g2', 'f2-e1', 'h3-h1'),
    hint1: 'Start with met takes ma before you switch to the rook checks.',
    hint2: 'If White grabs on e6, the key continuation is rook to g2 check, then the other rook swings to h1.',
    keyIdea: 'The material capture is only interesting because Black can still convert the attack with the two rooks afterwards.',
    commonWrongMove: candidateMove('g3', 'g2'),
    wrongMoveExplanation: 'Rook check first is tempting, but this imported draft is preserving the user-supplied idea that met takes ma still leaves the mating net intact.',
    takeaway: 'A material-first move can still be right when the mating attack survives the capture.',
    toMove: 'black',
    sideToMove: 'black',
    boardOrientation: 'black',
    board: candidateBoard(
      ['f2', 'K', 'white'],
      ['b3', 'M', 'white'],
      ['c3', 'S', 'white'],
      ['e3', 'R', 'white'],
      ['f3', 'N', 'white'],
      ['a4', 'P', 'white'],
      ['b4', 'P', 'white'],
      ['e4', 'M', 'black'],
      ['b5', 'P', 'black'],
      ['g3', 'R', 'black'],
      ['h3', 'R', 'black'],
      ['b6', 'S', 'black'],
      ['c6', 'P', 'black'],
      ['e6', 'S', 'black'],
      ['c7', 'K', 'black'],
    ),
    tags: ['image-import', 'candidate-from-photo', 'mate-candidate', 'material-vs-mate', 'needs-line-review'],
    origin: 'curated-manual',
  },
];

function createEditorialLivePuzzleCandidate(
  draft: PuzzleCandidateDraft,
  override: EditorialLiveOverride,
): Puzzle {
  const tagSet = new Set<string>([...(draft.tags ?? []), ...override.tags]);
  const preparedDraft: PuzzleCandidateDraft = {
    ...draft,
    ...override,
    sideToMove: draft.sideToMove ?? draft.toMove,
    origin: 'engine-generated',
    sourceGameId: null,
    sourcePly: null,
    sourceLicense: 'editorial-review',
    sourceGameUrl: null,
    tags: [...tagSet],
    streakTier: override.streakTier,
  };

  const generatedPuzzle = createGeneratedPuzzleCandidate(preparedDraft);

  return {
    ...generatedPuzzle,
    reviewStatus: 'ship',
    reviewChecklist: {
      themeClarity: 'pass',
      teachingValue: 'pass',
      duplicateRisk: 'clear',
      reviewNotes: 'Promoted into the editorial live pack to replace the older self-play-facing website puzzles.',
    },
  };
}

const CANDIDATE_DRAFTS: PuzzleCandidateDraft[] = [
  ...GENERATED_PUZZLE_CANDIDATE_DRAFTS.map(draft => ({
    ...draft,
    origin: 'engine-generated' as const,
  })),
  ...EDITORIAL_MANUAL_DRAFTS.map(draft => ({
    ...draft,
    origin: draft.origin ?? 'engine-generated',
  })),
  ...MANUAL_REVIEW_DRAFTS,
];

const REVIEWED_IMPORT_IDS = new Set<number>([
  9102, // Verified community puzzle promoted to live runtime pool.
]);

export const IMPORTED_PUZZLE_CANDIDATES: Puzzle[] = CANDIDATE_DRAFTS.map(draft =>
  EDITORIAL_LIVE_OVERRIDES.has(draft.id)
    ? createEditorialLivePuzzleCandidate(draft, EDITORIAL_LIVE_OVERRIDES.get(draft.id)!)
    : REVIEWED_IMPORT_IDS.has(draft.id)
    ? createReviewedImportedPuzzleCandidate(
      draft,
      'Promoted into the curated tactical pack because the motif is clear, legal, and worth replaying.',
    )
    : draft.origin === 'curated-manual'
    ? createImportedPuzzleCandidate(draft)
    : createGeneratedPuzzleCandidate(draft),
);
