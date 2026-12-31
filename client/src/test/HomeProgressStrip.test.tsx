import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { HomeProgressStrip } from '../components/HomeProgressStrip';
import { I18nProvider } from '../lib/i18n';
import { preloadDetectedTranslations } from '../lib/i18nRuntime';
import { LessonProgressProvider } from '../lib/lessonProgress';
import { MAKRUK_LESSONS } from '../lib/lessons';
import { lessonRoute } from '../lib/routes';

describe('HomeProgressStrip', () => {
  beforeEach(async () => {
    localStorage.clear();
    localStorage.setItem('thaichess-lang', 'en');
    await preloadDetectedTranslations();
  });

  it('shows a compact start-lesson row for a guest with no progress', () => {
    const navigate = vi.fn();
    render(
      <I18nProvider>
        <LessonProgressProvider>
          <HomeProgressStrip navigate={navigate} dailyPuzzleDone={false} streak={null} />
        </LessonProgressProvider>
      </I18nProvider>,
    );

    expect(screen.getByTestId('home-progress-strip')).toBeInTheDocument();
    expect(screen.getByTestId('home-progress-lesson')).toHaveTextContent('Start your first lesson');
    expect(screen.queryByTestId('home-progress-streak')).not.toBeInTheDocument();
    expect(screen.queryByTestId('home-progress-daily')).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId('home-progress-lesson'));
    expect(navigate).toHaveBeenCalledWith(lessonRoute(MAKRUK_LESSONS[0]!.id));
  });

  it('shows continue lesson and streak once the guest has progress', () => {
    render(
      <I18nProvider>
        <LessonProgressProvider>
          <HomeProgressStrip
            navigate={vi.fn()}
            dailyPuzzleDone={false}
            streak={{ currentStreak: 3, longestStreak: 3, qualifiedToday: true, lastDay: null, hidden: false, state: 'active', nextMilestone: null }}
          />
        </LessonProgressProvider>
      </I18nProvider>,
    );

    expect(screen.getByTestId('home-progress-lesson')).toHaveTextContent('Start your first lesson');
    expect(screen.getByTestId('home-progress-streak')).toHaveTextContent('3-day streak');
    expect(screen.queryByTestId('home-progress-daily')).not.toBeInTheDocument();
  });

  it('keeps the completed daily state out of the strip since the hero owns that action', () => {
    render(
      <I18nProvider>
        <LessonProgressProvider>
          <HomeProgressStrip navigate={vi.fn()} dailyPuzzleDone streak={null} />
        </LessonProgressProvider>
      </I18nProvider>,
    );

    expect(screen.getByTestId('home-progress-strip')).toBeInTheDocument();
    expect(screen.queryByTestId('home-progress-daily')).not.toBeInTheDocument();
    expect(screen.getByTestId('home-progress-streak')).toHaveTextContent('No streak yet');
  });
});
