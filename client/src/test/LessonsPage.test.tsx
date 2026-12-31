import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom';
import { LessonPlayerPage } from '../components/LessonsPage';
import { MAKRUK_LESSONS } from '../lib/lessons';

vi.mock('../components/Header', () => ({
  default: ({ right }: { right?: ReactNode }) => <div data-testid="header">{right}</div>,
}));

vi.mock('../components/Board', () => ({
  default: ({ className }: { className?: string }) => <div data-testid="board" className={className}>Board</div>,
}));

vi.mock('../lib/lessonPuzzles', () => ({
  getRelatedPuzzlesForLesson: () => [],
}));

const lessonProgressState = vi.hoisted(() => ({
  completedLessonSet: new Set<string>(),
}));

vi.mock('../lib/lessonProgress', () => ({
  useLessonProgress: () => ({
    completedLessonSet: lessonProgressState.completedLessonSet,
    startedLessonSet: new Set<string>(),
    visitLesson: vi.fn(),
    completeLesson: vi.fn(),
    saveLessonStep: vi.fn(),
    getLessonStep: () => null,
  }),
  useLessonProgressSummary: () => ({
    completedCount: 0,
    totalCount: 20,
    percentComplete: 0,
    nextLesson: null,
  }),
  isLessonUnlocked: () => true,
}));

vi.mock('../lib/i18n', () => ({
  useTranslation: () => ({
    t: (key: string, params?: Record<string, string | number>) => {
      switch (key) {
        case 'lessons.player.no_counting_dependency':
          return 'No counting dependency';
        case 'lessons.player.counting_aware':
          return 'Counting-aware lesson';
        case 'lessons.player.practice_task':
          return 'Practice task';
        case 'lessons.player.guided_step':
          return 'Guided step';
        case 'lessons.player.mini_practice':
          return 'Mini practice';
        case 'lessons.player.next_step':
          return 'Next step';
        case 'lessons.player.start_mini_practice':
          return 'Start mini practice';
        case 'lessons.player.review_summary':
          return 'Review summary';
        case 'lessons.player.next_task':
          return 'Next task';
        case 'lessons.player.next_lesson':
          return 'Next lesson';
        case 'lessons.player.back_to_course':
          return 'Back to course';
        case 'lessons.player.previous_lesson':
          return 'Previous lesson';
        case 'lessons.player.course_path':
          return 'Course path';
        case 'nav.puzzles':
          return 'Puzzles';
        case 'lessons.player.level_and_order':
          return `${params?.level ?? 'beginner'} · Lesson ${params?.order ?? ''}`;
        case 'lessons.player.step_of':
          return `Step ${params?.current} of ${params?.total}`;
        case 'lessons.player.task_of':
          return `Task ${params?.current} of ${params?.total}`;
        case 'lessons.player.step_badge':
          return `Step ${params?.number}`;
        case 'lessons.player.task_badge':
          return `Task ${params?.number}`;
        default:
          return key;
      }
    },
  }),
}));

function TestNavigator() {
  const navigate = useNavigate();

  return (
    <button onClick={() => navigate('/lessons/endgame-fundamentals')}>
      Switch lesson
    </button>
  );
}

describe('LessonsPage', () => {
  beforeEach(() => {
    class ResizeObserverMock {
      observe() {}
      disconnect() {}
      unobserve() {}
    }

    vi.stubGlobal('ResizeObserver', ResizeObserverMock);
    lessonProgressState.completedLessonSet = new Set(MAKRUK_LESSONS.map((lesson) => lesson.id));
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('renders the updated lesson rule fields from lessons.ts', () => {
    render(
      <MemoryRouter initialEntries={['/lessons/opening-principles']}>
        <Routes>
          <Route path="/lessons/:id" element={<LessonPlayerPage />} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Opening Principles')).toBeInTheDocument();
    expect(screen.queryByText('No counting dependency')).not.toBeInTheDocument();
    expect(screen.getByText(/opening lessons always begin before any counting rule can exist/i)).toBeInTheDocument();
  });

  it('keeps the board in a square frame and refreshes the player when the lesson id changes', () => {
    render(
      <MemoryRouter initialEntries={['/lessons/opening-principles']}>
        <TestNavigator />
        <Routes>
          <Route path="/lessons/:id" element={<LessonPlayerPage />} />
        </Routes>
      </MemoryRouter>
    );

    const boardFrame = screen.getByTestId('lesson-board-frame');
    expect(boardFrame.getAttribute('style')).toContain('aspect-ratio: 1 / 1;');

    fireEvent.click(screen.getByRole('button', { name: 'Switch lesson' }));

    expect(screen.getByText('Endgame Fundamentals')).toBeInTheDocument();
    expect(screen.queryByText('Counting-aware lesson')).not.toBeInTheDocument();
    expect(screen.getByText(/sak mak starts automatically at count 3/i)).toBeInTheDocument();
  });

  it('keeps the step action in flow so it never overlays the step copy', () => {
    render(
      <MemoryRouter initialEntries={['/lessons/opening-principles']}>
        <Routes>
          <Route path="/lessons/:id" element={<LessonPlayerPage />} />
        </Routes>
      </MemoryRouter>,
    );

    const nextButton = screen.getByRole('button', { name: 'Next step' });
    const actionBar = nextButton.parentElement;
    expect(actionBar).not.toBeNull();
    expect(actionBar?.className).not.toMatch(/sticky|bottom-0|z-10/);
  });

  it('lets short viewports scroll with a two-column landscape layout instead of a 100dvh split', () => {
    render(
      <MemoryRouter initialEntries={['/lessons/opening-principles']}>
        <Routes>
          <Route path="/lessons/:id" element={<LessonPlayerPage />} />
        </Routes>
      </MemoryRouter>,
    );

    const shell = screen.getByTestId('lesson-player-shell');
    expect(shell.className).toContain('min-h-dvh');
    expect(shell.className).not.toContain('h-[100dvh]');
    expect(shell.className).not.toMatch(/(^|\s)overflow-hidden(\s|$)/);

    const layout = screen.getByTestId('lesson-layout');
    expect(layout.className).not.toContain('grid-rows-[minmax(0,1.15fr)');
    expect(layout.className).toContain('[@media(orientation:landscape)_and_(max-height:520px)]:grid-cols-2');

    const frame = screen.getByTestId('lesson-board-frame');
    expect(frame.className).toContain('max-w-[min(100%,max(200px,calc(100dvh-16rem)))]');

    const copyPanel = screen.getByTestId('lesson-copy-panel');
    expect(copyPanel.className).not.toMatch(/(^|\s)overflow-hidden(\s|$)/);
  });

  it('redirects locked lesson URLs back to the course', () => {
    lessonProgressState.completedLessonSet = new Set();

    render(
      <MemoryRouter initialEntries={['/lessons/pawn-basics']}>
        <Routes>
          <Route path="/lessons/:id" element={<LessonPlayerPage />} />
          <Route path="/lessons" element={<div>Course home</div>} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Course home')).toBeInTheDocument();
    expect(screen.queryByText('Pawn Basics')).not.toBeInTheDocument();
  });

  it('hides Next lesson until the current lesson is complete', () => {
    lessonProgressState.completedLessonSet = new Set();

    render(
      <MemoryRouter initialEntries={['/lessons/board-and-battlefield']}>
        <Routes>
          <Route path="/lessons/:id" element={<LessonPlayerPage />} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.queryByRole('button', { name: 'Next lesson' })).not.toBeInTheDocument();
  });
});
