import type { CountingState, PieceColor, Position } from './types';
import { createInitialGameState, createPositionState, getLegalMoves, makeMove, moveToNotation, posToAlgebraic } from './engine';
import { deserializeAnalysisPosition, serializeBoardPosition } from './engineAdapter';
import { getMakrukPositionValidationErrors } from './makrukPositionValidation';

export type StudyVisibility = 'public' | 'unlisted' | 'private';
export type StudyMemberRole = 'owner' | 'contributor' | 'reader';
export type StudyChapterSource = 'init' | 'edit' | 'fen' | 'pgn' | 'game';
export type StudyAnnotationColor = 'green' | 'red' | 'blue' | 'yellow';

export interface StudyArrow {
  from: Position;
  to: Position;
  color: StudyAnnotationColor;
}

export interface StudySquare {
  square: Position;
  color: StudyAnnotationColor;
}

export interface StudyMoveNode {
  id: string;
  from: Position;
  to: Position;
  san: string;
  nags?: string[];
  comment?: string;
  arrows?: StudyArrow[];
  circles?: StudySquare[];
  children: StudyMoveNode[];
}

export interface StudyChapter {
  id: string;
  studyId: string;
  title: string;
  source: StudyChapterSource;
  position: string;
  counting: string | null;
  orientation: PieceColor;
  tags: Record<string, string>;
  tree: StudyMoveNode[];
  hideMoves: boolean;
  orderIndex: number;
}

export interface StudyChapterInput {
  title: string;
  source: StudyChapterSource;
  position: string;
  counting: string | null;
  orientation: PieceColor;
  tags: Record<string, string>;
  tree: StudyMoveNode[];
  hideMoves: boolean;
}

export interface StudySummary {
  id: string;
  name: string;
  ownerId: string;
  ownerUsername: string;
  visibility: StudyVisibility;
  likesCount: number;
  viewsCount: number;
  chapterCount: number;
  previewChapters: string[];
  memberPreview: string[];
  updatedAt: number;
  createdAt: number;
}

export interface StudyMember {
  userId: string;
  username: string;
  role: StudyMemberRole;
  joinedAt: number;
}

export interface StudyDetails extends StudySummary {
  description: string;
  topics: string[];
  revision: number;
  chapters: StudyChapter[];
  members: StudyMember[];
  callerRole: StudyMemberRole | null;
  liked: boolean;
}

export const STUDY_VISIBILITIES: readonly StudyVisibility[] = ['public', 'unlisted', 'private'];
export const STUDY_MEMBER_ROLES: readonly StudyMemberRole[] = ['owner', 'contributor', 'reader'];
export const STUDY_CHAPTER_SOURCES: readonly StudyChapterSource[] = ['init', 'edit', 'fen', 'pgn', 'game'];
export const STUDY_ANNOTATION_COLORS: readonly StudyAnnotationColor[] = ['green', 'red', 'blue', 'yellow'];

export const STUDY_NAG_OPTIONS = ['!', '?', '!!', '??', '!?', '?!'] as const;
export const STUDY_NAG_TO_PGN: Record<string, string> = {
  '!': '$1',
  '?': '$2',
  '!!': '$3',
  '??': '$4',
  '!?': '$5',
  '?!': '$6',
};
export const STUDY_PGN_TO_NAG: Record<string, string> = {
  '$1': '!',
  '$2': '?',
  '$3': '!!',
  '$4': '??',
  '$5': '!?',
  '$6': '?!',
};

export const STUDY_ANNOTATION_CSS_COLORS: Record<StudyAnnotationColor, string> = {
  green: '#15781B80',
  red: '#88202080',
  blue: '#00308880',
  yellow: '#e68f00cc',
};

export const STUDY_ANNOTATION_PGN_CODES: Record<StudyAnnotationColor, string> = {
  green: 'G',
  red: 'R',
  blue: 'B',
  yellow: 'Y',
};

export const STUDY_PGN_TO_ANNOTATION_COLOR: Record<string, StudyAnnotationColor> = {
  G: 'green',
  R: 'red',
  B: 'blue',
  Y: 'yellow',
};

