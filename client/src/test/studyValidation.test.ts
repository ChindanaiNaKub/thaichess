import { describe, expect, it } from 'vitest';
import { createInitialGameState, getAllLegalMoves, makeMove } from '@shared/engine';
import { getInitialStudyPosition, studyMoveSan, type StudyMoveNode } from '@shared/study';
import {
  StudyChapterCreateSchema,
  StudyChapterUpdateSchema,
  StudyCreateSchema,
  StudyMemberSchema,
  StudyPgnImportSchema,
  StudyUpdateSchema,
} from '@shared/validation';

function makeNode(
  state: ReturnType<typeof import('@shared/engine').createInitialGameState>,
  move: { from: { row: number; col: number }; to: { row: number; col: number } },
): { node: StudyMoveNode; nextState: ReturnType<typeof makeMove> } {
  const san = studyMoveSan(state as never, move.from, move.to);
  return {
    node: {
      id: 'node-1',
      from: move.from,
      to: move.to,
      san: san ?? 'x',
      children: [],
    },
    nextState: makeMove(state, move.from, move.to),
  };
}

describe('study validation', () => {
  it('validates study metadata limits and visibility', () => {
    expect(StudyCreateSchema.safeParse({ name: 'My study' }).success).toBe(true);
    expect(StudyCreateSchema.safeParse({ name: '' }).success).toBe(false);
    expect(StudyCreateSchema.safeParse({ name: 'x'.repeat(121) }).success).toBe(false);
    expect(StudyCreateSchema.safeParse({ name: 'Study', visibility: 'secret' }).success).toBe(false);
    expect(StudyCreateSchema.safeParse({ name: 'Study', description: 'x'.repeat(4001) }).success).toBe(false);
  });

  it('requires expectedRevision when updating study metadata', () => {
    expect(StudyUpdateSchema.safeParse({ name: 'Updated', expectedRevision: 2 }).success).toBe(true);
    expect(StudyUpdateSchema.safeParse({ name: 'Updated' }).success).toBe(false);
    expect(StudyUpdateSchema.safeParse({ expectedRevision: 0 }).success).toBe(false);
  });

  it('rejects invalid chapter positions', () => {
    const parsed = StudyChapterCreateSchema.safeParse({
      title: 'Bad',
      position: '8/8/8/8/8/8/8/8 w',
    });
    expect(parsed.success).toBe(false);
  });

  it('rejects illegal moves in a chapter tree', () => {
    const parsed = StudyChapterCreateSchema.safeParse({
      title: 'Illegal',
      position: getInitialStudyPosition().position,
      tree: [{
        id: 'n1',
        from: { row: 0, col: 0 },
        to: { row: 7, col: 7 },
        san: 'Ka8',
        children: [],
      }],
    });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      expect(parsed.error.issues.some((issue) => /illegal/i.test(issue.message))).toBe(true);
    }
  });

  it('accepts a legal move tree and rejects oversized trees', () => {
    const start = createInitialGameState(0, 0);
    const legal = getAllLegalMoves(start.board, start.turn);
    const { node } = makeNode(start, legal[0]);
    expect(StudyChapterCreateSchema.safeParse({
      title: 'Good',
      position: getInitialStudyPosition().position,
      tree: [node],
    }).success).toBe(true);

    const hugeTree: StudyMoveNode[] = Array.from({ length: 2001 }, () => ({
      id: 'n1',
      from: { row: 0, col: 0 },
      to: { row: 7, col: 7 },
      san: 'x',
      children: [],
    }));
    const parsedHuge = StudyChapterCreateSchema.safeParse({
      title: 'Huge',
      position: getInitialStudyPosition().position,
      tree: hugeTree,
    });
    expect(parsedHuge.success).toBe(false);
  });

  it('rejects oversized chapter JSON payloads', () => {
    const longComment = 'x'.repeat(4000);
    const nodes: StudyMoveNode[] = Array.from({ length: 20 }, (_, index) => ({
      id: `node-${index}`,
      from: { row: 0, col: 0 },
      to: { row: 0, col: 1 },
      san: 'x',
      comment: longComment,
      children: [],
    }));
    const parsed = StudyChapterUpdateSchema.safeParse({ tree: nodes });
    expect(parsed.success).toBe(false);
  });

  it('validates member and PGN import payloads', () => {
    expect(StudyMemberSchema.safeParse({ usernameOrUserId: 'player', role: 'contributor' }).success).toBe(true);
    expect(StudyMemberSchema.safeParse({ usernameOrUserId: 'player', role: 'owner' }).success).toBe(false);
    expect(StudyPgnImportSchema.safeParse({ pgn: '' }).success).toBe(false);
    expect(StudyPgnImportSchema.safeParse({ pgn: '1. a1a8 *' }).success).toBe(true);
  });
});
