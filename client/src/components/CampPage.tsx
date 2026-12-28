import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import Header from './Header';
import CampBoutReport from './CampBoutReport';
import BotAvatar from './BotAvatar';
import { useTranslation } from '../lib/i18n';
import {
  useBackFixtureMutation,
  useCampBoutMutation,
  useCampQuery,
  useDailyBoutMutation,
  useFeaturedBoutsQuery,
  usePlayFixtureMutation,
  useSaveCampMutation,
  useSetSpecializationMutation,
  type CampBoutDto,
  type CampDto,
  type CampFeaturedBoutDto,
  type CampFixtureBetDto,
  type CampLeagueDto,
  type CampPointLedgerEntryDto,
  type CampProfileInput,
  type HouseOpponentDto,
} from '../queries/camp';
import { campProfileRoute } from '../lib/routes';
import {
  ARCHETYPE_NAME_KEY,
  ARCHETYPE_TAGLINE_KEY,
  SPECIALIZATION_DESC_KEY,
  SPECIALIZATION_NAME_KEY,
  SPECIALIZATION_TRADEOFF_KEY,
  campOutcomeLabelKey,
  formatRatingDelta,
  formatStyleValue,
} from '../lib/campUi';
import {
  CAMP_ARCHETYPES,
  getCampArchetype,
  type CampArchetypeId,
  type CampStyle,
} from '@shared/campMode';
import {
  CAMP_SPECIALIZATIONS,
  type CampSpecializationId,
} from '@shared/campTraining';
import {
  CAMP_FIXTURE_MAX_STAKE,
  CAMP_FIXTURE_MIN_STAKE,
} from '@shared/campPoints';
import { getBotPersonaById } from '@shared/botPersonas';
import { getBotDisplayedStrength, MAX_BOT_LEVEL } from '@shared/botStrength';

const POINT_REASON_KEY: Record<CampPointLedgerEntryDto['reason'], string> = {
  welcome: 'camp.points_reason_welcome',
  daily_bout: 'camp.points_reason_daily_bout',
  fixture_stake: 'camp.points_reason_fixture_stake',
  fixture_payout: 'camp.points_reason_fixture_payout',
  fixture_refund: 'camp.points_reason_fixture_refund',
};

function betStatusLabelKey(status: CampFixtureBetDto['status']): string {
  if (status === 'won') return 'camp.bet_won';
  if (status === 'lost') return 'camp.bet_lost';
  if (status === 'push') return 'camp.bet_push';
  return 'camp.bet_pending';
}

const CAMP_HOW_STEPS = [
  { titleKey: 'camp.how_step1_title', descKey: 'camp.how_step1_desc' },
  { titleKey: 'camp.how_step2_title', descKey: 'camp.how_step2_desc' },
  { titleKey: 'camp.how_step3_title', descKey: 'camp.how_step3_desc' },
];

const STYLE_KEYS = [
  ['aggression', 'camp.slider_aggression'],
  ['caution', 'camp.slider_caution'],
  ['trickiness', 'camp.slider_trickiness'],
] as const;

function outcomeTextTone(outcome: CampBoutDto['outcome']): string {
  if (outcome === 'win') return 'text-primary-light';
  if (outcome === 'loss') return 'text-danger';
  return 'text-text-dim';
}

function StyleBars({ style }: { style: CampStyle }) {
  return (
    <span className="mt-2 flex gap-1" aria-hidden="true">
      {STYLE_KEYS.map(([key]) => (
        <span key={key} className="h-0.5 flex-1 overflow-hidden rounded-full bg-surface-hover">
          <span
            className="block h-full rounded-full bg-primary"
            style={{ width: `${Math.round((style[key] / 2) * 100)}%` }}
          />
        </span>
      ))}
    </span>
  );
}

