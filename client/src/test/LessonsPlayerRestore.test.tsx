import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { LessonPlayerPage } from '../components/LessonsPage';
import { I18nProvider } from '../lib/i18n';
import { preloadDetectedTranslations } from '../lib/i18nRuntime';
import { LessonProgressProvider } from '../lib/lessonProgress';
import { MAKRUK_LESSONS } from '../lib/lessons';

vi.mock('../components/Header', () => ({
  default: () => <div data-testid="header" />,
}));

vi.mock('../components/Board', () => ({
  default: () => <div data-testid="board" />,
}));

vi.mock('../lib/lessonPuzzles', () => ({
  getRelatedPuzzlesForLesson: () => [],
}));

function wrapper({ children }: { children: ReactNode }) {
  return (
    <LessonProgressProvider>
      <MemoryRouter initialEntries={[`/lessons/${MAKRUK_LESSONS[0]!.id}`]}>
        <I18nProvider>
          <Routes>
            <Route path="/lessons/:id" element={children} />
          </Routes>
        </I18nProvider>
      </MemoryRouter>
    </LessonProgressProvider>
  );
}

describe('LessonPlayerPage step restore', () => {
  beforeEach(async () => {
    localStorage.clear();
    localStorage.setItem('thaichess-lang', 'en');
    await preloadDetectedTranslations();
    class ResizeObserverMock {
      observe() {}
      disconnect() {}
      unobserve() {}
    }
    vi.stubGlobal('ResizeObserver', ResizeObserverMock);
    vi.spyOn(console, 'info').mockImplementation(() => {});
  });

  it('restores the saved step after a refresh', () => {
    const lesson = MAKRUK_LESSONS[0]!;
    const targetPracticeIndex = Math.min(1, Math.max(0, lesson.practiceTasks.length - 1));
    localStorage.setItem('makrukLessonProgressGuest', JSON.stringify([{
      lessonId: lesson.id,
      startedAt: 10,
      completedAt: null,
      lastVisitedAt: 20,
      step: { phase: 'practice', guidedIndex: 0, practiceIndex: targetPracticeIndex },
    }]));

    render(<LessonPlayerPage />, { wrapper });

    expect(screen.getByText(`Task ${targetPracticeIndex + 1} of ${lesson.practiceTasks.length}`)).toBeInTheDocument();
  });
});
