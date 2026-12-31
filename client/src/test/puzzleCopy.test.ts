import { describe, expect, it } from 'vitest';
import { PUZZLES } from '@shared/puzzlesRuntime';
import { getLocalizedPuzzleCopy, getLocalizedPuzzleDescription, getLocalizedPuzzleTitle } from '../lib/puzzleCopy';

const THAI_PATTERN = /[\u0E00-\u0E7F]/;
const COPY_FIELDS = [
  'title',
  'motif',
  'description',
  'hint1',
  'hint2',
  'keyIdea',
  'takeaway',
  'whyPositionMatters',
  'objective',
  'wrongMoveExplanation',
  'ruleImpact',
  'explanation',
] as const;

function expectsThai(value: string, label: string) {
  expect(value.trim().length, `${label} is empty`).toBeGreaterThan(0);
  expect(THAI_PATTERN.test(value), `${label} is not Thai: ${value}`).toBe(true);
}

describe('Thai puzzle content', () => {
  it('localizes every shipped puzzle in Thai', () => {
    for (const puzzle of PUZZLES) {
      const copy = getLocalizedPuzzleCopy(puzzle, 'th');
      for (const field of COPY_FIELDS) {
        expectsThai(copy[field], `puzzle #${puzzle.id} ${field}`);
      }
      expectsThai(getLocalizedPuzzleTitle(puzzle, 'th'), `puzzle #${puzzle.id} title helper`);
      expectsThai(getLocalizedPuzzleDescription(puzzle, 'th'), `puzzle #${puzzle.id} description helper`);
    }
  });

  it('keeps English puzzle content untouched', () => {
    for (const puzzle of PUZZLES) {
      const copy = getLocalizedPuzzleCopy(puzzle, 'en');
      expect(copy.title).toBe(puzzle.title);
      expect(copy.description).toBe(puzzle.description);
      expect(copy.whyPositionMatters).toBe(puzzle.whyPositionMatters);
      expect(getLocalizedPuzzleTitle(puzzle, 'en')).toBe(puzzle.title);
      expect(getLocalizedPuzzleDescription(puzzle, 'en')).toBe(puzzle.description);
    }
  });
});