export const STUDY_LIMITS = {
  nameMax: 120,
  chapterTitleMax: 200,
  descriptionMax: 4000,
  commentMax: 4000,
  chaptersMax: 100,
  nodesPerChapterMax: 2000,
  chapterJsonMaxBytes: 64 * 1024,
  membersMax: 30,
  topicsMax: 10,
  topicMax: 40,
  tagsMax: 20,
  tagKeyMax: 40,
  tagValueMax: 200,
  nagsMax: 10,
  arrowsMax: 20,
  circlesMax: 20,
  pgnMaxBytes: 512 * 1024,
  searchQueryMin: 2,
  listLimitDefault: 20,
  listLimitMax: 50,
  chatMessageMax: 500,
} as const;

export function isValidStudyVisibility(value: unknown): value is StudyVisibility {
  return typeof value === 'string' && (STUDY_VISIBILITIES as readonly string[]).includes(value);
}

export function isValidStudyMemberRole(value: unknown): value is StudyMemberRole {
  return typeof value === 'string' && (STUDY_MEMBER_ROLES as readonly string[]).includes(value);
}

export function isValidStudyChapterSource(value: unknown): value is StudyChapterSource {
  return typeof value === 'string' && (STUDY_CHAPTER_SOURCES as readonly string[]).includes(value);
}

export function isValidAnnotationColor(value: unknown): value is StudyAnnotationColor {
  return typeof value === 'string' && (STUDY_ANNOTATION_COLORS as readonly string[]).includes(value);
}

export function canReadStudy(
  visibility: StudyVisibility,
  callerRole: StudyMemberRole | null,
): boolean {
  if (visibility === 'private') return callerRole !== null;
  return true;
}

export function canEditStudy(callerRole: StudyMemberRole | null): boolean {
  return callerRole === 'owner' || callerRole === 'contributor';
}

export function canManageStudy(callerRole: StudyMemberRole | null): boolean {
  return callerRole === 'owner';
}

export function byteLength(value: string): number {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(value).length;
  }
  return value.length;
}

