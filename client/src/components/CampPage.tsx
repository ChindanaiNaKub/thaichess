import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import Header from './Header';
import CampBoutReport from './CampBoutReport';
import { useTranslation } from '../lib/i18n';
import {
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
  type CampLeagueDto,
  type CampProfileInput,
  type HouseOpponentDto,
} from '../queries/camp';
import { campProfileRoute } from '../lib/routes';
import {
  ARCHETYPE_ACCENT,
  ARCHETYPE_NAME_KEY,
  ARCHETYPE_TAGLINE_KEY,
  SPECIALIZATION_ACCENT,
  SPECIALIZATION_DESC_KEY,
  SPECIALIZATION_NAME_KEY,
  SPECIALIZATION_TRADEOFF_KEY,
  campOutcomeLabelKey,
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

const CAMP_HOW_STEPS = [
  { titleKey: 'camp.how_step1_title', descKey: 'camp.how_step1_desc' },
  { titleKey: 'camp.how_step2_title', descKey: 'camp.how_step2_desc' },
  { titleKey: 'camp.how_step3_title', descKey: 'camp.how_step3_desc' },
];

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
    <form onSubmit={handleSubmit} className="rounded-card border border-border bg-surface-alt/80 p-4 sm:p-6 space-y-5">
      <div>
        <label htmlFor="camp-name" className="block text-sm font-semibold text-text-bright mb-2">
          {t('camp.name_label')}
        </label>
        <input
          id="camp-name"
          type="text"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={24}
          placeholder={t('camp.name_placeholder')}
          className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-text-bright placeholder:text-text-dim/70 focus:border-primary focus:outline-none"
        />
      </div>

      <div>
        <span className="block text-sm font-semibold text-text-bright mb-2">{t('camp.archetype_label')}</span>
        <div className="grid gap-2 sm:grid-cols-2">
          {CAMP_ARCHETYPES.map((definition) => {
            const selected = definition.id === archetype;
            return (
              <button
                type="button"
                key={definition.id}
                onClick={() => selectArchetype(definition.id)}
                className={`rounded-lg border px-3 py-3 text-left transition-colors ${
                  selected
                    ? ARCHETYPE_ACCENT[definition.id]
                    : 'border-border bg-surface text-text-dim hover:border-primary/30 hover:text-text-bright'
                }`}
                aria-pressed={selected}
              >
                <span className="block text-sm font-bold">{t(ARCHETYPE_NAME_KEY[definition.id])}</span>
                <span className="mt-1 block text-xs opacity-80">{t(ARCHETYPE_TAGLINE_KEY[definition.id])}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-4">
        {([
          ['aggression', 'camp.slider_aggression'],
          ['caution', 'camp.slider_caution'],
          ['trickiness', 'camp.slider_trickiness'],
        ] as const).map(([key, labelKey]) => (
          <div key={key}>
            <div className="flex items-center justify-between text-sm">
              <label htmlFor={`camp-${key}`} className="font-semibold text-text-bright">
                {t(labelKey)}
              </label>
              <span className="font-mono text-xs text-text-dim">{formatStyleValue(style[key])}</span>
            </div>
            <input
              id={`camp-${key}`}
              type="range"
              min={0}
              max={2}
              step={0.05}
              value={style[key]}
              onChange={(event) => setStyle((previous) => ({ ...previous, [key]: Number(event.target.value) }))}
              className="mt-2 w-full accent-primary"
            />
          </div>
        ))}
      </div>

      {error && (
        <p className="text-sm text-danger" role="alert">{error}</p>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 rounded-lg bg-primary text-white text-sm font-semibold hover:bg-primary-light transition-colors disabled:opacity-60"
        >
          {saving ? t('camp.saving') : initial ? t('camp.save') : t('camp.create')}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2.5 rounded-lg border border-border bg-surface text-sm font-semibold text-text-bright hover:bg-surface-hover transition-colors"
          >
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
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface px-3 py-2.5">
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-text-bright">{opponent.name}</p>
        <p className="text-xs text-text-dim">
          {t('camp.opponent_meta', { level: opponent.level, rating: opponent.rating })}
        </p>
      </div>
      <button
        type="button"
        onClick={onSpar}
        disabled={pending}
        className="shrink-0 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary-light transition-colors disabled:opacity-60"
      >
        {pending ? t('camp.sparring') : t('camp.spar')}
      </button>
    </div>
  );
}

function LeagueSection({
  league,
  pendingFixtureId,
  onPlay,
  onOpenBout,
}: {
  league: CampLeagueDto;
  pendingFixtureId: string | null;
  onPlay: (fixtureId: string) => void;
  onOpenBout: (boutId: string) => void;
}) {
  const { t } = useTranslation();
  const playDisabled = pendingFixtureId !== null;

  return (
    <div className="rounded-card border border-border bg-surface-alt/80 p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-text-bright">{t('camp.league_title')}</h2>
          <p className="text-xs text-text-dim mt-1">
            {t('camp.league_meta', { week: league.weekKey, division: league.division })}
          </p>
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-text-dim">{t('camp.league_fixtures')}</p>
        {league.fixtures.map((fixture) => (
          <div key={fixture.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface px-3 py-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="truncate text-sm font-semibold text-text-bright">{fixture.opponentName}</p>
                {fixture.opponentCampId && (
                  <Link
                    to={campProfileRoute(fixture.opponentCampId)}
                    className="text-[11px] font-semibold text-primary-light hover:underline"
                  >
                    {t('camp.scout')}
                  </Link>
                )}
              </div>
              <p className="text-xs text-text-dim">
                {t('camp.opponent_meta', { level: fixture.opponentLevel, rating: fixture.opponentRating })}
              </p>
            </div>
            {fixture.status === 'played' ? (
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-text-bright">
                  {fixture.outcome === 'win' ? t('camp.bout_win') : fixture.outcome === 'loss' ? t('camp.bout_loss') : t('camp.bout_draw')}
                </span>
                {fixture.boutId && (
                  <button
                    type="button"
                    onClick={() => onOpenBout(fixture.boutId ?? '')}
                    className="rounded-lg border border-border bg-surface-alt px-3 py-1.5 text-xs font-semibold text-text-bright hover:bg-surface-hover"
                  >
                    {t('camp.view_report')}
                  </button>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onPlay(fixture.id)}
                disabled={playDisabled}
                className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary-light transition-colors disabled:opacity-60"
              >
                {pendingFixtureId === fixture.id ? t('camp.sparring') : t('camp.play_fixture')}
              </button>
            )}
          </div>
        ))}
      </div>

      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-text-dim">{t('camp.league_standings')}</p>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-text-dim">
              <tr className="border-b border-border">
                <th className="py-1.5 pr-2 font-semibold">#</th>
                <th className="py-1.5 pr-2 font-semibold">{t('camp.league_camp')}</th>
                <th className="py-1.5 pr-2 text-center font-semibold">{t('camp.league_played')}</th>
                <th className="py-1.5 pr-2 text-center font-semibold">{t('camp.league_record')}</th>
                <th className="py-1.5 text-right font-semibold">{t('camp.league_points')}</th>
              </tr>
            </thead>
            <tbody>
              {league.standings.map((row) => (
                <tr key={row.campId} className="border-b border-border/60 last:border-b-0">
                  <td className="py-1.5 pr-2 text-text-dim">{row.rank}</td>
                  <td className="py-1.5 pr-2">
                    <Link to={campProfileRoute(row.campId)} className="font-semibold text-text-bright hover:text-primary-light">
                      {row.name}
                    </Link>
                  </td>
                  <td className="py-1.5 pr-2 text-center text-text-dim">{row.played}</td>
                  <td className="py-1.5 pr-2 text-center text-text-dim">{row.wins}-{row.losses}-{row.draws}</td>
                  <td className="py-1.5 text-right font-bold text-text-bright">{row.points}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function CampHowItWorks() {
  const { t } = useTranslation();
  return (
    <div className="rounded-card border border-border bg-surface-alt/80 p-4 sm:p-5">
      <h2 className="text-base font-bold text-text-bright">{t('camp.how_title')}</h2>
      <ol className="mt-3 grid gap-2 sm:grid-cols-3">
        {CAMP_HOW_STEPS.map((step, index) => (
          <li key={step.titleKey} className="rounded-lg border border-border bg-surface px-3 py-2.5">
            <span className="flex h-6 w-6 items-center justify-center rounded-md border border-border bg-surface-alt font-display text-[11px] font-bold text-text-bright">
              {String(index + 1).padStart(2, '0')}
            </span>
            <span className="mt-2 block text-sm font-semibold text-text-bright">{t(step.titleKey)}</span>
            <span className="mt-0.5 block text-xs leading-5 text-text-dim">{t(step.descKey)}</span>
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
  return (
    <div className="rounded-card border border-border bg-surface-alt/80 p-4 sm:p-5 space-y-3">
      <div>
        <h2 className="text-base font-bold text-text-bright">{t('camp.training_title')}</h2>
        <p className="mt-1 text-xs text-text-dim">
          {t('camp.training_meta', { points: camp.trainingPoints })}
        </p>
        <p className="mt-1 text-xs text-text-dim">
          {camp.nextUnlock
            ? t('camp.training_next_unlock', {
              name: t(SPECIALIZATION_NAME_KEY[camp.nextUnlock.id]),
              points: camp.nextUnlock.pointsNeeded,
            })
            : t('camp.training_all_unlocked')}
        </p>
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
              className={`rounded-lg border px-3 py-3 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                active
                  ? SPECIALIZATION_ACCENT[definition.id]
                  : 'border-border bg-surface text-text-dim hover:border-primary/30 hover:text-text-bright'
              }`}
            >
              <span className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold">{t(SPECIALIZATION_NAME_KEY[definition.id])}</span>
                <span className="text-[10px] font-semibold uppercase tracking-wide">
                  {active
                    ? t('camp.training_active')
                    : unlocked
                      ? t('camp.training_available')
                      : t('camp.training_locked', { cost: definition.unlockCost })}
                </span>
              </span>
              <span className="mt-1 block text-xs opacity-80">{t(SPECIALIZATION_DESC_KEY[definition.id])}</span>
              <span className="mt-1.5 block text-[11px] leading-4 opacity-75">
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
          className="rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-text-bright hover:bg-surface-hover transition-colors disabled:opacity-60"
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
  return (
    <div className="rounded-card border border-border bg-surface-alt/80 p-4 sm:p-5 space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-text-bright">{t('camp.daily_title')}</h2>
          <p className="mt-1 text-xs text-text-dim">
            {t('camp.daily_opponent', {
              opponent: dailyBout.opponent.name,
              level: dailyBout.opponent.level,
            })}
          </p>
        </div>
        <div className="text-right">
          <p className="text-[11px] uppercase tracking-wide text-text-dim">{t('camp.daily_streak_label')}</p>
          <p className="text-sm font-bold text-text-bright">
            {t('camp.daily_streak_value', { streak: dailyBout.currentStreak, longest: dailyBout.longestStreak })}
          </p>
        </div>
      </div>
      {dailyBout.qualifiedToday ? (
        <p className="rounded-lg border border-primary/30 bg-primary/10 px-3 py-2 text-xs font-semibold text-primary-light">
          {t('camp.daily_done')}
        </p>
      ) : (
        <button
          type="button"
          onClick={onPlay}
          disabled={pending}
          className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white hover:bg-primary-light transition-colors disabled:opacity-60"
        >
          {pending ? t('camp.daily_playing') : t('camp.daily_play')}
        </button>
      )}
    </div>
  );
}

function FeaturedSection({ bouts }: { bouts: CampFeaturedBoutDto[] }) {
  const { t } = useTranslation();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = bouts.find((bout) => bout.id === selectedId) ?? bouts[0] ?? null;

  return (
    <div className="rounded-card border border-border bg-surface-alt/80 p-4 sm:p-5 space-y-3">
      <div>
        <h2 className="text-base font-bold text-text-bright">{t('camp.featured_title')}</h2>
        <p className="mt-1 text-xs text-text-dim">{t('camp.featured_desc')}</p>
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
                className={`rounded-lg border px-3 py-1.5 text-left text-xs transition-colors ${
                  selected?.id === bout.id
                    ? 'border-primary/40 bg-primary/10 text-text-bright'
                    : 'border-border bg-surface text-text-dim hover:bg-surface-hover hover:text-text-bright'
                }`}
              >
                <span className="block font-semibold">{bout.campName}</span>
                <span className="block text-[11px] opacity-80">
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

function CampStatusCard({ camp, onEdit }: { camp: CampDto; onEdit: () => void }) {
  const { t } = useTranslation();
  return (
    <div className="rounded-card border border-border bg-surface-alt/80 p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-bold text-text-bright truncate">{camp.name}</h2>
        <span className={`shrink-0 px-2 py-0.5 rounded-full border text-[11px] font-bold ${ARCHETYPE_ACCENT[camp.archetype]}`}>
          {t(ARCHETYPE_NAME_KEY[camp.archetype])}
        </span>
      </div>
      <div className="grid grid-cols-3 gap-2 text-center">
        <div>
          <p className="text-[11px] uppercase tracking-wide text-text-dim">{t('camp.stats_rating')}</p>
          <p className="text-sm font-bold text-text-bright">{camp.rating}</p>
        </div>
        <div>
          <p className="text-[11px] uppercase tracking-wide text-text-dim">{t('camp.stats_level')}</p>
          <p className="text-sm font-bold text-text-bright">{camp.level}</p>
        </div>
        <div>
          <p className="text-[11px] uppercase tracking-wide text-text-dim">{t('camp.stats_record')}</p>
          <p className="text-sm font-bold text-text-bright">
            {t('camp.record_value', { wins: camp.wins, losses: camp.losses, draws: camp.draws })}
          </p>
        </div>
      </div>
      <p className="text-xs text-text-dim">
        {t('camp.division_value', { division: camp.division })}
      </p>
      {camp.specialization && (
        <p className="text-xs text-text-dim">
          {t('camp.focus_value', { specialization: t(SPECIALIZATION_NAME_KEY[camp.specialization]) })}
        </p>
      )}
      <div className="pt-2 border-t border-border">
        <p className="text-xs font-semibold text-text-bright mb-1">{t('camp.style_title')}</p>
        <p className="text-xs text-text-dim">
          {t('camp.style_summary', {
            aggression: formatStyleValue(camp.style.aggression),
            caution: formatStyleValue(camp.style.caution),
            trickiness: formatStyleValue(camp.style.trickiness),
          })}
        </p>
      </div>
      <button
        type="button"
        onClick={onEdit}
        className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs font-semibold text-text-bright hover:bg-surface-hover transition-colors"
      >
        {t('camp.edit_style')}
      </button>
    </div>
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
    <div className="rounded-card border border-border bg-surface-alt/80 p-4 sm:p-5 space-y-2">
      <h2 className="text-base font-bold text-text-bright">{t('camp.recent_title')}</h2>
      {bouts.length === 0 ? (
        <p className="text-sm text-text-dim">{t('camp.recent_empty')}</p>
      ) : (
        <ul className="space-y-1.5">
          {bouts.map((bout) => (
            <li key={bout.id}>
              <button
                type="button"
                onClick={() => onSelect(bout.id)}
                className={`flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-sm transition-colors ${
                  selectedBoutId === bout.id
                    ? 'border-primary/40 bg-primary/10'
                    : 'border-border bg-surface hover:bg-surface-hover'
                }`}
              >
                <span className="truncate text-text-bright">
                  <span className="font-semibold">{t(campOutcomeLabelKey(bout.outcome))}</span>
                  {' '}{t('camp.vs_opponent', { opponent: bout.opponentName })}
                </span>
                <span className="shrink-0 text-xs text-text-dim">
                  {`${bout.ratingBefore} → ${bout.ratingAfter}`}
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
    <div className="rounded-card border border-border bg-surface-alt/80 px-4 py-4 sm:px-5 sm:py-5 mb-6">
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-primary-light">{t('camp.eyebrow')}</p>
      <h1 className="text-2xl sm:text-3xl font-bold text-text-bright mt-2">{t('camp.title')}</h1>
      <p className="text-sm text-text-dim mt-2 max-w-2xl">{t('camp.desc')}</p>
    </div>
  );
}

function CampLoadingView() {
  return (
    <div className="flex justify-center py-12">
      <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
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
        className="mt-4 px-4 py-2 bg-primary text-white rounded-lg"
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
  selectedBout,
  featuredBouts,
  actionError,
  editing,
  saving,
  sparPendingLevel,
  pendingFixtureId,
  pendingSpecialization,
  dailyPending,
  onEdit,
  onCancelEdit,
  onSave,
  onSpar,
  onPlayFixture,
  onOpenBout,
  onSelectBout,
  onSelectSpecialization,
  onDailyBout,
}: {
  camp: CampDto;
  opponents: HouseOpponentDto[];
  bouts: CampBoutDto[];
  league: CampLeagueDto | null;
  selectedBout: CampBoutDto | null;
  featuredBouts: CampFeaturedBoutDto[];
  actionError: string | null;
  editing: boolean;
  saving: boolean;
  sparPendingLevel: number | null;
  pendingFixtureId: string | null;
  pendingSpecialization: boolean;
  dailyPending: boolean;
  onEdit: () => void;
  onCancelEdit: () => void;
  onSave: (profile: CampProfileInput) => void;
  onSpar: (opponent: HouseOpponentDto) => void;
  onPlayFixture: (fixtureId: string) => void;
  onOpenBout: (boutId: string) => void;
  onSelectBout: (boutId: string) => void;
  onSelectSpecialization: (specialization: CampSpecializationId | null) => void;
  onDailyBout: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,260px)_minmax(0,1fr)]">
      <div className="space-y-4">
        <CampStatusCard camp={camp} onEdit={onEdit} />
        {editing && (
          <CampForm
            initial={camp}
            saving={saving}
            onSave={onSave}
            onCancel={onCancelEdit}
          />
        )}
      </div>

      <div className="space-y-4">
        {actionError && (
          <div className="rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger" role="alert">
            {actionError}
          </div>
        )}

        {selectedBout && (
          <CampBoutReport bout={selectedBout} campName={camp.name} />
        )}

        <DailyBoutSection camp={camp} pending={dailyPending} onPlay={onDailyBout} />

        <TrainingSection camp={camp} pending={pendingSpecialization} onSelect={onSelectSpecialization} />

        {league && (
          <LeagueSection
            league={league}
            pendingFixtureId={pendingFixtureId}
            onPlay={onPlayFixture}
            onOpenBout={onOpenBout}
          />
        )}

        <div className="rounded-card border border-border bg-surface-alt/80 p-4 sm:p-5 space-y-3">
          <div>
            <h2 className="text-base font-bold text-text-bright">{t('camp.opponents_title')}</h2>
            <p className="text-xs text-text-dim mt-1">{t('camp.opponents_desc')}</p>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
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

        <FeaturedSection bouts={featuredBouts} />

        <BoutHistoryList bouts={bouts} selectedBoutId={selectedBout?.id ?? null} onSelect={onSelectBout} />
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
  const featuredBouts = featured.data?.bouts ?? [];
  const selectedBout = bouts.find((bout) => bout.id === selectedBoutId) ?? bouts[0] ?? null;
  const pendingFixtureId = playFixture.isPending ? playFixture.variables ?? null : null;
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
    content = <CampOnboarding saving={saveCamp.isPending} onSave={handleSave} />;
  } else {
    content = (
      <CampDashboard
        camp={camp}
        opponents={opponents}
        bouts={bouts}
        league={league}
        selectedBout={selectedBout}
        featuredBouts={featuredBouts}
        actionError={actionError}
        editing={editing}
        saving={saveCamp.isPending}
        sparPendingLevel={sparPendingLevel}
        pendingFixtureId={pendingFixtureId}
        pendingSpecialization={setSpecialization.isPending}
        dailyPending={dailyBout.isPending}
        onEdit={() => setEditing(true)}
        onCancelEdit={() => setEditing(false)}
        onSave={handleSave}
        onSpar={handleSpar}
        onPlayFixture={handlePlayFixture}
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
      <main id="main-content" className="flex-1 max-w-5xl mx-auto px-4 sm:px-6 py-4 sm:py-6 w-full">
        <CampIntro />
        {content}
      </main>
    </div>
  );
}
