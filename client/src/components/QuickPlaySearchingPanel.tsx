import { useTranslation } from '../lib/i18n';
import QuickPlayAlternatives from './QuickPlayAlternatives';
import { formatSearchTime, type QuickPlayTimePreset } from './quickPlayTimePresets';

type QuickPlaySearchingPanelProps = {
  selectedTime: QuickPlayTimePreset;
  searchTime: number;
  queueSize: number;
  showBotFallback: boolean;
  onPlayBot: () => void;
  onKeepSearching: () => void;
  onCancel: () => void;
  onChallengeFriend: () => void;
  onDailyPuzzle: () => void;
};

export default function QuickPlaySearchingPanel({
  selectedTime,
  searchTime,
  queueSize,
  showBotFallback,
  onPlayBot,
  onKeepSearching,
  onCancel,
  onChallengeFriend,
  onDailyPuzzle,
}: QuickPlaySearchingPanelProps) {
  const { t } = useTranslation();
  // The server counts this socket in the queue; show only the other waiting players.
  const otherPlayersWaiting = Math.max(queueSize - 1, 0);

  return (
    <div className="ui-card w-full max-w-md p-6 text-center animate-slideUp sm:p-8">
      <div className="mx-auto mb-6 h-16 w-16 animate-spin rounded-full border-4 border-accent/45 border-t-transparent" />
      <h1 className="text-2xl font-bold text-text-bright mb-2">{t('quick.searching')}</h1>
      <p className="text-text-dim mb-1">
        {selectedTime.label} {t(selectedTime.nameKey)}
      </p>
      <p className="text-text-dim text-sm mb-1">
        {t('quick.search_time', { time: formatSearchTime(searchTime) })}
      </p>
      {otherPlayersWaiting > 0 && (
        <p className="text-text-dim text-xs mb-4">
          {t('quick.queue', { count: otherPlayersWaiting })}
        </p>
      )}
      {showBotFallback && (
        <QuickPlayAlternatives
          title={t('quick.fallback_title')}
          description={t('quick.fallback_desc')}
          onPlayBot={onPlayBot}
          onChallengeFriend={onChallengeFriend}
          onDailyPuzzle={onDailyPuzzle}
          onKeepSearching={onKeepSearching}
        />
      )}
      <div className="flex gap-3 mt-6">
        <button
          type="button"
          onClick={onCancel}
          className="ui-btn-secondary flex-1 px-6 py-3 hover:bg-danger/20 hover:text-danger"
        >
          {t('common.cancel')}
        </button>
      </div>
    </div>
  );
}
