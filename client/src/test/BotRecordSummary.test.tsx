import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BotRecordLine, BotRecordPanel } from '../components/BotRecordSummary';
import { EN_TRANSLATIONS } from '../lib/i18n.en';

const t = (key: string, params?: Record<string, string | number>) => {
  let value = (EN_TRANSLATIONS as Record<string, string>)[key] ?? key;
  for (const [param, replacement] of Object.entries(params ?? {})) {
    value = value.replace(`{${param}}`, String(replacement));
  }
  return value;
};

const emptyStats = {
  botId: 'saman-noi',
  gamesCount: 0,
  botWins: 0,
  botLosses: 0,
  draws: 0,
  botWinRate: 0,
  playersWhoBeatBot: 0,
};

describe('BotRecordSummary', () => {
  it('shows win rate, wins, losses, draws, and distinct players who beat the bot', () => {
    render(
      <BotRecordPanel
        t={t}
        stats={{
          botId: 'saman-noi',
          gamesCount: 10,
          botWins: 6,
          botLosses: 3,
          draws: 1,
          botWinRate: 60,
          playersWhoBeatBot: 2,
        }}
      />,
    );

    expect(screen.getByText('60%')).toBeInTheDocument();
    expect(screen.getByText('6')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.getByText('1')).toBeInTheDocument();
    expect(screen.getByText('2 players have beaten this bot')).toBeInTheDocument();
  });

  it('invites the first challenger when the bot has no recorded games', () => {
    render(<BotRecordPanel t={t} stats={emptyStats} />);

    expect(
      screen.getByText('No recorded games yet — be the first to challenge this bot.'),
    ).toBeInTheDocument();
  });

  it('renders a compact record line for roster cards', () => {
    render(
      <BotRecordLine
        t={t}
        stats={{
          botId: 'saman-noi',
          gamesCount: 10,
          botWins: 6,
          botLosses: 3,
          draws: 1,
          botWinRate: 60,
          playersWhoBeatBot: 2,
        }}
      />,
    );

    expect(screen.getByText('Bot win rate 60% · W 6 · L 3')).toBeInTheDocument();
  });
});
