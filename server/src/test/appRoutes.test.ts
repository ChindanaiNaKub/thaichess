import { describe, expect, it } from 'vitest';
import { isKnownAppPath } from '../appRoutes';

describe('isKnownAppPath', () => {
  it('matches static application routes', () => {
    expect(isKnownAppPath('/')).toBe(true);
    expect(isKnownAppPath('/puzzles')).toBe(true);
    expect(isKnownAppPath('/settings/board-pieces')).toBe(true);
  });

  it('matches dynamic application routes', () => {
    expect(isKnownAppPath('/game/abc123')).toBe(true);
    expect(isKnownAppPath('/game/abc-123')).toBe(true);
    expect(isKnownAppPath('/lessons/rook-activity')).toBe(true);
    expect(isKnownAppPath('/puzzle/1')).toBe(true);
    expect(isKnownAppPath('/puzzles/unknown')).toBe(true);
    expect(isKnownAppPath('/study/a/edit/b')).toBe(true);
  });

  it('rejects unknown paths and nested dynamic paths', () => {
    expect(isKnownAppPath('/garbage')).toBe(false);
    expect(isKnownAppPath('/game/abc/extra')).toBe(false);
    expect(isKnownAppPath('/puzzles/unknown/extra')).toBe(false);
    expect(isKnownAppPath('/analysis/')).toBe(false);
  });
});
