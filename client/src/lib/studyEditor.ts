import type { PieceColor, Position } from '@shared/types';
import {
  STUDY_LIMITS,
  createStudyNodeId,
  studyMoveSan,
  type StudyChapter,
  type StudyMoveNode,
  type StudySquare,
} from '@shared/study';
import { STUDY_ANNOTATION_CSS_COLORS, type StudyArrow } from '@shared/study';
import {
  countStudyNodes,
  findChildMove,
  getNodeAtPath,
  getNodePath,
  getStateAtPath,
} from './studyTree';

export interface StudyEditorState {
  chapterId: string;
  title: string;
  position: string;
  counting: string | null;
  orientation: PieceColor;
  tags: Record<string, string>;
  hideMoves: boolean;
  tree: StudyMoveNode[];
  selectedNodeId: string | null;
}

export interface StudyEditorMetaPatch {
  title?: string;
  tags?: Record<string, string>;
  orientation?: PieceColor;
  hideMoves?: boolean;
  position?: string;
  counting?: string | null;
}

export function createStudyEditorState(chapter: StudyChapter): StudyEditorState {
  return {
    chapterId: chapter.id,
    title: chapter.title,
    position: chapter.position,
    counting: chapter.counting,
    orientation: chapter.orientation,
    tags: { ...chapter.tags },
    hideMoves: chapter.hideMoves,
    tree: chapter.tree,
    selectedNodeId: null,
  };
}

export function getSelectedNodePath(state: StudyEditorState): number[] | null {
  return getNodePath(state.tree, state.selectedNodeId);
}

export function getSelectedNode(state: StudyEditorState): StudyMoveNode | null {
  const path = getSelectedNodePath(state);
  if (!path) return null;
  return getNodeAtPath(state.tree, path);
}

export function getEditorGameState(state: StudyEditorState) {
  const path = getSelectedNodePath(state) ?? [];
  return getStateAtPath({ position: state.position, counting: state.counting, tree: state.tree }, path);
}

export function selectStudyNode(state: StudyEditorState, nodeId: string | null): StudyEditorState {
  if (!nodeId) return { ...state, selectedNodeId: null };
  const path = getNodePath(state.tree, nodeId);
  if (!path) return state;
  return { ...state, selectedNodeId: nodeId };
}

function appendNode(tree: StudyMoveNode[], nodeId: string, newNode: StudyMoveNode): StudyMoveNode[] {
  return tree.map((node) => {
    if (node.id === nodeId) {
      return { ...node, children: [...node.children, newNode] };
    }
    if (node.children.length === 0) return node;
    return { ...node, children: appendNode(node.children, nodeId, newNode) };
  });
}

export function playStudyMove(state: StudyEditorState, from: Position, to: Position): StudyEditorState {
  if (countStudyNodes(state.tree) >= STUDY_LIMITS.nodesPerChapterMax) {
    return state;
  }
  const selected = getSelectedNode(state);
  const container = selected ? selected.children : state.tree;
  const existing = findChildMove(container, from, to);
  if (existing) {
    return { ...state, selectedNodeId: existing.id };
  }

  const replay = getEditorGameState(state);
  const san = studyMoveSan(replay.state as never, from, to);
  if (!san) return state;

  const newNode: StudyMoveNode = {
    id: createStudyNodeId(),
    from,
    to,
    san,
    children: [],
  };
  const nextTree = selected
    ? appendNode(state.tree, selected.id, newNode)
    : [...state.tree, newNode];
  return { ...state, tree: nextTree, selectedNodeId: newNode.id };
}

interface NodeUpdateResult {
  tree: StudyMoveNode[];
  found: boolean;
}

function updateNodeById(
  tree: StudyMoveNode[],
  nodeId: string,
  updater: (node: StudyMoveNode) => StudyMoveNode,
): NodeUpdateResult {
  let found = false;
  const next = tree.map((node) => {
    if (node.id === nodeId) {
      found = true;
      return updater(node);
    }
    if (node.children.length === 0) return node;
    const childResult = updateNodeById(node.children, nodeId, updater);
    if (childResult.found) {
      found = true;
      return { ...node, children: childResult.tree };
    }
    return node;
  });
  return { tree: found ? next : tree, found };
}

function findParentNodeId(tree: StudyMoveNode[], nodeId: string, parentId: string | null = null): string | null | undefined {
  for (const node of tree) {
    if (node.id === nodeId) return parentId;
    const nested = findParentNodeId(node.children, nodeId, node.id);
    if (nested !== undefined) return nested;
  }
  return undefined;
}

function updateSiblingsAtPath(
  tree: StudyMoveNode[],
  path: number[],
  updater: (siblings: StudyMoveNode[]) => StudyMoveNode[] | null,
): StudyMoveNode[] | null {
  if (path.length === 0) return updater(tree);
  const parentPath = path.slice(0, -1);
  if (parentPath.length === 0) return updater(tree);
  const parentNode = getNodeAtPath(tree, parentPath);
  if (!parentNode) return null;
  const updatedChildren = updater(parentNode.children);
  if (!updatedChildren) return null;
  const result = updateNodeById(tree, parentNode.id, (node) => ({ ...node, children: updatedChildren }));
  return result.tree;
}

