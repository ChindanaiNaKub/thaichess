import type { NavigateFunction } from 'react-router-dom';
import type { DailyStreakSummary } from '@shared/dailyStreak';
import { LessonProgressProvider } from '../lib/lessonProgress';
import { HomeProgressStrip } from './HomeProgressStrip';

interface HomeProgressSectionProps {
  navigate: NavigateFunction;
  dailyPuzzleDone: boolean;
  streak: DailyStreakSummary | null;
}

export default function HomeProgressSection(props: HomeProgressSectionProps) {
  return (
    <LessonProgressProvider>
      <HomeProgressStrip {...props} />
    </LessonProgressProvider>
  );
}