export function createStudyId(): string {
  const cryptoObj = globalThis.crypto;
  if (cryptoObj && typeof cryptoObj.randomUUID === 'function') {
    return cryptoObj.randomUUID();
  }
  return `study_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export function createStudyNodeId(): string {
  const cryptoObj = globalThis.crypto;
  if (cryptoObj && typeof cryptoObj.randomUUID === 'function') {
    return cryptoObj.randomUUID();
  }
  return `node_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export function createInitialStudyState() {
  return createInitialGameState(0, 0);
}

export function serializeStudyBoard(board: Parameters<typeof serializeBoardPosition>[0]): string {
  return serializeBoardPosition(board);
}

export function getInitialStudyPosition(): { position: string; counting: string | null } {
  const state = createInitialStudyState();
  return {
    position: `${serializeBoardPosition(state.board)} ${state.turn === 'white' ? 'w' : 'b'}`,
    counting: null,
  };
}

export function countStudyTreeNodes(tree: StudyMoveNode[]): number {
  let count = 0;
  const stack: StudyMoveNode[] = [...tree];
  while (stack.length > 0) {
    const node = stack.pop()!;
    count += 1;
    for (const child of node.children) {
      stack.push(child);
    }
  }
  return count;
}

export interface StudyTreeValidationResult {
  valid: boolean;
  errors: string[];
}

function isPosition(value: unknown): value is Position {
  if (!value || typeof value !== 'object') return false;
  const pos = value as Position;
  return Number.isInteger(pos.row) && Number.isInteger(pos.col)
    && pos.row >= 0 && pos.row < 8 && pos.col >= 0 && pos.col < 8;
}

function validateAnnotations(node: StudyMoveNode, errors: string[]): void {
  if (node.arrows) {
    if (node.arrows.length > STUDY_LIMITS.arrowsMax) {
      errors.push('A node has too many arrows.');
    }
    for (const arrow of node.arrows) {
      if (!isPosition(arrow.from) || !isPosition(arrow.to)) {
        errors.push('A node arrow has an invalid square.');
      }
      if (!isValidAnnotationColor(arrow.color)) {
        errors.push('A node arrow has an invalid color.');
      }
    }
  }
  if (node.circles) {
    if (node.circles.length > STUDY_LIMITS.circlesMax) {
      errors.push('A node has too many circles.');
    }
    for (const circle of node.circles) {
      if (!isPosition(circle.square)) {
        errors.push('A node circle has an invalid square.');
      }
      if (!isValidAnnotationColor(circle.color)) {
        errors.push('A node circle has an invalid color.');
      }
    }
  }
}

export function validateStudyChapterPosition(
  position: string,
  counting: string | null,
): string[] {
  const snapshot = deserializeAnalysisPosition(position, counting);
  if (!snapshot) {
    return ['Starting position is invalid.'];
  }
  return getMakrukPositionValidationErrors(snapshot.board);
}

export function validateStudyTree(
  position: string,
  counting: string | null,
  tree: StudyMoveNode[],
): StudyTreeValidationResult {
  const errors: string[] = [];
  const snapshot = deserializeAnalysisPosition(position, counting);
  if (!snapshot) {
    return { valid: false, errors: ['Starting position is invalid.'] };
  }

  const boardErrors = getMakrukPositionValidationErrors(snapshot.board);
  if (boardErrors.length > 0) {
    return { valid: false, errors: boardErrors };
  }

  const totalNodes = countStudyTreeNodes(tree);
  if (totalNodes > STUDY_LIMITS.nodesPerChapterMax) {
    errors.push(`Chapter has more than ${STUDY_LIMITS.nodesPerChapterMax} moves.`);
  }

  const serializedTree = JSON.stringify(tree);
  if (byteLength(serializedTree) > STUDY_LIMITS.chapterJsonMaxBytes) {
    errors.push('Chapter move tree is too large.');
  }

  const startState = createPositionState(snapshot.board, snapshot.turn, snapshot.counting);
  let moveCounter = 0;

  const visit = (nodes: StudyMoveNode[], parentState: ReturnType<typeof createPositionState> | null, path: string) => {
    for (const node of nodes) {
      moveCounter += 1;
      const label = path ? `${path} variation move ${moveCounter}` : `Move ${moveCounter}`;
      if (!node || typeof node !== 'object') {
        errors.push('Chapter contains an invalid move node.');
        continue;
      }
      if (!isPosition(node.from) || !isPosition(node.to)) {
        errors.push(`${label}: invalid square.`);
        continue;
      }
      if (typeof node.san !== 'string' || node.san.length === 0) {
        errors.push(`${label}: missing move notation.`);
      }
      if (node.comment && node.comment.length > STUDY_LIMITS.commentMax) {
        errors.push(`${label}: comment is too long.`);
      }
      if (node.nags && node.nags.length > STUDY_LIMITS.nagsMax) {
        errors.push(`${label}: too many NAGs.`);
      }
      validateAnnotations(node, errors);
      if (!Array.isArray(node.children)) {
        errors.push(`${label}: missing child moves.`);
        continue;
      }

      if (!parentState) continue;
      const nextState = makeMove(parentState, node.from, node.to);
      if (!nextState) {
        errors.push(`${label}: illegal move ${posToAlgebraic(node.from)}-${posToAlgebraic(node.to)}.`);
        continue;
      }
      if (errors.length > 50) return;
      visit(node.children, nextState, `${path}/${node.id || moveCounter}`);
    }
  };

  visit(tree, startState, '');

  return { valid: errors.length === 0, errors };
}

export function buildStudyMoveNode(
  from: Position,
  to: Position,
  state: { board: Array<Array<{ type: string; color: string } | null>>; turn: PieceColor },
  overrides: Partial<Omit<StudyMoveNode, 'id' | 'from' | 'to' | 'children'>> = {},
): StudyMoveNode | null {
  const piece = state.board[from.row]?.[from.col];
  if (!piece) return null;
  const legal = getLegalMoves(state.board as never, from);
  if (!legal.some(target => target.row === to.row && target.col === to.col)) return null;
  const notation = moveToNotation({ from, to }, piece as never);
  return {
    id: createStudyNodeId(),
    from,
    to,
    san: overrides.san ?? notation,
    ...overrides,
    children: [],
  };
}

export function studyMoveSan(
  state: { board: Parameters<typeof getLegalMoves>[0]; turn: PieceColor } & Record<string, unknown>,
  from: Position,
  to: Position,
): string | null {
  const piece = state.board[from.row]?.[from.col];
  if (!piece) return null;
  const nextState = makeMove(state as never, from, to);
  if (!nextState) return null;
  const move = nextState.moveHistory[nextState.moveHistory.length - 1];
  if (!move) return null;
  const base = moveToNotation(move, piece);
  if (nextState.isCheckmate) return `${base}#`;
  if (nextState.isCheck) return `${base}+`;
  return base;
}

export type CountingStateInput = CountingState | null;