function CampForm({
  initial,
  saving,
  onSave,
  onCancel,
}: {
  initial?: CampDto | null;
  saving: boolean;
  onSave: (profile: CampProfileInput) => void;
  onCancel?: () => void;
}) {
  const { t } = useTranslation();
  const initialArchetype: CampArchetypeId = initial?.archetype ?? 'fimeu';
  const initialStyle = initial?.style ?? getCampArchetype(initialArchetype).defaults;
  const [name, setName] = useState(initial?.name ?? '');
  const [archetype, setArchetype] = useState<CampArchetypeId>(initialArchetype);
  const [style, setStyle] = useState<CampStyle>(initialStyle);
  const [error, setError] = useState<string | null>(null);

  const selectArchetype = (next: CampArchetypeId) => {
    setArchetype(next);
    setStyle(getCampArchetype(next).defaults);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setError(t('camp.name_too_short'));
      return;
    }
    setError(null);
    onSave({
      name: trimmed,
      archetype,
      aggression: style.aggression,
      caution: style.caution,
      trickiness: style.trickiness,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="ui-card space-y-6">
      <div>
        <label htmlFor="camp-name" className="ui-label">
          {t('camp.name_label')}
        </label>
        <input
          id="camp-name"
          type="text"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={24}
          placeholder={t('camp.name_placeholder')}
          className="ui-input"
        />
      </div>

      <div>
        <span className="ui-label">{t('camp.archetype_label')}</span>
        <div className="grid gap-2 sm:grid-cols-2">
          {CAMP_ARCHETYPES.map((definition) => {
            const selected = definition.id === archetype;
            return (
              <button
                type="button"
                key={definition.id}
                onClick={() => selectArchetype(definition.id)}
                className={`rounded-control border px-3 py-3 text-left transition-colors duration-150 ${
                  selected
                    ? 'border-accent bg-surface-hover'
                    : 'border-border bg-surface hover:border-border-strong'
                }`}
                aria-pressed={selected}
              >
                <span className="block text-sm font-semibold text-text-bright">
                  {t(ARCHETYPE_NAME_KEY[definition.id])}
                </span>
                <span className="mt-0.5 block text-xs leading-5 text-text-dim">
                  {t(ARCHETYPE_TAGLINE_KEY[definition.id])}
                </span>
                <StyleBars style={definition.defaults} />
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-4 border-t border-border pt-5">
        {STYLE_KEYS.map(([key, labelKey]) => (
          <div key={key}>
            <div className="flex items-center justify-between">
              <label htmlFor={`camp-${key}`} className="text-sm font-medium text-text-bright">
                {t(labelKey)}
              </label>
              <span className="font-display text-xs tabular-nums text-text-dim">
                {formatStyleValue(style[key])}
              </span>
            </div>
            <input
              id={`camp-${key}`}
              type="range"
              min={0}
              max={2}
              step={0.05}
              value={style[key]}
              onChange={(event) => setStyle((previous) => ({ ...previous, [key]: Number(event.target.value) }))}
              className="mt-2 w-full accent-accent"
            />
          </div>
        ))}
      </div>

      {error && (
        <p className="text-sm text-danger" role="alert">{error}</p>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <button type="submit" disabled={saving} className="ui-btn-accent">
          {saving ? t('camp.saving') : initial ? t('camp.save') : t('camp.create')}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className="ui-btn-secondary">
            {t('camp.cancel')}
          </button>
        )}
      </div>
    </form>
  );
}

function OpponentCard({
  opponent,
  pending,
  onSpar,
}: {
  opponent: HouseOpponentDto;
  pending: boolean;
  onSpar: () => void;
}) {
  const { t } = useTranslation();
  const persona = getBotPersonaById(opponent.botId);

  return (
    <div className="flex items-center gap-3 rounded-control border border-border bg-surface px-3 py-2.5">
      <BotAvatar avatar={persona.avatar} size={40} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-text-bright">{opponent.name}</p>
        <p className="text-xs tabular-nums text-text-dim">
          {t('camp.opponent_meta', { level: opponent.level, rating: opponent.rating })}
        </p>
      </div>
      <button
        type="button"
        onClick={onSpar}
        disabled={pending}
        className="ui-btn-secondary h-8 shrink-0 px-3 text-xs"
      >
        {pending ? t('camp.sparring') : t('camp.spar')}
      </button>
    </div>
  );
}

function LeagueSection({
  league,
  campId,
  sitePoints,
  pendingFixtureId,
  pendingBackFixtureId,
  onPlay,
  onOpenBout,
  onBack,
}: {
  league: CampLeagueDto;
  campId: string;
  sitePoints: number;
  pendingFixtureId: string | null;
  pendingBackFixtureId: string | null;
  onPlay: (fixtureId: string) => void;
  onOpenBout: (boutId: string) => void;
  onBack: (fixtureId: string, stake: number) => void;
}) {
  const { t } = useTranslation();
  const [stakes, setStakes] = useState<Record<string, number>>({});
  const playDisabled = pendingFixtureId !== null || pendingBackFixtureId !== null;

  return (
    <div className="ui-card space-y-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-base font-semibold tracking-tight text-text-bright">{t('camp.league_title')}</h2>
        <div className="text-right">
          <p className="text-xs text-text-dim">
            {t('camp.league_meta', { week: league.weekKey, division: league.division })}
          </p>
          <p className="mt-0.5 text-xs font-semibold tabular-nums text-text-bright">
            {t('camp.points_balance', { points: sitePoints })}
          </p>
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-xs font-medium uppercase tracking-wide text-text-dim">{t('camp.league_fixtures')}</p>
        <p className="text-[11px] text-text-dim">{t('camp.fixture_back_hint')}</p>
        {league.fixtures.map((fixture) => {
          const stake = stakes[fixture.id] ?? CAMP_FIXTURE_MIN_STAKE;
          const canBack = fixture.status === 'pending'
            && !fixture.bet
            && pendingBackFixtureId === null
            && stake >= CAMP_FIXTURE_MIN_STAKE
            && stake <= CAMP_FIXTURE_MAX_STAKE
            && stake <= sitePoints;
          return (
            <div key={fixture.id} className="rounded-control border border-border bg-surface px-3 py-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-sm font-semibold text-text-bright">{fixture.opponentName}</p>
                    {fixture.opponentCampId && (
                      <Link
                        to={campProfileRoute(fixture.opponentCampId)}
                        className="text-xs font-medium text-primary-light hover:underline"
                      >
                        {t('camp.scout')}
                      </Link>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs tabular-nums text-text-dim">
                    {t('camp.opponent_meta', { level: fixture.opponentLevel, rating: fixture.opponentRating })}
                  </p>
                  {fixture.bet && (
                    <p className="mt-1 text-[11px] font-medium text-accent-text">
                      {t('camp.fixture_backed', { stake: fixture.bet.stake })}
                      {' · '}
                      {t(betStatusLabelKey(fixture.bet.status), { payout: fixture.bet.payout })}
                    </p>
                  )}
                </div>
                {fixture.status === 'played' ? (
                  <div className="flex items-center gap-3">
                    <span className={`text-xs font-semibold ${outcomeTextTone(fixture.outcome ?? 'draw')}`}>
                      {fixture.outcome === 'win' ? t('camp.bout_win') : fixture.outcome === 'loss' ? t('camp.bout_loss') : t('camp.bout_draw')}
                    </span>
                    {fixture.boutId && (
                      <button
                        type="button"
                        onClick={() => onOpenBout(fixture.boutId ?? '')}
                        className="ui-btn-secondary h-8 px-3 text-xs"
                      >
                        {t('camp.view_report')}
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    {!fixture.bet && (
                      <>
                        <label className="flex items-center gap-1.5 text-[11px] text-text-dim">
                          {t('camp.fixture_stake_label')}
                          <input
                            type="number"
                            min={CAMP_FIXTURE_MIN_STAKE}
                            max={CAMP_FIXTURE_MAX_STAKE}
                            step={5}
                            value={stake}
                            onChange={(event) => setStakes((previous) => ({
                              ...previous,
                              [fixture.id]: Number(event.target.value),
                            }))}
                            aria-label={t('camp.fixture_stake_label')}
                            className="h-8 w-16 rounded-control border border-border bg-surface px-2 text-xs tabular-nums text-text-bright"
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => onBack(fixture.id, stake)}
                          disabled={!canBack}
                          className="ui-btn-secondary h-8 px-3 text-xs disabled:opacity-50"
                        >
                          {pendingBackFixtureId === fixture.id ? t('camp.fixture_backing') : t('camp.fixture_back')}
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => onPlay(fixture.id)}
                      disabled={playDisabled}
                      className="ui-btn-secondary h-8 px-3 text-xs"
                    >
                      {pendingFixtureId === fixture.id ? t('camp.sparring') : t('camp.play_fixture')}
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="space-y-2">
        <p className="text-xs font-medium uppercase tracking-wide text-text-dim">{t('camp.league_standings')}</p>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-text-dim">
              <tr className="border-b border-border">
                <th className="py-2 pr-2 font-medium">#</th>
                <th className="py-2 pr-2 font-medium">{t('camp.league_camp')}</th>
                <th className="py-2 pr-2 text-center font-medium">{t('camp.league_played')}</th>
                <th className="py-2 pr-2 text-center font-medium">{t('camp.league_record')}</th>
                <th className="py-2 text-right font-medium">{t('camp.league_points')}</th>
              </tr>
            </thead>
            <tbody>
              {league.standings.map((row) => {
                const isOwnCamp = row.campId === campId;
                return (
                  <tr
                    key={row.campId}
                    className={`border-b border-border last:border-b-0 ${isOwnCamp ? 'bg-surface' : ''}`}
                  >
                    <td className="py-2 pr-2 tabular-nums text-text-dim">{row.rank}</td>
                    <td className="py-2 pr-2">
                      <span className="flex items-center gap-2">
                        <Link
                          to={campProfileRoute(row.campId)}
                          className={`truncate hover:text-primary-light ${isOwnCamp ? 'font-semibold text-text-bright' : 'text-text-bright'}`}
                        >
                          {row.name}
                        </Link>
                        {isOwnCamp && (
                          <span className="shrink-0 text-[10px] font-medium uppercase tracking-wide text-text-dim">
                            {t('camp.you_badge')}
                          </span>
                        )}
                      </span>
                    </td>
                    <td className="py-2 pr-2 text-center tabular-nums text-text-dim">{row.played}</td>
                    <td className="py-2 pr-2 text-center tabular-nums text-text-dim">{row.wins}-{row.losses}-{row.draws}</td>
                    <td className="py-2 text-right font-display font-semibold tabular-nums text-text-bright">{row.points}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function SitePointsSection({
  camp,
  pointLedger,
}: {
  camp: CampDto;
  pointLedger: CampPointLedgerEntryDto[];
}) {
  const { t } = useTranslation();
  return (
    <div className="ui-card space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold tracking-tight text-text-bright">{t('camp.points_title')}</h2>
          <p className="mt-0.5 text-xs text-text-dim">{t('camp.points_desc')}</p>
        </div>
        <p className="text-sm font-semibold tabular-nums text-text-bright">
          {t('camp.points_balance', { points: camp.sitePoints })}
        </p>
      </div>
      {pointLedger.length === 0 ? (
        <p className="text-xs text-text-dim">{t('camp.points_ledger_empty')}</p>
      ) : (
        <ul className="-my-1 divide-y divide-border">
          {pointLedger.map((entry) => (
            <li key={entry.id} className="flex items-center justify-between gap-2 px-1 py-2 text-xs">
              <span className="text-text-dim">{t(POINT_REASON_KEY[entry.reason])}</span>
              <span className={`font-semibold tabular-nums ${entry.amount >= 0 ? 'text-accent-text' : 'text-text-bright'}`}>
                {entry.amount > 0 ? `+${entry.amount}` : entry.amount}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function CampHowItWorks() {
  const { t } = useTranslation();
  return (
    <div className="ui-card">
      <h2 className="text-base font-semibold tracking-tight text-text-bright">{t('camp.how_title')}</h2>
      <ol className="mt-4 grid gap-5 sm:grid-cols-3">
        {CAMP_HOW_STEPS.map((step, index) => (
          <li key={step.titleKey}>
            <span className="font-display text-xs font-semibold tabular-nums text-accent-text">
              {String(index + 1).padStart(2, '0')}
            </span>
            <h3 className="mt-1 text-sm font-semibold text-text-bright">{t(step.titleKey)}</h3>
            <p className="mt-1 text-xs leading-5 text-text-dim">{t(step.descKey)}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}

function TrainingSection({
  camp,
  pending,
  onSelect,
}: {
  camp: CampDto;
  pending: boolean;
  onSelect: (specialization: CampSpecializationId | null) => void;
}) {
  const { t } = useTranslation();
  const nextUnlock = camp.nextUnlock;
  const unlockProgress = nextUnlock
    ? Math.min(1, Math.max(0, (nextUnlock.unlockCost - nextUnlock.pointsNeeded) / Math.max(1, nextUnlock.unlockCost)))
    : 1;

  return (
    <div className="ui-card space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-base font-semibold tracking-tight text-text-bright">{t('camp.training_title')}</h2>
        <span className="text-xs tabular-nums text-text-dim">
          {t('camp.training_meta', { points: camp.trainingPoints })}
        </span>
      </div>

      <div>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-xs text-text-dim">
            {nextUnlock
              ? t('camp.training_next_unlock', {
                name: t(SPECIALIZATION_NAME_KEY[nextUnlock.id]),
                points: nextUnlock.pointsNeeded,
              })
              : t('camp.training_all_unlocked')}
          </p>
        </div>
        {nextUnlock && (
          <div className="mt-2 h-0.5 overflow-hidden rounded-full bg-surface-hover">
            <div
              className="h-full rounded-full bg-primary transition-[width] duration-300 ease-out"
              style={{ width: `${Math.round(unlockProgress * 100)}%` }}
            />
          </div>
        )}
      </div>

      <div className="grid gap-2 sm:grid-cols-3">
        {CAMP_SPECIALIZATIONS.map((definition) => {
          const unlocked = camp.unlockedSpecializations.includes(definition.id);
          const active = camp.specialization === definition.id;
          return (
            <button
              type="button"
              key={definition.id}
              onClick={() => onSelect(active ? null : definition.id)}
              disabled={!unlocked || pending}
              aria-pressed={active}
              className={`rounded-control border px-3 py-3 text-left transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50 ${
                active
                  ? 'border-accent bg-surface-hover'
                  : 'border-border bg-surface hover:border-border-strong'
              }`}
            >
              <span className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-text-bright">{t(SPECIALIZATION_NAME_KEY[definition.id])}</span>
                <span className={`text-[10px] font-medium uppercase tracking-wide ${active ? 'text-accent-text' : 'text-text-dim'}`}>
                  {active
                    ? t('camp.training_active')
                    : unlocked
                      ? t('camp.training_available')
                      : t('camp.training_locked', { cost: definition.unlockCost })}
                </span>
              </span>
              <span className="mt-2 block text-xs leading-5 text-text-dim">
                {t(SPECIALIZATION_DESC_KEY[definition.id])}
              </span>
              <span className="mt-1.5 block text-xs leading-5 text-text-dim">
                {t(SPECIALIZATION_TRADEOFF_KEY[definition.id])}
              </span>
            </button>
          );
        })}
      </div>

      {camp.specialization && (
        <button
          type="button"
          onClick={() => onSelect(null)}
          disabled={pending}
          className="ui-btn-secondary h-8 px-3 text-xs"
        >
          {t('camp.training_clear')}
        </button>
      )}
    </div>
  );
}

function DailyBoutSection({
  camp,
  pending,
  onPlay,
}: {
  camp: CampDto;
  pending: boolean;
  onPlay: () => void;
}) {
  const { t } = useTranslation();
  const { dailyBout } = camp;
  const persona = getBotPersonaById(dailyBout.opponent.botId);

  return (
    <div className="ui-card flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3">
        <BotAvatar avatar={persona.avatar} size={44} />
        <div className="min-w-0">
          <h2 className="text-base font-semibold tracking-tight text-text-bright">{t('camp.daily_title')}</h2>
          <p className="mt-0.5 text-xs text-text-dim">
            {t('camp.daily_opponent', {
              opponent: dailyBout.opponent.name,
              level: dailyBout.opponent.level,
            })}
          </p>
        </div>
      </div>
      <div className="flex items-center justify-between gap-4 sm:justify-end">
        <div className="text-left sm:text-right">
          <p className="text-[10px] font-medium uppercase tracking-wide text-text-dim">{t('camp.daily_streak_label')}</p>
          <p className="text-sm font-semibold tabular-nums text-text-bright">
            {t('camp.daily_streak_value', { streak: dailyBout.currentStreak, longest: dailyBout.longestStreak })}
          </p>
        </div>
        {dailyBout.qualifiedToday ? (
          <p className="max-w-[14rem] text-xs text-text-dim">{t('camp.daily_done')}</p>
        ) : (
          <button
            type="button"
            onClick={onPlay}
            disabled={pending}
            className="ui-btn-accent"
          >
            {pending ? t('camp.daily_playing') : t('camp.daily_play')}
          </button>
        )}
      </div>
    </div>
  );
}

function FeaturedSection({ bouts }: { bouts: CampFeaturedBoutDto[] }) {
  const { t } = useTranslation();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = bouts.find((bout) => bout.id === selectedId) ?? bouts[0] ?? null;

  return (
    <div className="ui-card space-y-3">
      <div>
        <h2 className="text-base font-semibold tracking-tight text-text-bright">{t('camp.featured_title')}</h2>
        <p className="mt-0.5 text-xs text-text-dim">{t('camp.featured_desc')}</p>
      </div>
      {bouts.length === 0 ? (
        <p className="text-sm text-text-dim">{t('camp.featured_empty')}</p>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            {bouts.map((bout) => (
              <button
                type="button"
                key={bout.id}
                onClick={() => setSelectedId(bout.id)}
                className={`rounded-control border px-3 py-1.5 text-left text-xs transition-colors duration-150 ${
                  selected?.id === bout.id
                    ? 'border-accent bg-surface-hover text-text-bright'
                    : 'border-border bg-surface text-text-dim hover:border-border-strong hover:text-text-bright'
                }`}
              >
                <span className="block font-semibold">{bout.campName}</span>
                <span className="block text-[11px] text-text-dim">
                  {t(campOutcomeLabelKey(bout.outcome))} {t('camp.vs_opponent', { opponent: bout.opponentName })}
                </span>
              </button>
            ))}
          </div>
          {selected && <CampBoutReport bout={selected} campName={selected.campName} />}
        </>
      )}
    </div>
  );
}

function CampHeader({ camp, onEdit }: { camp: CampDto; onEdit: () => void }) {
  const { t } = useTranslation();
  const strength = getBotDisplayedStrength(camp.level);
  const next = camp.level < MAX_BOT_LEVEL ? getBotDisplayedStrength(camp.level + 1) : null;
  const span = next ? Math.max(1, next.rating - strength.rating) : 1;
  const progress = next ? Math.min(1, Math.max(0, (camp.rating - strength.rating) / span)) : 1;
  const remaining = next ? Math.max(0, Math.round(next.rating - camp.rating)) : 0;

  return (
    <section className="border-b border-border pb-5">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="ui-eyebrow">{t('camp.eyebrow')}</p>
          <h1 className="ui-title mt-1.5 truncate font-display text-3xl tracking-tight sm:text-4xl">
            {camp.name}
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-text-dim">
            <span>{t(ARCHETYPE_NAME_KEY[camp.archetype])}</span>
            <span aria-hidden="true">·</span>
            <span>{t('camp.division_value', { division: camp.division })}</span>
            {camp.specialization && (
              <>
                <span aria-hidden="true">·</span>
                <span>{t('camp.focus_value', { specialization: t(SPECIALIZATION_NAME_KEY[camp.specialization]) })}</span>
              </>
            )}
          </div>
        </div>
        <div className="flex items-end gap-7">
          <div>
            <p className="text-[10px] font-medium uppercase tracking-wide text-text-dim">{t('camp.stats_rating')}</p>
            <p className="mt-1 font-display text-4xl font-bold leading-none tracking-tight tabular-nums text-text-bright">
              {camp.rating}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-medium uppercase tracking-wide text-text-dim">{t('camp.stats_level')}</p>
            <p className="mt-1 font-display text-4xl font-bold leading-none tracking-tight tabular-nums text-text-bright">
              {camp.level}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-5 flex items-center gap-4">
        <div className="h-0.5 flex-1 overflow-hidden rounded-full bg-surface-hover">
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-300 ease-out"
            style={{ width: `${Math.round(progress * 100)}%` }}
          />
        </div>
        <span className="shrink-0 text-xs tabular-nums text-text-dim">
          {next ? t('camp.level_progress', { points: remaining }) : t('camp.level_max')}
        </span>
      </div>

      <div className="mt-4 flex items-center justify-between gap-4">
        <dl className="flex items-baseline gap-6">
          <div className="flex items-baseline gap-2">
            <dt className="text-xs text-text-dim">{t('camp.bout_win')}</dt>
            <dd className="font-display text-lg font-semibold tabular-nums text-text-bright">{camp.wins}</dd>
          </div>
          <div className="flex items-baseline gap-2">
            <dt className="text-xs text-text-dim">{t('camp.bout_draw')}</dt>
            <dd className="font-display text-lg font-semibold tabular-nums text-text-bright">{camp.draws}</dd>
          </div>
          <div className="flex items-baseline gap-2">
            <dt className="text-xs text-text-dim">{t('camp.bout_loss')}</dt>
            <dd className="font-display text-lg font-semibold tabular-nums text-text-bright">{camp.losses}</dd>
          </div>
        </dl>
        <button
          type="button"
          onClick={onEdit}
          className="ui-btn-secondary h-8 shrink-0 px-3 text-xs"
        >
          {t('camp.edit_style')}
        </button>
      </div>
    </section>
  );
}

function BoutHistoryList({
  bouts,
  selectedBoutId,
  onSelect,
}: {
  bouts: CampBoutDto[];
  selectedBoutId: string | null;
  onSelect: (boutId: string) => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="ui-card space-y-3">
      <h2 className="text-base font-semibold tracking-tight text-text-bright">{t('camp.recent_title')}</h2>
      {bouts.length === 0 ? (
        <p className="text-sm text-text-dim">{t('camp.recent_empty')}</p>
      ) : (
        <ul className="-my-1 divide-y divide-border">
          {bouts.map((bout) => (
            <li key={bout.id}>
              <button
                type="button"
                onClick={() => onSelect(bout.id)}
                className={`flex w-full items-center justify-between gap-3 rounded-control px-2 py-2.5 text-left transition-colors duration-150 ${
                  selectedBoutId === bout.id ? 'bg-surface-hover' : 'hover:bg-surface-hover'
                }`}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <span className={`w-9 shrink-0 text-xs font-semibold ${outcomeTextTone(bout.outcome)}`}>
                    {t(campOutcomeLabelKey(bout.outcome))}
                  </span>
                  <span className="truncate text-sm text-text-bright">
                    {t('camp.vs_opponent', { opponent: bout.opponentName })}
                  </span>
                </span>
                <span className="shrink-0 font-display text-xs tabular-nums text-text-dim">
                  {formatRatingDelta(bout.ratingBefore, bout.ratingAfter)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function resolveErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

function CampIntro() {
  const { t } = useTranslation();
  return (
    <div className="mb-6">
      <p className="ui-eyebrow">{t('camp.eyebrow')}</p>
      <h1 className="ui-title mt-1.5 font-display text-3xl tracking-tight sm:text-4xl">{t('camp.title')}</h1>
      <p className="ui-body mt-2 max-w-2xl text-sm">{t('camp.desc')}</p>
    </div>
  );
}

function CampLoadingView() {
  return (
    <div className="flex justify-center py-12">
      <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

function CampErrorView() {
  const { t } = useTranslation();
  return (
    <div className="text-center py-16 rounded-card border border-danger/30 bg-danger/10 px-6">
      <p className="text-danger">{t('camp.error_generic')}</p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="ui-btn-secondary mt-4"
      >
        {t('common.retry')}
      </button>
    </div>
  );
}

function CampOnboarding({
  saving,
  onSave,
}: {
  saving: boolean;
  onSave: (profile: CampProfileInput) => void;
}) {
  return (
    <div className="space-y-4">
      <CampHowItWorks />
      <CampForm saving={saving} onSave={onSave} />
    </div>
  );
}

function CampDashboard({
  camp,
  opponents,
  bouts,
  league,
  pointLedger,
  selectedBout,
  featuredBouts,
  actionError,
  editing,
  saving,
  sparPendingLevel,
  pendingFixtureId,
  pendingBackFixtureId,
  pendingSpecialization,
  dailyPending,
  onEdit,
  onCancelEdit,
  onSave,
  onSpar,
  onPlayFixture,
  onBackFixture,
  onOpenBout,
  onSelectBout,
  onSelectSpecialization,
  onDailyBout,
}: {
  camp: CampDto;
  opponents: HouseOpponentDto[];
  bouts: CampBoutDto[];
  league: CampLeagueDto | null;
  pointLedger: CampPointLedgerEntryDto[];
  selectedBout: CampBoutDto | null;
  featuredBouts: CampFeaturedBoutDto[];
  actionError: string | null;
  editing: boolean;
  saving: boolean;
  sparPendingLevel: number | null;
  pendingFixtureId: string | null;
  pendingBackFixtureId: string | null;
  pendingSpecialization: boolean;
  dailyPending: boolean;
  onEdit: () => void;
  onCancelEdit: () => void;
  onSave: (profile: CampProfileInput) => void;
  onSpar: (opponent: HouseOpponentDto) => void;
  onPlayFixture: (fixtureId: string) => void;
  onBackFixture: (fixtureId: string, stake: number) => void;
  onOpenBout: (boutId: string) => void;
  onSelectBout: (boutId: string) => void;
  onSelectSpecialization: (specialization: CampSpecializationId | null) => void;
  onDailyBout: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="space-y-5">
      <CampHeader camp={camp} onEdit={onEdit} />

      {editing && (
        <CampForm
          initial={camp}
          saving={saving}
          onSave={onSave}
          onCancel={onCancelEdit}
        />
      )}

      {actionError && (
        <div className="rounded-control border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger" role="alert">
          {actionError}
        </div>
      )}

      <DailyBoutSection camp={camp} pending={dailyPending} onPlay={onDailyBout} />

      <SitePointsSection camp={camp} pointLedger={pointLedger} />

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="ui-card space-y-3">
          <div>
            <h2 className="text-base font-semibold tracking-tight text-text-bright">{t('camp.opponents_title')}</h2>
            <p className="mt-0.5 text-xs text-text-dim">{t('camp.opponents_desc')}</p>
          </div>
          <div className="grid gap-2">
            {opponents.map((opponent) => (
              <OpponentCard
                key={opponent.botId}
                opponent={opponent}
                pending={sparPendingLevel === opponent.level}
                onSpar={() => onSpar(opponent)}
              />
            ))}
          </div>
        </div>

        {selectedBout ? (
          <CampBoutReport bout={selectedBout} campName={camp.name} />
        ) : (
          <div className="ui-card">
            <h2 className="text-base font-semibold tracking-tight text-text-bright">{t('camp.report_title')}</h2>
            <p className="mt-2 text-sm text-text-dim">{t('camp.recent_empty')}</p>
          </div>
        )}
      </div>

      <TrainingSection camp={camp} pending={pendingSpecialization} onSelect={onSelectSpecialization} />

      {league && (
        <LeagueSection
          league={league}
          campId={camp.id}
          sitePoints={camp.sitePoints}
          pendingFixtureId={pendingFixtureId}
          pendingBackFixtureId={pendingBackFixtureId}
          onPlay={onPlayFixture}
          onOpenBout={onOpenBout}
          onBack={onBackFixture}
        />
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <BoutHistoryList bouts={bouts} selectedBoutId={selectedBout?.id ?? null} onSelect={onSelectBout} />
        <FeaturedSection bouts={featuredBouts} />
      </div>
    </div>
  );
}

export default function CampPage() {
  const { t } = useTranslation();
  const { data, isLoading, isError } = useCampQuery();
  const saveCamp = useSaveCampMutation();
  const playBout = useCampBoutMutation();
  const playFixture = usePlayFixtureMutation();
  const backFixture = useBackFixtureMutation();
  const setSpecialization = useSetSpecializationMutation();
  const dailyBout = useDailyBoutMutation();
  const featured = useFeaturedBoutsQuery();
  const [editing, setEditing] = useState(false);
  const [selectedBoutId, setSelectedBoutId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const camp = data?.camp ?? null;
  const opponents = data?.opponents ?? [];
  const bouts = data?.bouts ?? [];
  const league = data?.league ?? null;
  const pointLedger = data?.pointLedger ?? [];
  const featuredBouts = featured.data?.bouts ?? [];
  const selectedBout = bouts.find((bout) => bout.id === selectedBoutId) ?? bouts[0] ?? null;
  const pendingFixtureId = playFixture.isPending ? playFixture.variables ?? null : null;
  const pendingBackFixtureId = backFixture.isPending ? backFixture.variables?.fixtureId ?? null : null;
  const sparPendingLevel = playBout.isPending ? playBout.variables ?? null : null;

  const failWith = (error: unknown) => {
    setActionError(resolveErrorMessage(error, t('camp.error_generic')));
  };

  const handleSave = (profile: CampProfileInput) => {
    setActionError(null);
    saveCamp.mutate(profile, { onSuccess: () => setEditing(false), onError: failWith });
  };

  const handleSpar = (opponent: HouseOpponentDto) => {
    setActionError(null);
    playBout.mutate(opponent.level, {
      onSuccess: (result) => setSelectedBoutId(result.bout.id),
      onError: failWith,
    });
  };

  const handlePlayFixture = (fixtureId: string) => {
    setActionError(null);
    playFixture.mutate(fixtureId, {
      onSuccess: (result) => setSelectedBoutId(result.bout.id),
      onError: failWith,
    });
  };

  const handleBackFixture = (fixtureId: string, stake: number) => {
    setActionError(null);
    backFixture.mutate({ fixtureId, stake }, { onError: failWith });
  };

  const openBout = (boutId: string) => {
    setSelectedBoutId(boutId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectSpecialization = (specialization: CampSpecializationId | null) => {
    setActionError(null);
    setSpecialization.mutate(specialization, { onError: failWith });
  };

  const handleDailyBout = () => {
    setActionError(null);
    dailyBout.mutate(undefined, {
      onSuccess: (result) => setSelectedBoutId(result.bout.id),
      onError: failWith,
    });
  };

  let content: ReactNode;
  if (isLoading) {
    content = <CampLoadingView />;
  } else if (isError) {
    content = <CampErrorView />;
  } else if (!camp) {
    content = (
      <>
        <CampIntro />
        <CampOnboarding saving={saveCamp.isPending} onSave={handleSave} />
      </>
    );
  } else {
    content = (
      <CampDashboard
        camp={camp}
        opponents={opponents}
        bouts={bouts}
        league={league}
        pointLedger={pointLedger}
        selectedBout={selectedBout}
        featuredBouts={featuredBouts}
        actionError={actionError}
        editing={editing}
        saving={saveCamp.isPending}
        sparPendingLevel={sparPendingLevel}
        pendingFixtureId={pendingFixtureId}
        pendingBackFixtureId={pendingBackFixtureId}
        pendingSpecialization={setSpecialization.isPending}
        dailyPending={dailyBout.isPending}
        onEdit={() => setEditing(true)}
        onCancelEdit={() => setEditing(false)}
        onSave={handleSave}
        onSpar={handleSpar}
        onPlayFixture={handlePlayFixture}
        onBackFixture={handleBackFixture}
        onOpenBout={openBout}
        onSelectBout={setSelectedBoutId}
        onSelectSpecialization={handleSelectSpecialization}
        onDailyBout={handleDailyBout}
      />
    );
  }

  return (
    <div className="min-h-screen bg-surface flex flex-col">
      <Header active="camp" subtitle={t('camp.title')} />
      <main id="main-content" className="flex-1 max-w-5xl mx-auto px-4 sm:px-6 py-5 sm:py-7 w-full">
        {content}
      </main>
    </div>
  );
}
