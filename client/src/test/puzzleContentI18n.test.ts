import { describe, expect, it } from 'vitest';
import { ALL_PUZZLES, PUZZLES } from '@shared/puzzlesRuntime';
import { getPublicPuzzleTitle, translatePuzzleContent } from '../components/PuzzleShared';
import { TH_TRANSLATIONS } from '../lib/i18n.th';

const PUZZLE_CONTENT_FIELDS = [
  'title',
  'description',
  'explanation',
  'objective',
  'whyPositionMatters',
  'keyIdea',
  'hint1',
  'hint2',
  'takeaway',
  'wrongMoveExplanation',
  'ruleImpact',
  'motif',
] as const;

function thaiTranslate(key: string): string {
  return TH_TRANSLATIONS[key] ?? key;
}

describe('puzzle content localization', () => {
  it('has Thai copy for every puzzle text the puzzle UI can render', () => {
    const missing = new Set<string>();

    for (const puzzle of ALL_PUZZLES) {
      for (const field of PUZZLE_CONTENT_FIELDS) {
        const raw = puzzle[field];
        if (typeof raw !== 'string' || raw.trim().length === 0) continue;
        const text = field === 'title' ? getPublicPuzzleTitle(raw) : raw;
        if (!(`puzzleContent.${text}` in TH_TRANSLATIONS)) {
          missing.add(`${field}: ${text}`);
        }
      }
    }

    expect([...missing], 'Add Thai entries under puzzleContent.* in client/src/lib/i18n.th.ts (and i18n.en.ts).').toEqual([]);
  });

  it('translates every visible puzzle field when Thai is selected', () => {
    const untranslated: string[] = [];

    for (const puzzle of PUZZLES) {
      for (const field of PUZZLE_CONTENT_FIELDS) {
        const raw = puzzle[field];
        if (typeof raw !== 'string' || raw.trim().length === 0) continue;
        const text = field === 'title' ? getPublicPuzzleTitle(raw) : raw;
        if (translatePuzzleContent(text, thaiTranslate) === text) {
          untranslated.push(`${puzzle.id}/${field}: ${text}`);
        }
      }
    }

    expect(untranslated).toEqual([]);
  });
});
