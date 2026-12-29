import { describe, expect, it } from 'vitest';
import { createInitialGameState, getAllLegalMoves } from '@shared/engine';
import { getInitialStudyPosition, type StudyChapter } from '@shared/study';
import {
  createStudyEditorState,
  deleteStudyNode,
  getSelectedNode,
  playStudyMove,
  promoteVariation,
  selectStudyNode,
  setNodeComment,
  toggleNodeCircle,
  toggleNodeNag,
} from '../lib/studyEditor';
import { getStateAtPath } from '../lib/studyTree';

function baseChapter(): StudyChapter {
  return {
    id: 'chapter-1',
    studyId: 'study-1',
    title: 'Chapter 1',
    source: 'init',
    position: getInitialStudyPosition().position,
    counting: null,
    orientation: 'white',
    tags: {},
    tree: [],
    hideMoves: false,
    orderIndex: 0,
  };
}

function firstLegalMove(state: ReturnType<typeof createInitialGameState>) {
  return getAllLegalMoves(state.board, state.turn)[0];
}

describe('study editor actions', () => {
  it('appends mainline moves and creates variations', () => {
    let state = createStudyEditorState(baseChapter());
    const start = createInitialGameState(0, 0);
    const legal = getAllLegalMoves(start.board, start.turn);
    const moveA = legal[0];

    state = playStudyMove(state, moveA.from, moveA.to);
    expect(state.tree).toHaveLength(1);
    expect(state.selectedNodeId).toBe(state.tree[0].id);

    const afterA = getStateAtPath({ ...baseChapter(), tree: state.tree }, [0]);
    const reply = getAllLegalMoves(afterA.state.board, afterA.state.turn)[0];
    state = playStudyMove(state, reply.from, reply.to);
    expect(state.tree[0].children).toHaveLength(1);

    // Re-selecting the first move and playing a different move creates a variation sibling.
    state = selectStudyNode(state, state.tree[0].id);
    const alternativeReply = getAllLegalMoves(afterA.state.board, afterA.state.turn)
      .find((move) => move.from.row !== reply.from.row || move.from.col !== reply.from.col
        || move.to.row !== reply.to.row || move.to.col !== reply.to.col)!;
    state = playStudyMove(state, alternativeReply.from, alternativeReply.to);
    expect(state.tree[0].children).toHaveLength(2);
    expect(state.tree[0].children[0].from).toEqual(reply.from);
    expect(state.tree[0].children[1].from).toEqual(alternativeReply.from);
    expect(state.selectedNodeId).toBe(state.tree[0].children[1].id);
  });

  it('selects an existing child when the same move is replayed', () => {
    let state = createStudyEditorState(baseChapter());
    const start = createInitialGameState(0, 0);
    const move = firstLegalMove(start);
    state = playStudyMove(state, move.from, move.to);
    const childId = state.selectedNodeId;

    state = selectStudyNode(state, null);
    state = playStudyMove(state, move.from, move.to);
    expect(state.tree).toHaveLength(1);
    expect(state.selectedNodeId).toBe(childId);
  });

  it('deletes nodes and promotes variations to mainline', () => {
    let state = createStudyEditorState(baseChapter());
    const start = createInitialGameState(0, 0);
    const legal = getAllLegalMoves(start.board, start.turn);
    state = playStudyMove(state, legal[0].from, legal[0].to);
    const mainId = state.tree[0].id;

    state = selectStudyNode(state, null);
    state = playStudyMove(state, legal[1].from, legal[1].to);
    const variationId = state.tree[1].id;
    expect(state.tree).toHaveLength(2);

    state = promoteVariation(state, variationId);
    expect(state.tree[0].id).toBe(variationId);
    expect(state.tree[1].id).toBe(mainId);

    state = deleteStudyNode(state, variationId);
    expect(state.tree).toHaveLength(1);
    expect(state.tree[0].id).toBe(mainId);
    expect(state.selectedNodeId).toBeNull();
  });

  it('updates node comments, NAGs, and circles immutably', () => {
    let state = createStudyEditorState(baseChapter());
    const start = createInitialGameState(0, 0);
    const move = firstLegalMove(start);
    state = playStudyMove(state, move.from, move.to);
    const nodeId = state.tree[0].id;
    const original = state;

    state = setNodeComment(state, nodeId, 'Good move');
    expect(state.tree[0].comment).toBe('Good move');
    expect(original.tree[0].comment).toBeUndefined();

    state = toggleNodeNag(state, nodeId, '!');
    expect(getSelectedNode(state)?.nags).toEqual(['!']);
    state = toggleNodeNag(state, nodeId, '!');
    expect(getSelectedNode(state)?.nags).toBeUndefined();

    state = toggleNodeCircle(state, nodeId, move.to, 'green');
    expect(getSelectedNode(state)?.circles).toEqual([{ square: move.to, color: 'green' }]);
    state = toggleNodeCircle(state, nodeId, move.to, 'green');
    expect(getSelectedNode(state)?.circles).toBeUndefined();
  });
});
