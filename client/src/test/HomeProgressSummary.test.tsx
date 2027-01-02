import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { HomeProgressSummary } from '../components/HomeProgressSummary';
import { I18nProvider } from '../lib/i18n';
import { preloadDetectedTranslations } from '../lib/i18nRuntime';
import { LESSON_HOME_SUMMARY } from '../lib/lessonHomeSummary';
import { lessonRoute } from '../lib/routes';

describe('HomeProgressSummary', () => {
  beforeEach(async () => {
    localStorage.clear();
    localStorage.setItem('thaichess-lang', 'en');
    await preloadDetectedTranslations();
  });

  it('renders the start-lesson row for a guest without stored progress', () => {
    const navigate = vi.fn();
    render(
      <I18nProvider>
        <HomeProgressSummary navigate={navigate} dailyPuzzleDone={false} streak={null} />
      </I18nProvider>,
    );

    expect(screen.getByTestId('home-progress-strip')).toBeInTheDocument();
    expect(screen.getByTestId('home-progress-lesson')).toHaveTextContent('Start your first lesson');
    expect(screen.getByTestId('home-progress-lesson')).toHaveTextContent(LESSON_HOME_SUMMARY.firstLessonTitle.en);
    expect(screen.queryByTestId('home-progress-streak')).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId('home-progress-lesson'));
    expect(navigate).toHaveBeenCalledWith(lessonRoute(LESSON_HOME_SUMMARY.firstLessonId));
  });

  it('shows the streak row when only daily progress exists', () => {
    render(
      <I18nProvider>
        <HomeProgressSummary navigate={vi.fn()} dailyPuzzleDone streak={null} />
      </I18nProvider>,
    );

    expect(screen.getByTestId('home-progress-streak')).toHaveTextContent('No streak yet');
  });
});
