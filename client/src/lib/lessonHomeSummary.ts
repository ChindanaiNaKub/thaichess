// Lightweight home summary for the empty-progress state so the home entry does
// not load the full lesson catalog (scenes, engine, Thai lesson copy).
export const LESSON_HOME_SUMMARY = {
  totalLessons: 20,
  firstLessonId: 'board-and-battlefield',
  firstLessonOrder: 1,
  firstLessonTitle: {
    en: 'Board and Battlefield',
    th: 'กระดานและสนามรบ',
  },
} as const;
