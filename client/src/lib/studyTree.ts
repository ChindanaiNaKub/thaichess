import type { GameState, Move, PieceColor, Position } from '@shared/types';
import { createInitialGameState, createPositionState, makeMove, moveToNotation, posToAlgebraic } from '@shared/engine';
import { deserializeAnalysisPosition } from '@shared/engineAdapter';
import {
  STUDY_ANNOTATION_CSS_COLORS,
  createStudyNodeId,
  studyMoveSan,
  type StudyArrow,
  type StudyChapter,
  type StudyMoveNode,
  type StudySquare,
} from '@shared/study';
import type { Arrow, SquareHighlight } from './boardTypes';

export interface FlatStudyMove {
  node: StudyMoveNode;
  path: number[];
  ply: number;
  depth: number;
  isMainline: boolean;
  isVariation: boolean;
  moveNumber: number;
  isWhiteMove: boolean;
}

export function getChapterStartingTurn(position: string): PieceColor {
  const parts = position.trim().split(/\s+/);
  return parts[1] === 'b' ? 'black' : 'white';
}

export function getStudyStartState(chapter: Pick<StudyChapter, 'position' | 'counting'>): GameState {
  const snapshot = deserializeAnalysisPosition(chapter.position, chapter.counting);
  if (!snapshot) {
    return createInitialGameState(0, 0);
  }
  return createPositionState(snapshot.board, snapshot.turn, snapshot.counting);
}

export function isWhiteMoveAtPly(ply: number, startingTurn: PieceColor): boolean {
  const isEven = ply % 2 === 0;
  return startingTurn === 'white' ? isEven : !isEven;
}

export function getMoveNumberAtPly(ply: number, startingTurn: PieceColor): number {
  if (startingTurn === 'white') {
    return Math.floor(ply / 2) + 1;
  }
  return Math.floor((ply + 1) / 2) + 1;
}

export function flattenStudyTree(
  tree: StudyMoveNode[],
  startingTurn: PieceColor = 'white',
): FlatStudyMove[] {
  const result: FlatStudyMove[] = [];

  const walk = (nodes: StudyMoveNode[], parentPath: number[], ply: number, depth: number, inVariation: boolean) => {
    nodes.forEach((node, index) => {
      const path = [...parentPath, index];
      const isVariation = inVariation || index > 0;
      const entryDepth = index > 0 ? depth + 1 : depth;
      result.push({
        node,
        path,
        ply,
        depth: entryDepth,
        isMainline: !isVariation,
        isVariation,
        moveNumber: getMoveNumberAtPly(ply, startingTurn),
        isWhiteMove: isWhiteMoveAtPly(ply, startingTurn),
      });
      walk(node.children, path, ply + 1, entryDepth, isVariation);
    });
  };

  walk(tree, [], 0, 0, false);
  return result;
}

export function getNodeAtPath(tree: StudyMoveNode[], path: number[]): StudyMoveNode | null {
  let nodes = tree;
  let node: StudyMoveNode | null = null;
  for (const index of path) {
    node = nodes[index] ?? null;
    if (!node) return null;
    nodes = node.children;
  }
  return node;
}

export function getNodePath(tree: StudyMoveNode[], nodeId: string | null): number[] | null {
  if (!nodeId) return null;
  const stack: Array<{ nodes: StudyMoveNode[]; prefix: number[] }> = [{ nodes: tree, prefix: [] }];
  while (stack.length > 0) {
    const current = stack.pop()!;
    for (let index = current.nodes.length - 1; index >= 0; index -= 1) {
      const node = current.nodes[index];
      const path = [...current.prefix, index];
      if (node.id === nodeId) return path;
      if (node.children.length > 0) {
        stack.push({ nodes: node.children, prefix: path });
      }
    }
  }
  return null;
}

export function getMainlinePath(tree: StudyMoveNode[]): number[] {
  const path: number[] = [];
  let nodes = tree;
  while (nodes.length > 0) {
    path.push(0);
    nodes = nodes[0].children;
  }
  return path;
}

export function getMainlineNodes(tree: StudyMoveNode[]): StudyMoveNode[] {
  const nodes: StudyMoveNode[] = [];
  let current = tree;
  while (current.length > 0) {
    nodes.push(current[0]);
    current = current[0].children;
  }
  return nodes;
}

