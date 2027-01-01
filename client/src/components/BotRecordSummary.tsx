import type { BotRecordStats } from '../queries/games';
import type { TranslateFn } from './botGameHelpers';

export function BotRecordLine({ stats, t }: { stats?: BotRecordStats; t: TranslateFn }) {
  if (!stats || stats.gamesCount === 0) {
    return <span className="text-eyebrow text-text-dim">{t('bot.record_no_games_short')}</span>;
  }

  return (
    <span className="text-eyebrow font-medium text-text-dim">
      {t('bot.record_card_line', {
        rate: stats.botWinRate,
        wins: stats.botWins,
        losses: stats.botLosses,
      })}
    </span>
  );
}

export function BotRecordPanel({ stats, t }: { stats?: BotRecordStats; t: TranslateFn }) {
  if (!stats || stats.gamesCount === 0) {
    return (
      <div className="mt-4 rounded-card border border-border bg-surface/60 px-3 py-3">
        <div className="text-eyebrow font-semibold uppercase tracking-eyebrow text-text-dim">{t('bot.record_title')}</div>
        <p className="mt-1 text-xs leading-5 text-text-dim">{t('bot.record_no_games')}</p>
      </div>
    );
  }

  const playersLine = stats.playersWhoBeatBot === 0
    ? t('bot.record_players_beat_none')
    : stats.playersWhoBeatBot === 1
      ? t('bot.record_players_beat_one')
      : t('bot.record_players_beat', { count: stats.playersWhoBeatBot });

  const items = [
    { label: t('bot.record_bot_win_rate'), value: `${stats.botWinRate}%` },
    { label: t('bot.record_bot_wins'), value: stats.botWins },
    { label: t('bot.record_bot_losses'), value: stats.botLosses },
    { label: t('bot.record_draws'), value: stats.draws },
  ];

  return (
    <div className="mt-4 rounded-card border border-border bg-surface/60 px-3 py-3">
      <div className="text-eyebrow font-semibold uppercase tracking-eyebrow text-text-dim">{t('bot.record_title')}</div>
      <div className="mt-2 grid grid-cols-4 gap-2">
        {items.map((item) => (
          <div key={item.label} className="text-center">
            <div className="text-sm font-semibold text-text-bright">{item.value}</div>
            <div className="mt-0.5 text-micro leading-4 text-text-dim">{item.label}</div>
          </div>
        ))}
      </div>
      <p className="mt-2 text-xs text-text-dim">{playersLine}</p>
    </div>
  );
}
