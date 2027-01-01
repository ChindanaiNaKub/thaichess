import { useMemo } from 'react';
import type { NavigateFunction } from 'react-router-dom';
import type { DailyStreakSummary } from '@shared/dailyStreak';
import { useTranslation } from '../lib/i18n';
import { getLocalizedLessonTitle } from '../lib/lessonCopy';
import { MAKRUK_LESSONS } from '../lib/lessons';
import { useLessonProgress, useLessonProgressSummary } from '../lib/lessonProgress';
import { lessonRoute } from '../lib/routes';

type HomeProgressStripProps = {
  navigate: NavigateFunction;
  dailyPuzzleDone: boolean;
  streak: DailyStreakSummary | null;
};

export function HomeProgressStrip({ navigate, dailyPuzzleDone, streak }: HomeProgressStripProps) {
  const { t, lang } = useTranslation();
  const { records } = useLessonProgress();
  const summary = useLessonProgressSummary();

  const continueLesson = useMemo(() => {
    const inProgress = records
      .filter((record) => record.completedAt === null)
      .sort((left, right) => right.lastVisitedAt - left.lastVisitedAt)[0];
    if (inProgress) {
      return MAKRUK_LESSONS.find((lesson) => lesson.id === inProgress.lessonId) ?? null;
    }
    return summary.nextLesson;
  }, [records, summary.nextLesson]);

  const streakCount = streak?.currentStreak ?? 0;
  const totalLessons = MAKRUK_LESSONS.length;
  const continueLessonId = continueLesson?.id ?? MAKRUK_LESSONS[0]?.id ?? '';
  const hasStartedLessons = records.length > 0;
  const lessonTitle = continueLesson
    ? getLocalizedLessonTitle(continueLesson, lang)
    : '';
  const lessonMeta = continueLesson
    ? `${lessonTitle} · ${t('home.progress_lesson_label', {
      order: continueLesson.order,
      total: totalLessons,
    })}`
    : t('home.progress_lesson_label', { order: 1, total: totalLessons });
  const hasProgress = hasStartedLessons || dailyPuzzleDone || streakCount > 0;
  const lessonAction = hasStartedLessons && continueLesson
    ? t('home.progress_continue_lesson')
    : t('home.progress_start_lesson');
  const streakLine = streakCount > 0
    ? t('home.progress_streak', { count: streakCount })
    : t('home.progress_streak_none');
  const streakMeta = streakCount > 0
    ? (streak?.qualifiedToday
      ? t('home.daily_streak_kept', { count: streakCount })
      : t('home.daily_streak_waiting', { count: streakCount }))
    : t('home.progress_daily_cta');

  return (
    <section
      data-testid="home-progress-strip"
      aria-label={t('home.progress_title')}
      className="ui-card p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 className="ui-eyebrow text-text-dim">{t('home.progress_title')}</h2>
        <p className="text-xs text-text-dim">{t('home.progress_local_note')}</p>
      </div>

      {hasProgress ? (
        <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            data-testid="home-progress-lesson"
            onClick={() => navigate(lessonRoute(continueLessonId))}
            className="ui-tile group flex h-full min-w-0 items-center justify-between gap-3 px-4 py-3.5 text-left"
          >
            <span className="min-w-0">
              <span className="block text-sm font-semibold leading-5 text-text-bright">
                {lessonAction}
              </span>
              <span className="mt-0.5 block text-xs leading-5 text-text-dim">{lessonMeta}</span>
            </span>
            <span
              className="shrink-0 text-text-dim transition-colors group-hover:text-accent"
              aria-hidden="true"
            >
              →
            </span>
          </button>

          <div
            data-testid="home-progress-streak"
            className="ui-tile flex h-full min-w-0 items-center gap-3 px-4 py-3.5"
          >
            <span className="min-w-0">
              <span className="block text-sm font-semibold leading-5 text-text-bright">
                {streakLine}
              </span>
              <span className="mt-0.5 block text-xs leading-5 text-text-dim">{streakMeta}</span>
            </span>
          </div>
        </div>
      ) : (
        <button
          type="button"
          data-testid="home-progress-lesson"
          onClick={() => navigate(lessonRoute(continueLessonId))}
          className="ui-tile group mt-3 flex w-full min-w-0 items-center justify-between gap-3 px-4 py-3.5 text-left"
        >
          <span className="min-w-0">
            <span className="block text-sm font-semibold leading-5 text-text-bright">
              {t('home.progress_start_lesson')}
            </span>
            <span className="mt-0.5 block text-xs leading-5 text-text-dim">{lessonMeta}</span>
          </span>
          <span
            className="shrink-0 text-text-dim transition-colors group-hover:text-accent"
            aria-hidden="true"
          >
            →
          </span>
        </button>
      )}
    </section>
  );
}
