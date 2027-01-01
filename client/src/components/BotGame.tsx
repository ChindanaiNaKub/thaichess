import { useBotGameScreen } from '../hooks/useBotGameScreen';
import PracticeMatchmakingBanner from './PracticeMatchmakingBanner';

export default function BotGame() {
  return (
    <>
      {useBotGameScreen()}
      <PracticeMatchmakingBanner />
    </>
  );
}
