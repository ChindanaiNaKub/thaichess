import { describe, expect, it } from 'vitest';
import { isLessonUnlocked } from '../lib/lessonUnlock';
import { MAKRUK_LESSONS } from '../lib/lessons';

describe('isLessonUnlocked', () => {
  it('unlocks the first lesson and rejects unknown ids', () => {
    expect(isLessonUnlocked(MAKRUK_LESSONS[0]!.id, new Set())).toBe(true);
    expect(isLessonUnlocked('missing-lesson', new Set())).toBe(false);
  });

  it('unlocks the next lesson only after the previous is complete', () => {
    const first = MAKRUK_LESSONS[0]!.id;
    const second = MAKRUK_LESSONS[1]!.id;
    expect(isLessonUnlocked(second, new Set())).toBe(false);
    expect(isLessonUnlocked(second, new Set([first]))).toBe(true);
  });
});
