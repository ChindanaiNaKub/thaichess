import { createInitialGameState } from '@shared/engine';
import { serializeAnalysisPosition, type AnalysisPositionSnapshot } from '@shared/engineAdapter';
import { getInitialStudyPosition } from '@shared/study';
import type { Move } from '@shared/types';
import type { SaveToStudyDraft } from '../components/SaveToStudyDialog';
import { buildStudyTreeFromMoves } from './studyTree';

function todayLabel(): string {
  return new Date().toISOString().slice(0, 10);
}

export function buildStudyDraftFromPosition(
  snapshot: AnalysisPositionSnapshot,
  title?: string,
): SaveToStudyDraft {
  const serialized = serializeAnalysisPosition(snapshot);
  return {
    source: 'edit',
    title: title ?? `Position ${todayLabel()}`,
    position: serialized.position,
    counting: serialized.counting,
    tree: [],
  };
}

export function buildStudyDraftFromGame(input: {
  moves: Move[];
  result?: string;
  title?: string;
}): SaveToStudyDraft {
  const defaults = getInitialStudyPosition();
  return {
    source: 'game',
    title: input.title ?? `Game ${todayLabel()}`,
    position: defaults.position,
    counting: defaults.counting,
    tags: input.result ? { Result: input.result } : {},
    tree: buildStudyTreeFromMoves(input.moves, createInitialGameState(0, 0)),
  };
}
