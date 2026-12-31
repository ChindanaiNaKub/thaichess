import { act, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { LessonProgressProvider, useLessonProgress } from '../lib/lessonProgress';
import { MAKRUK_LESSONS } from '../lib/lessons';

const STORAGE_KEY = 'makrukLessonProgressGuest';

function StepHarness({ lessonId }: { lessonId: string }) {
  const { saveLessonStep, getLessonStep, visitLesson } = useLessonProgress();
  const step = getLessonStep(lessonId);
  return (
    <div>
      <button type="button" onClick={() => visitLesson(lessonId)}>visit</button>
      <button
        type="button"
        onClick={() => saveLessonStep(lessonId, { phase: 'practice', guidedIndex: 1, practiceIndex: 2 })}
      >
        save
      </button>
      <output data-testid="step">{step ? `${step.phase}:${step.guidedIndex}:${step.practiceIndex}` : 'none'}</output>
    </div>
  );
}

describe('lesson progress step persistence', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('saves a step and restores it after remount', async () => {
    const lessonId = MAKRUK_LESSONS[0]!.id;
    const first = render(
      <LessonProgressProvider>
        <StepHarness lessonId={lessonId} />
      </LessonProgressProvider>,
    );

    expect(screen.getByTestId('step').textContent).toBe('none');
    await act(async () => {
      screen.getByText('visit').click();
    });
    await act(async () => {
      screen.getByText('save').click();
    });

    await waitFor(() => {
      expect(screen.getByTestId('step').textContent).toBe('practice:1:2');
    });
    first.unmount();

    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]') as Array<{ lessonId: string; step?: { phase: string } }>;
    expect(stored[0]?.step).toMatchObject({ phase: 'practice', guidedIndex: 1, practiceIndex: 2 });

    render(
      <LessonProgressProvider>
        <StepHarness lessonId={lessonId} />
      </LessonProgressProvider>,
    );

    expect(screen.getByTestId('step').textContent).toBe('practice:1:2');
  });

  it('ignores malformed stored steps', () => {
    const lessonId = MAKRUK_LESSONS[0]!.id;
    localStorage.setItem(STORAGE_KEY, JSON.stringify([{
      lessonId,
      startedAt: 10,
      completedAt: null,
      lastVisitedAt: 10,
      step: { phase: 'bogus', guidedIndex: -4, practiceIndex: 'x' },
    }]));

    render(
      <LessonProgressProvider>
        <StepHarness lessonId={lessonId} />
      </LessonProgressProvider>,
    );

    expect(screen.getByTestId('step').textContent).toBe('none');
  });
});