export function getAdjacentMovePath(
  tree: StudyMoveNode[],
  currentPath: number[],
  delta: -1 | 1,
  startingTurn: PieceColor = 'white',
): number[] | null {
  const flat = flattenStudyTree(tree, startingTurn);
  if (flat.length === 0) return null;
  if (currentPath.length === 0) {
    return delta === 1 ? flat[0].path : null;
  }
  const currentIndex = flat.findIndex((entry) => pathsEqual(entry.path, currentPath));
  if (currentIndex === -1) return null;
  const nextIndex = currentIndex + delta;
  if (nextIndex < 0 || nextIndex >= flat.length) return null;
  return flat[nextIndex].path;
}

export function pathsEqual(left: number[], right: number[]): boolean {
  if (left.length !== right.length) return false;
  for (let index = 0; index < left.length; index += 1) {
    if (left[index] !== right[index]) return false;
  }
  return true;
}

export interface StudyReplayResult {
  state: GameState;
  lastMove: Move | null;
  node: StudyMoveNode | null;
  path: number[];
}

export function getStateAtPath(
  chapter: Pick<StudyChapter, 'position' | 'counting' | 'tree'>,
  path: number[],
): StudyReplayResult {
  let state = getStudyStartState(chapter);
  let lastMove: Move | null = null;
  let node: StudyMoveNode | null = null;
  const appliedPath: number[] = [];

  for (const index of path) {
    const currentNodes: StudyMoveNode[] = node ? node.children : chapter.tree;
    const nextNode: StudyMoveNode | null = currentNodes[index] ?? null;
    if (!nextNode) break;
    const nextState = makeMove(state, nextNode.from, nextNode.to);
    if (!nextState) break;
    lastMove = nextState.moveHistory[nextState.moveHistory.length - 1] ?? null;
    state = nextState;
    node = nextNode;
    appliedPath.push(index);
  }

  return { state, lastMove, node, path: appliedPath };
}

export function getLastMoveForPath(
  chapter: Pick<StudyChapter, 'position' | 'counting' | 'tree'>,
  path: number[],
): Move | null {
  return getStateAtPath(chapter, path).lastMove;
}

export function toBoardArrows(arrows: StudyArrow[] | undefined): Arrow[] {
  if (!arrows?.length) return [];
  return arrows.map((arrow) => ({
    from: arrow.from,
    to: arrow.to,
    color: STUDY_ANNOTATION_CSS_COLORS[arrow.color],
  }));
}

export function toBoardHighlights(circles: StudySquare[] | undefined): SquareHighlight[] {
  if (!circles?.length) return [];
  return circles.map((circle) => ({
    pos: circle.square,
    color: STUDY_ANNOTATION_CSS_COLORS[circle.color],
  }));
}

export function chapterHasAnnotations(chapter: Pick<StudyChapter, 'tree'>): boolean {
  return hasNodeAnnotations(chapter.tree);
}

export function hasNodeAnnotations(tree: StudyMoveNode[]): boolean {
  const stack = [...tree];
  while (stack.length > 0) {
    const node = stack.pop()!;
    if (node.comment?.trim() || node.arrows?.length || node.circles?.length || node.nags?.length) {
      return true;
    }
    stack.push(...node.children);
  }
  return false;
}

export function countStudyNodes(tree: StudyMoveNode[]): number {
  let count = 0;
  const stack = [...tree];
  while (stack.length > 0) {
    const node = stack.pop()!;
    count += 1;
    stack.push(...node.children);
  }
  return count;
}

export function buildStudyTreeFromMoves(
  moves: Move[],
  startingState: GameState,
): StudyMoveNode[] {
  let state = startingState;
  const root: StudyMoveNode[] = [];
  let parentChildren = root;
  for (const move of moves) {
    const san = studyMoveSan(state as never, move.from, move.to)
      ?? (move.movedPiece ? moveToNotation(move, move.movedPiece) : `${posToAlgebraic(move.from)}${posToAlgebraic(move.to)}`);
    const node: StudyMoveNode = {
      id: createStudyNodeId(),
      from: move.from,
      to: move.to,
      san,
      children: [],
    };
    parentChildren.push(node);
    const nextState = makeMove(state, move.from, move.to);
    if (!nextState) {
      break;
    }
    state = nextState;
    parentChildren = node.children;
  }
  return root;
}

export function findChildMove(
  nodes: StudyMoveNode[],
  from: Position,
  to: Position,
): StudyMoveNode | null {
  return nodes.find((node) => node.from.row === from.row && node.from.col === from.col
    && node.to.row === to.row && node.to.col === to.col) ?? null;
}

export function getFlattenedMoveLabel(entry: FlatStudyMove): string {
  const prefix = entry.isWhiteMove ? `${entry.moveNumber}.` : `${entry.moveNumber}...`;
  return `${prefix} ${entry.node.san}`;
}
