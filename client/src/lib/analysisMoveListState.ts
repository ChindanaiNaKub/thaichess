type ReviewMode = 'mainLine' | 'analysis';

interface AnalysisMoveListStateInput {
  mode: ReviewMode;
  selectedMainLineMoveIndex: number;
  analysisRootMoveIndex: number | null;
  selectedAnalysisMoveIndex: number;
}

interface AnalysisMoveListState {
  activeMainLineMoveIndex: number | null;
  branchAnchorMoveIndex: number | null;
  visiblePlyIndex: number;
  officialPlyIndex: number;
  activeMoveScrollKey: string;
}

export function getAnalysisMoveListState({
  mode,
  selectedMainLineMoveIndex,
  analysisRootMoveIndex,
  selectedAnalysisMoveIndex,
}: AnalysisMoveListStateInput): AnalysisMoveListState {
  if (mode !== 'analysis') {
    return {
      activeMainLineMoveIndex: selectedMainLineMoveIndex,
      branchAnchorMoveIndex: null,
      visiblePlyIndex: selectedMainLineMoveIndex,
      officialPlyIndex: selectedMainLineMoveIndex,
      activeMoveScrollKey: `mainLine:${selectedMainLineMoveIndex}`,
    };
  }

  const rootMoveIndex = analysisRootMoveIndex ?? selectedMainLineMoveIndex;

  if (selectedAnalysisMoveIndex < 0) {
    return {
      activeMainLineMoveIndex: rootMoveIndex,
      branchAnchorMoveIndex: null,
      visiblePlyIndex: rootMoveIndex,
      officialPlyIndex: rootMoveIndex,
      activeMoveScrollKey: `analysis:${rootMoveIndex}:root`,
    };
  }

  return {
    activeMainLineMoveIndex: null,
    branchAnchorMoveIndex: rootMoveIndex,
    visiblePlyIndex: rootMoveIndex + selectedAnalysisMoveIndex + 1,
    officialPlyIndex: rootMoveIndex,
    activeMoveScrollKey: `analysis:${rootMoveIndex}:${selectedAnalysisMoveIndex}`,
  };
}
