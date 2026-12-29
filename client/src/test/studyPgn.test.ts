import { describe, expect, it } from 'vitest';
import { createInitialGameState, getAllLegalMoves, makeMove } from '@shared/engine';
import { serializeBoardPosition } from '@shared/engineAdapter';
import {
  STUDY_NAG_OPTIONS,
  getInitialStudyPosition,
  studyMoveSan,
  type StudyMoveNode,
} from '@shared/study';
import { parseStudyPgn, serializeStudyPgn, type StudyPgnChapter } from '@shared/studyPgn';

function legalMoves(state: ReturnType<typeof createInitialGameState>) {
  return getAllLegalMoves(state.board, state.turn);
}

function buildNode(
  state: ReturnType<typeof createInitialGameState>,
  move: { from: { row: number; col: number }; to: { row: number; col: number } },
  extra: Partial<StudyMoveNode> = {},
): { node: StudyMoveNode; nextState: ReturnType<typeof createInitialGameState> } {
  const san = studyMoveSan(state as never, move.from, move.to);
  if (!san) throw new Error('move should be legal');
  const nextState = makeMove(state, move.from, move.to);
  if (!nextState) throw new Error('move should apply');
  return {
    node: {
      id: `node-${Math.random().toString(36).slice(2)}`,
      from: move.from,
      to: move.to,
      san,
      children: [],
      ...extra,
    },
    nextState,
  };
}

function chapterRoundTrip(chapter: StudyPgnChapter): StudyPgnChapter {
  const pgn = serializeStudyPgn({ id: 'study-1', name: 'Test Study' }, [chapter]);
  const parsed = parseStudyPgn(pgn);
  expect(parsed.errors).toEqual([]);
  expect(parsed.chapters).toHaveLength(1);
  return parsed.chapters[0];
}

function stripIds(nodes: StudyMoveNode[]): unknown[] {
  return nodes.map((node) => ({
    from: node.from,
    to: node.to,
    san: node.san,
    nags: node.nags,
    comment: node.comment,
    arrows: node.arrows,
    circles: node.circles,
    children: stripIds(node.children),
  }));
}

describe('study PGN round trip', () => {
  it('round-trips a chapter with variations, comments, NAGs, arrows, and circles', () => {
    const start = createInitialGameState(0, 0);
    const [moveA, moveB, moveC] = legalMoves(start);
    const main = buildNode(start, moveA, {
      comment: 'Main line idea',
      nags: [STUDY_NAG_OPTIONS[0]],
      arrows: [{ from: moveA.from, to: moveA.to, color: 'green' }],
      circles: [{ square: moveA.to, color: 'red' }],
    });
    const replies = legalMoves(main.nextState);
    const mainContinuation = buildNode(main.nextState, replies[0], { comment: 'Second move' });
    const mainContinuationVariation = buildNode(main.nextState, replies[1], { comment: 'Alternative' });
    mainContinuation.node.children = [];
    main.node.children = [mainContinuation.node, mainContinuationVariation.node];
    const rootVariation = buildNode(start, moveC, { comment: 'Root variation' });
    expect(moveB).toBeDefined();

    const chapter: StudyPgnChapter = {
      title: 'Main chapter',
      source: 'init',
      position: getInitialStudyPosition().position,
      counting: null,
      orientation: 'white',
      tags: { Annotator: 'Tester', Custom: 'Value' },
      tree: [main.node, rootVariation.node],
    };

    const parsed = chapterRoundTrip(chapter);
    expect(parsed.title).toBe('Main chapter');
    expect(parsed.position).toBe(chapter.position);
    expect(parsed.orientation).toBe('white');
    expect(parsed.tags).toMatchObject({ Annotator: 'Tester', Custom: 'Value' });
    expect(stripIds(parsed.tree)).toEqual(stripIds(chapter.tree));
  });

  it('round-trips a custom starting position and counting state', () => {
    const start = createInitialGameState(0, 0);
    const position = `${serializeBoardPosition(start.board)} b`;
    const counting = JSON.stringify({
      active: true,
      type: 'board_honor',
      countingColor: 'white',
      strongerColor: 'black',
      currentCount: 3,
      limit: 65,
      finalAttackPending: false,
    });
    const chapter: StudyPgnChapter = {
      title: 'Custom chapter',
      source: 'fen',
      position,
      counting,
      orientation: 'black',
      tags: { Event: 'Custom event', Result: '1-0' },
      tree: [],
    };

    const pgn = serializeStudyPgn({ id: 'study-1', name: 'Test Study' }, [chapter]);
    expect(pgn).toContain('[SetUp "1"]');
    expect(pgn).toContain(`[FEN "${position}"]`);
    expect(pgn).toContain('[MakrukCounting "');

    const parsed = chapterRoundTrip(chapter);
    expect(parsed.position).toBe(position);
    expect(parsed.counting).toBe(counting);
    expect(parsed.orientation).toBe('black');
    expect(parsed.source).toBe('fen');
    expect(parsed.tags.Result).toBe('1-0');
  });

  it('round-trips multiple chapters as separate games', () => {
    const pgn = serializeStudyPgn({ id: 'study-1', name: 'Test Study' }, [
      {
        title: 'One',
        source: 'init',
        position: getInitialStudyPosition().position,
        counting: null,
        orientation: 'white',
        tags: {},
        tree: [],
      },
      {
        title: 'Two',
        source: 'init',
        position: getInitialStudyPosition().position,
        counting: null,
        orientation: 'black',
        tags: {},
        tree: [],
      },
    ]);
    const parsed = parseStudyPgn(pgn);
    expect(parsed.errors).toEqual([]);
    expect(parsed.chapters.map((chapter) => chapter.title)).toEqual(['One', 'Two']);
  });
});

describe('study PGN parsing errors', () => {
  it('rejects illegal moves with structured errors', () => {
    const pgn = `[Variant "Makruk"]\n[ChapterTitle "Broken"]\n[SetUp "1"]\n[FEN "${getInitialStudyPosition().position}"]\n\n1. a1a8 *`;
    const parsed = parseStudyPgn(pgn);
    expect(parsed.chapters).toEqual([]);
    expect(parsed.errors.length).toBeGreaterThan(0);
    expect(parsed.errors[0].chapterIndex).toBe(0);
    expect(parsed.errors[0].moveIndex).toBe(1);
    expect(parsed.errors[0].message).toMatch(/Illegal/i);
  });

  it('rejects standard chess FEN castling fields clearly', () => {
    const pgn = `[SetUp "1"]\n[FEN "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"]\n\n*`;
    const parsed = parseStudyPgn(pgn);
    expect(parsed.chapters).toEqual([]);
    expect(parsed.errors[0].message).toMatch(/castling/i);
  });
});
