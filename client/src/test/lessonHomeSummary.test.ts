import { beforeEach, describe, expect, it } from 'vitest';
import { LESSON_CONTENT_TH } from '../lib/lessonContent.th';
import { LESSON_HOME_SUMMARY } from '../lib/lessonHomeSummary';
import { hasStoredLessonRecords, LESSON_PROGRESS_STORAGE_KEY } from '../lib/lessonProgressStorage';
import { MAKRUK_LESSONS } from '../lib/lessons';

describe('lesson home summary', () => {
  it('matches the full lesson catalog so the lightweight home path cannot drift', () => {
    const firstLesson = MAKRUK_LESSONS[0]!;
    expect(LESSON_HOME_SUMMARY.totalLessons).toBe(MAKRUK_LESSONS.length);
    expect(LESSON_HOME_SUMMARY.firstLessonId).toBe(firstLesson.id);
    expect(LESSON_HOME_SUMMARY.firstLessonOrder).toBe(firstLesson.order);
    expect(LESSON_HOME_SUMMARY.firstLessonTitle.en).toBe(firstLesson.title);
    expect(LESSON_HOME_SUMMARY.firstLessonTitle.th).toBe(LESSON_CONTENT_TH[firstLesson.id]?.title);
  });
});

describe('hasStoredLessonRecords', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('is false for missing or empty progress storage', () => {
    expect(hasStoredLessonRecords()).toBe(false);
    localStorage.setItem(LESSON_PROGRESS_STORAGE_KEY, '[]');
    expect(hasStoredLessonRecords()).toBe(false);
  });

  it('is false for malformed or non-array stored values', () => {
    for (const value of ['null', '{}', 'not-json', '"text"', '[broken']) {
      localStorage.setItem(LESSON_PROGRESS_STORAGE_KEY, value);
      expect(hasStoredLessonRecords()).toBe(false);
    }
  });

  it('is true when progress records exist', () => {
    localStorage.setItem(LESSON_PROGRESS_STORAGE_KEY, JSON.stringify([{ lessonId: 'board-and-battlefield' }]));
    expect(hasStoredLessonRecords()).toBe(true);
  });
});
