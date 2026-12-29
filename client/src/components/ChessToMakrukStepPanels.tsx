import type { Language } from '../lib/i18n';
import type { ChessToMakrukCopy } from '../lib/chessToMakrukUiCopy';
import type { GuideStepId } from '../lib/chessToMakrukGuide';
import ChessToMakrukQuizPanel from './ChessToMakrukQuizPanel';
import ChessToMakrukCountingPanel from './ChessToMakrukCountingPanel';
import ChessToMakrukReadyPanel from './ChessToMakrukReadyPanel';

interface ChessToMakrukStepPanelsProps {
  stepId: GuideStepId;
  lang: Language;
  copy: ChessToMakrukCopy;
  quizSelected: Set<number>;
  quizResult: 'idle' | 'success' | 'error';
  countdown: number | null;
  readyDoneCount: number;
  onToggleQuiz: (index: number) => void;
  onCheckQuiz: () => void;
  onStartCountdown: () => void;
  onNavigate: (path: string) => void;
}

export default function ChessToMakrukStepPanels(props: ChessToMakrukStepPanelsProps) {
  if (props.stepId === 'quiz') {
    return (
      <ChessToMakrukQuizPanel
        lang={props.lang}
        copy={props.copy}
        quizSelected={props.quizSelected}
        quizResult={props.quizResult}
        onToggleQuiz={props.onToggleQuiz}
        onCheckQuiz={props.onCheckQuiz}
      />
    );
  }

  if (props.stepId === 'counting') {
    return (
      <ChessToMakrukCountingPanel
        lang={props.lang}
        copy={props.copy}
        countdown={props.countdown}
        onStartCountdown={props.onStartCountdown}
      />
    );
  }

  if (props.stepId === 'ready') {
    return (
      <ChessToMakrukReadyPanel
        copy={props.copy}
        readyDoneCount={props.readyDoneCount}
        onNavigate={props.onNavigate}
      />
    );
  }

  return null;
}
