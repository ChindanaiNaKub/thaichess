import { describe, expect, it } from 'vitest';
import { LESSON_MODULES, MAKRUK_LESSONS } from '../lib/lessons';
import {
  getLocalizedLesson,
  getLocalizedModuleDescription,
  getLocalizedModuleTitle,
} from '../lib/lessonCopy';
import { LESSON_CONTENT_TH, LESSON_MODULE_COPY_TH } from '../lib/lessonContent.th';

const THAI_PATTERN = /[\u0E00-\u0E7F]/;

function expectsThai(value: string | undefined, label: string) {
  expect(value, `${label} is missing`).toBeTruthy();
  expect(THAI_PATTERN.test(value ?? ''), `${label} is not Thai: ${value}`).toBe(true);
}

describe('Thai lesson content', () => {
  it('localizes every lesson field in Thai', () => {
    for (const lesson of MAKRUK_LESSONS) {
      const localized = getLocalizedLesson(lesson, 'th');
      const scope = lesson.id;

      expectsThai(localized.conceptExplanation, `${scope} conceptExplanation`);
      expectsThai(localized.summary, `${scope} summary`);
      expectsThai(localized.ruleImpact, `${scope} ruleImpact`);

      for (const step of localized.guidedSteps) {
        expectsThai(step.title, `${scope}/${step.id} title`);
        expectsThai(step.instruction, `${scope}/${step.id} instruction`);
        expectsThai(step.coachTip, `${scope}/${step.id} coachTip`);
      }

      for (const task of localized.practiceTasks) {
        expectsThai(task.prompt, `${scope}/${task.id} prompt`);
        expectsThai(task.coachTip, `${scope}/${task.id} coachTip`);
        expectsThai(task.successMessage, `${scope}/${task.id} successMessage`);
        expectsThai(task.wrongMoveMessage, `${scope}/${task.id} wrongMoveMessage`);
        expectsThai(task.teaching.problem, `${scope}/${task.id} teaching.problem`);
        expectsThai(task.teaching.fix, `${scope}/${task.id} teaching.fix`);
        expectsThai(task.teaching.threat, `${scope}/${task.id} teaching.threat`);
        for (const outcome of task.teaching.visibleOutcomes) {
          expectsThai(outcome, `${scope}/${task.id} visibleOutcome`);
        }
        for (const candidate of task.candidateMoves) {
          expectsThai(candidate.explanation, `${scope}/${task.id} candidate explanation`);
        }
      }
    }
  });

  it('keeps Thai overrides aligned with the lesson catalog', () => {
    const lessonIds = new Set(MAKRUK_LESSONS.map(lesson => lesson.id));
    for (const [lessonId, copy] of Object.entries(LESSON_CONTENT_TH)) {
      const lesson = MAKRUK_LESSONS.find(candidate => candidate.id === lessonId);
      expect(lessonIds.has(lessonId), `unknown lesson id ${lessonId}`).toBe(true);
      if (!lesson) continue;

      for (const stepId of Object.keys(copy.guidedSteps)) {
        expect(
          lesson.guidedSteps.some(step => step.id === stepId),
          `unknown guided step ${lessonId}/${stepId}`,
        ).toBe(true);
      }

      for (const [taskId, taskCopy] of Object.entries(copy.practiceTasks)) {
        const task = lesson.practiceTasks.find(candidate => candidate.id === taskId);
        expect(task, `unknown practice task ${lessonId}/${taskId}`).toBeTruthy();
        if (!task) continue;

        if (taskCopy.candidateMoves) {
          expect(taskCopy.candidateMoves.length, `${lessonId}/${taskId} candidate count`).toBe(
            task.candidateMoves.length,
          );
        }
        if (taskCopy.teaching?.visibleOutcomes) {
          expect(taskCopy.teaching.visibleOutcomes.length, `${lessonId}/${taskId} outcome count`).toBe(
            task.teaching.visibleOutcomes.length,
          );
        }
      }
    }
  });

  it('leaves English lessons untouched outside Thai', () => {
    const lesson = MAKRUK_LESSONS.find(candidate => candidate.id === 'board-and-battlefield');
    expect(lesson).toBeTruthy();
    if (!lesson) return;

    const english = getLocalizedLesson(lesson, 'en');
    expect(english).toBe(lesson);
    expect(english.conceptExplanation).toContain('Makruk uses the same 8x8 board');
    expect(getLocalizedLesson(lesson, 'th').conceptExplanation).not.toBe(lesson.conceptExplanation);
  });

  it('localizes module headings in Thai', () => {
    for (const module of LESSON_MODULES) {
      expectsThai(getLocalizedModuleTitle(module, 'th'), `${module.id} title`);
      expectsThai(getLocalizedModuleDescription(module, 'th'), `${module.id} description`);
      expect(getLocalizedModuleTitle(module, 'en')).toBe(module.title);
      expect(getLocalizedModuleDescription(module, 'en')).toBe(module.description);
      expect(LESSON_MODULE_COPY_TH[module.id]).toBeTruthy();
    }
  });
});
