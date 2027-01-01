import { useTranslation } from '../lib/i18n';

type QuickPlayAlternativesProps = {
  title: string;
  description: string;
  onPlayBot: () => void;
  onChallengeFriend: () => void;
  onDailyPuzzle: () => void;
  onKeepSearching?: () => void;
};

export default function QuickPlayAlternatives({
  title,
  description,
  onPlayBot,
  onChallengeFriend,
  onDailyPuzzle,
  onKeepSearching,
}: QuickPlayAlternativesProps) {
  const { t } = useTranslation();

  return (
    <div
      data-testid="quick-play-alternatives"
      className="mt-5 rounded-control border border-accent/30 bg-accent/10 px-4 py-3 text-left"
    >
      <h3 className="text-sm font-semibold text-text-bright">{title}</h3>
      <p className="mt-1 text-xs leading-5 text-text-dim">{description}</p>
      <div className="mt-3 grid gap-2">
        <button
          type="button"
          onClick={onPlayBot}
          className="button-accent-contrast px-4 py-2 text-sm font-bold"
        >
          {t('quick.play_bot_now')}
        </button>
        <button
          type="button"
          onClick={onChallengeFriend}
          className="ui-btn-secondary px-4 py-2 text-sm"
        >
          {t('quick.challenge_friend')}
        </button>
        <button
          type="button"
          onClick={onDailyPuzzle}
          className="ui-btn-secondary px-4 py-2 text-sm"
        >
          {t('quick.daily_puzzle')}
        </button>
        {onKeepSearching ? (
          <button
            type="button"
            onClick={onKeepSearching}
            className="ui-btn-secondary px-4 py-2 text-sm"
          >
            {t('quick.keep_searching')}
          </button>
        ) : null}
      </div>
    </div>
  );
}
