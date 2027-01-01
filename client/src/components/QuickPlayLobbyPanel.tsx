import type { LobbyStatus } from '@shared/types';
import type { AuthUser } from '../lib/auth';
import { useTranslation } from '../lib/i18n';
import BrandLogo from './BrandLogo';
import type { QuickPlayTimePreset } from './quickPlayTimePresets';

type QuickPlayLobbyPanelProps = {
  user: AuthUser | null;
  ratedEligible: boolean;
  selectedTime: QuickPlayTimePreset;
  lobbyStatus: LobbyStatus | null;
  presets: readonly QuickPlayTimePreset[];
  requestPending: boolean;
  error: string | null;
  onSelectTime: (preset: QuickPlayTimePreset) => void;
  onFindGame: () => void;
  onBackHome: () => void;
  onSignIn: () => void;
  onPlayBot: () => void;
  onChallengeFriend: () => void;
  onDailyPuzzle: () => void;
};

function TimePresetButton({
  preset,
  selected,
  onSelect,
  label,
  waitingCount,
}: {
  preset: QuickPlayTimePreset;
  selected: boolean;
  onSelect: (preset: QuickPlayTimePreset) => void;
  label: string;
  waitingCount: number;
}) {
  const { t } = useTranslation();

  return (
    <button
      type="button"
      onClick={() => onSelect(preset)}
      aria-pressed={selected}
      className={`ui-choice rounded-control px-1 py-2 text-center text-sm font-medium ${
        selected ? 'ui-choice-selected' : ''
      }`}
    >
      <div className="font-bold">{preset.label}</div>
      <div className="quick-play-preset-label text-xs opacity-70">{label}</div>
      {waitingCount > 0 && (
        <div className="mt-1 text-micro font-semibold text-success">
          {t('quick.waiting_count', { count: waitingCount })}
        </div>
      )}
    </button>
  );
}

export default function QuickPlayLobbyPanel({
  user,
  ratedEligible,
  selectedTime,
  lobbyStatus,
  presets,
  requestPending,
  error,
  onSelectTime,
  onFindGame,
  onBackHome,
  onSignIn,
  onPlayBot,
  onChallengeFriend,
  onDailyPuzzle,
}: QuickPlayLobbyPanelProps) {
  const { t } = useTranslation();
  const waitingCountFor = (preset: QuickPlayTimePreset) =>
    lobbyStatus?.waiting.find(
      (entry) => entry.initial === preset.initial && entry.increment === preset.increment,
    )?.count ?? 0;
  const lobbyKnown = lobbyStatus !== null;
  const nobodyOnline = lobbyKnown && lobbyStatus.onlinePlayers <= 1;
  const primaryLabel = nobodyOnline
    ? t('quick.play_bot_with_time', { time: selectedTime.label })
    : requestPending
      ? t('common.sending')
      : t('quick.find');

  return (
    <div
      data-testid="quick-play-lobby"
      className="quick-play-lobby w-full max-w-lg animate-slideUp overflow-hidden rounded-card border border-border bg-surface-alt/90 p-5 sm:p-6"
    >
      <div className="quick-play-intro mb-4 flex flex-col items-center text-center">
        <div
          data-testid="quick-play-makruk-mark"
          className="quick-play-mark mb-3 flex h-12 w-12 items-center justify-center rounded-card border border-border bg-surface/70 text-text-bright"
          aria-hidden
        >
          <BrandLogo size={28} />
        </div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-text-bright sm:text-3xl">
          {t('quick.title')}
        </h1>
        <p className="quick-play-desc mt-2 max-w-sm text-sm leading-6 text-text-dim">
          {nobodyOnline ? t('quick.lobby_alone_desc') : t('quick.desc')}
        </p>
        {lobbyKnown && !nobodyOnline && (
          <div
            data-testid="lobby-online-status"
            role="status"
            className="mt-3 inline-flex items-center gap-2 rounded-full border border-border bg-surface/60 px-3 py-1 text-xs font-medium text-text-dim"
          >
            <span className="h-2 w-2 rounded-full bg-success" aria-hidden />
            {t('quick.online_count', { count: lobbyStatus.onlinePlayers })}
          </div>
        )}
      </div>

      <div className="quick-play-legend mb-4 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs text-text-dim">
        <span
          className={`quick-play-rated-chip rounded-full border px-2.5 py-0.5 font-semibold uppercase tracking-eyebrow ${
            user && ratedEligible
              ? 'border-border bg-surface-hover text-text-bright'
              : user
                ? 'border-danger/30 bg-danger/10 text-danger'
                : 'border-border bg-surface-hover text-text-dim'
          }`}
        >
          {user
            ? ratedEligible
              ? t('quick.rated_available')
              : t('quick.rated_unavailable')
            : t('quick.casual_only')}
        </span>
        {user ? (
          <span>
            {user
              ? ratedEligible
                ? t('quick.rated_signed_in')
                : t('quick.rated_restricted')
              : ''}
          </span>
        ) : (
          <button
            type="button"
            onClick={onSignIn}
            className="ui-tap font-semibold text-accent-text underline-offset-4 hover:underline"
          >
            {t('quick.rated_sign_in')}
          </button>
        )}
      </div>

      <fieldset className="quick-play-time mb-5 min-w-0 border-0 p-0">
        <legend className="quick-play-time-legend mb-2 block text-sm text-text-dim">{t('home.time_control')}</legend>
        <div className="quick-play-time-grid grid grid-cols-3 gap-2 sm:grid-cols-5" data-testid="quick-play-time-grid">
          {presets.map((preset) => (
            <TimePresetButton
              key={preset.label}
              preset={preset}
              selected={selectedTime.label === preset.label}
              onSelect={onSelectTime}
              label={t(preset.nameKey)}
              waitingCount={waitingCountFor(preset)}
            />
          ))}
        </div>
      </fieldset>

      <button
        type="button"
        onClick={onFindGame}
        disabled={requestPending}
        className="quick-play-primary button-accent-contrast w-full whitespace-normal px-6 py-3 text-lg font-bold disabled:cursor-not-allowed disabled:opacity-70"
      >
        {primaryLabel}
      </button>

      <div className="quick-play-secondary mt-2 grid grid-cols-2 gap-2">
        {!nobodyOnline && (
          <button
            type="button"
            onClick={onPlayBot}
            className="ui-btn-secondary min-h-11 whitespace-normal px-3 py-2 text-sm"
          >
            {t('quick.play_bot_now')}
          </button>
        )}
        <button
          type="button"
          onClick={onChallengeFriend}
          className="ui-btn-secondary min-h-11 whitespace-normal px-3 py-2 text-sm"
        >
          {t('quick.challenge_friend')}
        </button>
        {nobodyOnline && (
          <button
            type="button"
            onClick={onDailyPuzzle}
            className="ui-btn-secondary min-h-11 whitespace-normal px-3 py-2 text-sm"
          >
            {t('quick.daily_puzzle')}
          </button>
        )}
      </div>

      {error && (
        <p className="mt-3 rounded-control border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger">
          {error}
        </p>
      )}

      <button
        type="button"
        onClick={onBackHome}
        className="quick-play-back mt-3 min-h-11 w-full rounded-control px-4 py-2 text-sm font-semibold text-text-dim transition-colors hover:bg-surface-hover/50 hover:text-text-bright"
      >
        {t('common.back_home')}
      </button>
    </div>
  );
}