export function deleteStudyNode(state: StudyEditorState, nodeId: string): StudyEditorState {
  const path = getNodePath(state.tree, nodeId);
  if (!path) return state;
  const parentId = findParentNodeId(state.tree, nodeId);
  const parentNodeId = parentId === undefined ? null : parentId;
  const index = path[path.length - 1];
  const nextTree = updateSiblingsAtPath(state.tree, path, (siblings) => {
    if (index < 0 || index >= siblings.length) return null;
    return [...siblings.slice(0, index), ...siblings.slice(index + 1)];
  });
  if (!nextTree) return state;
  return { ...state, tree: nextTree, selectedNodeId: parentNodeId };
}

export function promoteVariation(state: StudyEditorState, nodeId: string): StudyEditorState {
  const path = getNodePath(state.tree, nodeId);
  if (!path) return state;
  const index = path[path.length - 1];
  if (index === 0) return state;
  const nextTree = updateSiblingsAtPath(state.tree, path, (siblings) => {
    const node = siblings[index];
    if (!node) return null;
    return [node, ...siblings.slice(0, index), ...siblings.slice(index + 1)];
  });
  if (!nextTree) return state;
  return { ...state, tree: nextTree, selectedNodeId: nodeId };
}

export function setNodeComment(state: StudyEditorState, nodeId: string, comment: string): StudyEditorState {
  const trimmed = comment.length > STUDY_LIMITS.commentMax ? comment.slice(0, STUDY_LIMITS.commentMax) : comment;
  const result = updateNodeById(state.tree, nodeId, (node) => {
    const next = { ...node };
    if (trimmed.trim().length === 0) {
      delete next.comment;
    } else {
      next.comment = trimmed;
    }
    return next;
  });
  return result.found ? { ...state, tree: result.tree } : state;
}

export function toggleNodeNag(state: StudyEditorState, nodeId: string, nag: string): StudyEditorState {
  const result = updateNodeById(state.tree, nodeId, (node) => {
    const nags = node.nags ?? [];
    const nextNags = nags.includes(nag) ? nags.filter((value) => value !== nag) : [...nags, nag];
    const next = { ...node };
    if (nextNags.length === 0) {
      delete next.nags;
    } else {
      next.nags = nextNags;
    }
    return next;
  });
  return result.found ? { ...state, tree: result.tree } : state;
}

export function setNodeArrows(state: StudyEditorState, nodeId: string, arrows: StudyArrow[]): StudyEditorState {
  const result = updateNodeById(state.tree, nodeId, (node) => {
    const next = { ...node };
    if (arrows.length === 0) {
      delete next.arrows;
    } else {
      next.arrows = arrows.slice(0, STUDY_LIMITS.arrowsMax);
    }
    return next;
  });
  return result.found ? { ...state, tree: result.tree } : state;
}

export function setNodeCircles(state: StudyEditorState, nodeId: string, circles: StudySquare[]): StudyEditorState {
  const result = updateNodeById(state.tree, nodeId, (node) => {
    const next = { ...node };
    if (circles.length === 0) {
      delete next.circles;
    } else {
      next.circles = circles.slice(0, STUDY_LIMITS.circlesMax);
    }
    return next;
  });
  return result.found ? { ...state, tree: result.tree } : state;
}

export function toggleNodeCircle(
  state: StudyEditorState,
  nodeId: string,
  square: StudySquare['square'],
  color: StudySquare['color'],
): StudyEditorState {
  const node = getNodeAtPath(state.tree, getNodePath(state.tree, nodeId) ?? []);
  if (!node) return state;
  const circles = node.circles ?? [];
  const existingIndex = circles.findIndex(
    (circle) => circle.square.row === square.row && circle.square.col === square.col,
  );
  if (existingIndex === -1) {
    return setNodeCircles(state, nodeId, [...circles, { square, color }]);
  }
  if (circles[existingIndex].color === color) {
    return setNodeCircles(state, nodeId, circles.filter((_, index) => index !== existingIndex));
  }
  return setNodeCircles(
    state,
    nodeId,
    circles.map((circle, index) => (index === existingIndex ? { ...circle, color } : circle)),
  );
}

export function updateStudyEditorMeta(state: StudyEditorState, patch: StudyEditorMetaPatch): StudyEditorState {
  return {
    ...state,
    title: patch.title ?? state.title,
    tags: patch.tags ?? state.tags,
    orientation: patch.orientation ?? state.orientation,
    hideMoves: patch.hideMoves ?? state.hideMoves,
    position: patch.position ?? state.position,
    counting: patch.counting !== undefined ? patch.counting : state.counting,
  };
}

export function getBoardArrowColor(): string {
  return STUDY_ANNOTATION_CSS_COLORS.green;
}
