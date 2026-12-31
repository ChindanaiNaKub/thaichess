import type { LessonModule, MakrukLesson } from './lessons';
import { LESSON_CONTENT_TH, type LessonContentCopy } from './lessonContent.th';

const MODULE_COPY_TH: Record<string, { title: string; description: string }> = {
  'beginner-foundations': {
    title: 'พื้นฐานมือใหม่',
    description: 'เรียนรู้กระดาน การเดินของตัวหมาก การดูแลหมากให้ปลอดภัย และรูปแบบรุกจนพื้นฐาน',
  },
  'intermediate-principles': {
    title: 'หลักการระดับกลาง',
    description: 'ต่อจากกติกาการเดิน ไปสู่แนวคิดที่ใช้จริง ทั้งการพัฒนาตัวหมาก การประสานงาน แท็กติก และความมีวินัย',
  },
  'advanced-strategy': {
    title: 'กลยุทธ์ขั้นสูง',
    description: 'เปลี่ยนการเดินที่มั่นคงให้เป็นแผนระยะยาว โครงสร้างหมากที่ดีขึ้น และการเล่นช่วงท้ายเกมที่ชัดขึ้น',
  },
};

const LESSON_COPY_EN: Record<string, { title: string; objective: string }> = {
  'expand-advantage-with-khon': {
    title: 'Expand a small edge with the Khon',
    objective: 'When you are only slightly better, add pressure on two points before opening the game.',
  },
  'knight-clamps-met-escape': {
    title: 'Knight g2-c4 hits the Met and closes g5',
    objective: 'Look for a knight move that does two jobs: attack the Met and cut off escape.',
  },
};

function applyLessonCopy(lesson: MakrukLesson, copy: LessonContentCopy): MakrukLesson {
  return {
    ...lesson,
    title: copy.title,
    shortTitle: copy.shortTitle,
    objective: copy.objective,
    conceptExplanation: copy.conceptExplanation,
    summary: copy.summary,
    ruleImpact: copy.ruleImpact,
    guidedSteps: lesson.guidedSteps.map((step) => {
      const stepCopy = copy.steps[step.id];
      return stepCopy ? { ...step, ...stepCopy } : step;
    }),
    practiceTasks: lesson.practiceTasks.map((task) => {
      const taskCopy = copy.tasks[task.id];
      if (!taskCopy) return task;
      return {
        ...task,
        prompt: taskCopy.prompt,
        coachTip: taskCopy.coachTip ?? task.coachTip,
        successMessage: taskCopy.successMessage,
        wrongMoveMessage: taskCopy.wrongMoveMessage,
        teaching: { ...task.teaching, ...taskCopy.teaching },
        candidateMoves: task.candidateMoves.map((candidate, index) => (
          taskCopy.candidateExplanations[index]
            ? { ...candidate, explanation: taskCopy.candidateExplanations[index] }
            : candidate
        )),
      };
    }),
  };
}

export function localizeLesson(lesson: MakrukLesson, lang: string): MakrukLesson {
  if (lang === 'th') {
    const copy = LESSON_CONTENT_TH[lesson.id];
    return copy ? applyLessonCopy(lesson, copy) : lesson;
  }

  const englishCopy = LESSON_COPY_EN[lesson.id];
  if (!englishCopy) return lesson;
  return { ...lesson, ...englishCopy };
}

export function getLocalizedLessonTitle(lesson: Pick<MakrukLesson, 'id' | 'title'>, lang: string): string {
  if (lang === 'th') return LESSON_CONTENT_TH[lesson.id]?.title ?? lesson.title;
  return LESSON_COPY_EN[lesson.id]?.title ?? lesson.title;
}

export function getLocalizedLessonObjective(lesson: Pick<MakrukLesson, 'id' | 'objective'>, lang: string): string {
  if (lang === 'th') return LESSON_CONTENT_TH[lesson.id]?.objective ?? lesson.objective;
  return LESSON_COPY_EN[lesson.id]?.objective ?? lesson.objective;
}

export function getLocalizedModuleTitle(module: Pick<LessonModule, 'id' | 'title'>, lang: string): string {
  if (lang === 'th') return MODULE_COPY_TH[module.id]?.title ?? module.title;
  return module.title;
}

export function getLocalizedModuleDescription(module: Pick<LessonModule, 'id' | 'description'>, lang: string): string {
  if (lang === 'th') return MODULE_COPY_TH[module.id]?.description ?? module.description;
  return module.description;
}
