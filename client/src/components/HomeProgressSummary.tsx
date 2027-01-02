import { lazy, Suspense, useState } from 'react';
import type { NavigateFunction } from 'react-router-dom';
import type { DailyStreakSummary } from '@shared/dailyStreak';
import { useTranslation } from '../lib/i18n';
import { LESSON_HOME_SUMMARY } from '../lib/lessonHomeSummary';
import { hasStoredLessonRecords } from '../lib/lessonProgressStorage';
import { lessonRoute } from '../lib/routes';

const DeferredHomeProgressSection = lazy(() => import('./HomeProgressSection'));

interface HomeProgressSummaryProps {
  navigate: NavigateFunction;
  dailyPuzzleDone: boolean;
  streak: DailyStreakSummary | null;
}

function ProgressPlaceholder() {
  return <section aria-hidden="true" className="ui-card min-h-[7rem]" />;
}

export function HomeProgressSummary({ navigate, dailyPuzzleDone, streak }: HomeProgressSummaryProps) {
  const { t, lang } = useTranslation();
  const [hasRecords] = useState(() => hasStoredLessonRecords());

  if (hasRecords) {
    return (
      <Suspense fallback={<ProgressPlaceholder />}>
        <DeferredHomeProgressSection navigate={navigate} dailyPuzzleDone={dailyPuzzleDone} streak={streak} />
      </Suspense>
    );
  }

  const { totalLessons, firstLessonId, firstLessonOrder, firstLessonTitle } = LESSON_HOME_SUMMARY;
  const lessonTitle = lang === 'th' ? firstLessonTitle.th : firstLessonTitle.en;
  const lessonMeta = `${lessonTitle} · ${t('home.progress_lesson_label', {
    order: firstLessonOrder,
    total: totalLessons,
  })}`;
  const streakCount = streak?.currentStreak ?? 0;
  const hasProgress = dailyPuzzleDone || streakCount > 0;
  const streakLine = streakCount > 0
    ? t('home.progress_streak', { count: streakCount })
    : t('home.progress_streak_none');
  const streakMeta = streakCount > 0
    ? (streak?.qualifiedToday
      ? t('home.daily_streak_kept', { count: streakCount })
      : t('home.daily_streak_waiting', { count: streakCount }))
    : t('home.progress_daily_cta');

  const lessonButton = (
    <button
      type="button"
      data-testid="home-progress-lesson"
      onClick={() => navigate(lessonRoute(firstLessonId))}
      className={`ui-tile group flex h-full min-w-0 items-center justify-between gap-3 px-4 py-3.5 text-left ${hasProgress ? '' : 'mt-3 w-full'}`}
    >
      <span className="min-w-0">
        <span className="block text-sm font-semibold leading-5 text-text-bright">
          {t('home.progress_start_lesson')}
        </span>
        <span className="mt-0.5 block text-xs leading-5 text-text-dim">{lessonMeta}</span>
      </span>
      <span className="shrink-0 text-text-dim transition-colors group-hover:text-accent" aria-hidden="true">
        →
      </span>
    </button>
  );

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
          {lessonButton}
          <div
            data-testid="home-progress-streak"
            className="ui-tile flex h-full min-w-0 items-center gap-3 px-4 py-3.5"
          >
            <span className="min-w-0">
              <span className="block text-sm font-semibold leading-5 text-text-bright">{streakLine}</span>
              <span className="mt-0.5 block text-xs leading-5 text-text-dim">{streakMeta}</span>
            </span>
          </div>
        </div>
      ) : (
        lessonButton
      )}
    </section>
  );
}
