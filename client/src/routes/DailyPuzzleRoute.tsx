import DailyPuzzlePage from '../components/DailyPuzzlePage';
import { PuzzleProgressProvider } from '../lib/puzzleProgress';

export default function DailyPuzzleRoute() {
  return (
    <PuzzleProgressProvider>
      <DailyPuzzlePage />
    </PuzzleProgressProvider>
  );
}
