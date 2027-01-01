import { describe, expect, it } from 'vitest';
import { getAnalysisMoveListState } from '../lib/analysisMoveListState';

describe('getAnalysisMoveListState', () => {
  it('keeps the main-line move active during normal review navigation', () => {
    expect(getAnalysisMoveListState({
      mode: 'mainLine',
      selectedMainLineMoveIndex: 7,
      analysisRootMoveIndex: null,
      selectedAnalysisMoveIndex: -1,
    })).toEqual({
      activeMainLineMoveIndex: 7,
      branchAnchorMoveIndex: null,
      visiblePlyIndex: 7,
      officialPlyIndex: 7,
      activeMoveScrollKey: 'mainLine:7',
    });
  });

  it('keeps the branch root active before a variation move is selected', () => {
    expect(getAnalysisMoveListState({
      mode: 'analysis',
      selectedMainLineMoveIndex: 7,
      analysisRootMoveIndex: 7,
      selectedAnalysisMoveIndex: -1,
    })).toEqual({
      activeMainLineMoveIndex: 7,
      branchAnchorMoveIndex: null,
      visiblePlyIndex: 7,
      officialPlyIndex: 7,
      activeMoveScrollKey: 'analysis:7:root',
    });
  });

  it('moves the active highlight from the root to the first branch move', () => {
    expect(getAnalysisMoveListState({
      mode: 'analysis',
      selectedMainLineMoveIndex: 7,
      analysisRootMoveIndex: 7,
      selectedAnalysisMoveIndex: 0,
    })).toEqual({
      activeMainLineMoveIndex: null,
      branchAnchorMoveIndex: 7,
      visiblePlyIndex: 8,
      officialPlyIndex: 7,
      activeMoveScrollKey: 'analysis:7:0',
    });
  });

  it('advances the visible ply and scroll key for deeper branch moves', () => {
    expect(getAnalysisMoveListState({
      mode: 'analysis',
      selectedMainLineMoveIndex: 7,
      analysisRootMoveIndex: 7,
      selectedAnalysisMoveIndex: 1,
    })).toEqual({
      activeMainLineMoveIndex: null,
      branchAnchorMoveIndex: 7,
      visiblePlyIndex: 9,
      officialPlyIndex: 7,
      activeMoveScrollKey: 'analysis:7:1',
    });
  });
});
