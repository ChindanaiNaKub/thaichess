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

  if (!hasProgress) {
    return (
      <section
        data-testid="home-progress-strip"
        aria-label={t('home.progress_title')}
        className="rounded-card border border-border bg-surface-alt/70 p-3 shadow-raised"
      >
        <button
          type="button"
          data-testid="home-progress-lesson"
          onClick={() => navigate(lessonRoute(continueLessonId))}
          className="flex w-full min-w-0 items-center justify-between gap-3 rounded-xl border border-border bg-surface px-3 py-2.5 text-left transition-colors hover:border-accent/40 hover:bg-surface-hover/40"
        >
          <span className="min-w-0">
            <span className="block text-sm font-semibold text-text-bright">
              {t('home.progress_start_lesson')}
            </span>
            <span className="block text-xs leading-5 text-text-dim">{lessonMeta}</span>
          </span>
          <span className="shrink-0 text-text" aria-hidden="true">→</span>
        </button>
        <p className="mt-1 text-xs text-text-dim">{t('home.progress_local_note')}</p>
      </section>
    );
  }

  return (
    <section
      data-testid="home-progress-strip"
      aria-label={t('home.progress_title')}
      className="rounded-card border border-border bg-surface-alt/70 p-3 shadow-raised"
    >
      <h2 className="text-xs font-semibold uppercase tracking-eyebrow text-text-dim">
        {t('home.progress_title')}
      </h2>
      <p className="mt-1 text-xs text-text-dim">{t('home.progress_local_note')}</p>
      <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
        <button
          type="button"
          data-testid="home-progress-lesson"
          onClick={() => navigate(lessonRoute(continueLessonId))}
          className="flex min-w-0 flex-col gap-0.5 rounded-xl border border-border bg-surface px-3 py-2.5 text-left transition-colors hover:border-accent/40 hover:bg-surface-hover/40"
        >
          <span className="text-sm font-semibold text-text-bright">
            {hasStartedLessons && continueLesson
              ? t('home.progress_continue_lesson')
              : t('home.progress_start_lesson')}
          </span>
          <span className="block text-xs leading-5 text-text-dim">{lessonMeta}</span>
        </button>

        <div
          data-testid="home-progress-streak"
          className="flex min-w-0 flex-col gap-0.5 rounded-xl border border-border bg-surface px-3 py-2.5"
        >
          <span className="text-sm font-semibold text-text-bright">
            {streakCount > 0 ? t('home.progress_streak', { count: streakCount }) : t('home.progress_streak_none')}
          </span>
          <span className="block text-xs leading-5 text-text-dim">
            {streakCount > 0
              ? (streak?.qualifiedToday
                ? t('home.daily_streak_kept', { count: streakCount })
                : t('home.daily_streak_waiting', { count: streakCount }))
              : t('home.progress_daily_cta')}
          </span>
        </div>
      </div>
    </section>
  );
}
