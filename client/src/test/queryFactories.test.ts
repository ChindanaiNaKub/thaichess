import { describe, expect, it } from 'vitest';
import { editableStudiesQueryOptions, studyAuthorGamesQueryOptions } from '../queries/studies';
import { puzzleProgressQueryOptions } from '../queries/puzzleProgress';

describe('query option factories', () => {
  it('construct deterministic keys that vary with their parameters', () => {
    expect(editableStudiesQueryOptions().queryKey).toEqual(['studies', 'mine', 'editable']);

    expect(studyAuthorGamesQueryOptions({ userId: 'u1', query: 'player', enabled: true, errorMessage: 'error' }).queryKey)
      .toEqual(studyAuthorGamesQueryOptions({ userId: 'u1', query: 'other', enabled: false, errorMessage: 'other' }).queryKey);
    expect(studyAuthorGamesQueryOptions({ userId: 'u1', query: 'player', enabled: true, errorMessage: 'error' }).queryKey)
      .not.toEqual(studyAuthorGamesQueryOptions({ userId: 'u2', query: 'player', enabled: true, errorMessage: 'err' }).queryKey);

    expect(puzzleProgressQueryOptions('u1', true).queryKey).toEqual(['puzzleProgress', 'u1']);
    expect(puzzleProgressQueryOptions('u1', false).enabled).toBe(false);
    expect(puzzleProgressQueryOptions('u2', true).enabled).toBe(true);
    expect(puzzleProgressQueryOptions('u1', true).staleTime).toBe(30_000);
    expect(puzzleProgressQueryOptions('u1', true).queryKey).not.toEqual(puzzleProgressQueryOptions('u2', true).queryKey);
  });
});
