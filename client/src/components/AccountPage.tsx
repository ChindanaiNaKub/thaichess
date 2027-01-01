import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { USERNAME_CHANGE_COOLDOWN_SECONDS } from '@shared/authLimits';
import { PUZZLES } from '@shared/puzzlesRuntime';
import Header from './Header';
import { useAuth, type ApiError } from '../lib/auth';
import { authClient } from '../lib/authClient';
import { useTranslation } from '../lib/i18n';
import { AccountSecondaryAction } from './AccountSecondaryAction';
import { DeleteAccountSection } from './DeleteAccountSection';
import MyStudiesSection from './MyStudiesSection';
import DailyStreakSetting from './DailyStreakSetting';
import AwardsSection from './AwardsSection';
import StreakReminderSetting from './StreakReminderSetting';
import { usePuzzleProgressSummary } from '../lib/puzzleProgress';
import { playerRoute, puzzleRoute, routes } from '../lib/routes';
import { getPublicPuzzleTitle } from './PuzzleShared';
import PlayerAvatar from './PlayerAvatar';
import { AvatarImageError, createAvatarBlob } from '../lib/avatarImage';

const ACCOUNT_SECTION_IDS = ['profile', 'training', 'awards', 'preferences', 'security'] as const;
type AccountSectionId = (typeof ACCOUNT_SECTION_IDS)[number];

const PUZZLE_UUID_SUFFIX = /\s*\([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\)$/i;

const puzzleActivityDateFormatters = {
  th: new Intl.DateTimeFormat('th-TH', { month: 'short', day: 'numeric' }),
  en: new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }),
} as const;

const sessionDateFormatters = {
  th: new Intl.DateTimeFormat('th-TH', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }),
  en: new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }),
} as const;

const usernameCooldownDateFormatters = {
  th: new Intl.DateTimeFormat('th-TH', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }),
  en: new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }),
} as const;

const joinedDateFormatters = {
  th: new Intl.DateTimeFormat('th-TH', { month: 'long', year: 'numeric' }),
  en: new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }),
} as const;

function formatPuzzleTitle(title: string): string {
  return getPublicPuzzleTitle(title).replace(PUZZLE_UUID_SUFFIX, '');
}

function formatPuzzleActivityDate(timestamp: number, lang: string): string {
  return (lang === 'th' ? puzzleActivityDateFormatters.th : puzzleActivityDateFormatters.en)
    .format(new Date(timestamp * 1000));
}

function formatSessionDate(value: string | Date, lang: string): string {
  const date = value instanceof Date ? value : new Date(value);
  return (lang === 'th' ? sessionDateFormatters.th : sessionDateFormatters.en).format(date);
}

function formatUsernameCooldownDate(timestamp: number, lang: string): string {
  return (lang === 'th' ? usernameCooldownDateFormatters.th : usernameCooldownDateFormatters.en)
    .format(new Date(timestamp * 1000));
}

function formatJoinedDate(timestamp: number, lang: string): string {
  return (lang === 'th' ? joinedDateFormatters.th : joinedDateFormatters.en)
    .format(new Date(timestamp * 1000));
}

function getProfileErrorMessage(error: unknown, t: (key: string, params?: Record<string, string | number>) => string, lang: string) {
  const apiError = error as Partial<ApiError>;

  if (apiError.code === 'USERNAME_CHANGE_COOLDOWN' && typeof apiError.nextAllowedAt === 'number') {
    return t('account.username_cooldown_until', {
      date: formatUsernameCooldownDate(apiError.nextAllowedAt, lang),
    });
  }

  if (typeof apiError.status === 'number' && apiError.status >= 500) {
    return t('account.profile_server_error');
  }

  return t('account.update_failed');
}

function StatTile({
  label,
  value,
  tone = 'text-text-bright',
  className = '',
}: {
  label: string;
  value: string | number;
  tone?: string;
  className?: string;
}) {
  return (
    <div className={`bg-surface-alt px-4 py-4 sm:px-5 ${className}`}>
      <div className="text-micro font-semibold text-text-dim">{label}</div>
      <div className={`mt-1 font-display text-2xl font-bold tabular-nums tracking-tight ${tone}`}>{value}</div>
    </div>
  );
}

export default function AccountPage() {
  return useAccountPageScreen();
}

function useAccountPageScreen() {
  const navigate = useNavigate();
  const { user, loading, authError, logout, refreshUser, updateProfile, updateAvatar, removeAvatar } = useAuth();
  const { t, lang } = useTranslation();
  const betterAuthSession = authClient.useSession();
  const puzzleProgress = usePuzzleProgressSummary();
  const continuePuzzle = puzzleProgress.continuePuzzle;
  const [username, setUsername] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [avatarError, setAvatarError] = useState('');
  const [avatarNotice, setAvatarNotice] = useState('');
  const [failedAvatarUrl, setFailedAvatarUrl] = useState<string | null>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const [adminSetupUri, setAdminSetupUri] = useState('');
  const [adminSetupCode, setAdminSetupCode] = useState('');
  const [pendingAdminBackupCodes, setPendingAdminBackupCodes] = useState<string[]>([]);
  const [revealedAdminBackupCodes, setRevealedAdminBackupCodes] = useState<string[]>([]);
  const [adminSecurityError, setAdminSecurityError] = useState('');
  const [adminSecurityMessage, setAdminSecurityMessage] = useState('');
  const [adminEnabling, setAdminEnabling] = useState(false);
  const [adminVerifying, setAdminVerifying] = useState(false);
  const [sessions, setSessions] = useState<Array<{
    token: string;
    userAgent?: string | null;
    ipAddress?: string | null;
    createdAt: string | Date;
    expiresAt: string | Date;
  }>>([]);
  const [sessionsLoaded, setSessionsLoaded] = useState(false);
  const [sessionsLoading, setSessionsLoading] = useState(false);
  const [sessionsError, setSessionsError] = useState('');
  const [showHistory, setShowHistory] = useState(false);
  const [showSecurity, setShowSecurity] = useState(false);
  const [showAdminMfa, setShowAdminMfa] = useState(false);
  const [showAccountDetails, setShowAccountDetails] = useState(false);
  const [activeSection, setActiveSection] = useState<AccountSectionId>('profile');

  const underStress = Boolean(user) && (user?.fair_play_status === 'restricted' || Boolean(authError));
  const showDetails = Boolean(user) && (!underStress || showAccountDetails);

  useEffect(() => {
    if (user?.username) {
      setUsername(user.username);
    }
  }, [user?.username]);

  useEffect(() => {
    if (!loading && !user && !authError) {
      void navigate('/login', { replace: true });
    }
  }, [authError, loading, navigate, user]);

  useEffect(() => {
    if (!showDetails || typeof IntersectionObserver === 'undefined') return;
    const sections = ACCOUNT_SECTION_IDS
      .map((id) => document.getElementById(`account-${id}`))
      .filter((element): element is HTMLElement => element !== null);
    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length === 0) return;
        const id = visible[0].target.id.replace('account-', '') as AccountSectionId;
        setActiveSection(id);
      },
      { rootMargin: '-15% 0px -70% 0px' },
    );
    for (const section of sections) {
      observer.observe(section);
    }
    return () => observer.disconnect();
  }, [showDetails]);

  const normalizedUsername = username.trim();
  const currentUsername = user?.username?.trim() ?? '';
  const nowSeconds = Math.floor(Date.now() / 1000);
  const usernameCooldownEndsAt = user?.username_updated_at && currentUsername
    ? user.username_updated_at + USERNAME_CHANGE_COOLDOWN_SECONDS
    : null;
  const usernameCooldownActive = Boolean(
    usernameCooldownEndsAt
    && nowSeconds < usernameCooldownEndsAt
    && normalizedUsername !== currentUsername,
  );
  const usernameCooldownMessage = usernameCooldownEndsAt && nowSeconds < usernameCooldownEndsAt
    ? t('account.username_cooldown_until', {
      date: formatUsernameCooldownDate(usernameCooldownEndsAt, lang),
    })
    : '';

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    setError('');

    try {
      if (usernameCooldownActive) {
        setError(usernameCooldownMessage);
        return;
      }
      await updateProfile(username);
      setMessage(t('account.profile_updated'));
    } catch (err) {
      setError(getProfileErrorMessage(err, t, lang));
    } finally {
      setSaving(false);
    }
  }

  async function handleAvatarSelect(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setAvatarBusy(true);
    setAvatarError('');
    setAvatarNotice('');

    try {
      const blob = await createAvatarBlob(file);
      await updateAvatar(blob);
      setFailedAvatarUrl(null);
      setAvatarNotice(t('account.avatar_updated'));
    } catch (err) {
      if (err instanceof AvatarImageError) {
        const errorKey = {
          type: 'account.avatar_error_type',
          size: 'account.avatar_error_size',
          decode: 'account.avatar_error_decode',
          encode: 'account.avatar_error_failed',
        } as const;
        setAvatarError(t(errorKey[err.code]));
      } else {
        setAvatarError(t('account.avatar_error_failed'));
      }
    } finally {
      setAvatarBusy(false);
    }
  }

  async function handleAvatarRemove() {
    setAvatarBusy(true);
    setAvatarError('');
    setAvatarNotice('');

    try {
      await removeAvatar();
      setFailedAvatarUrl(null);
      setAvatarNotice(t('account.avatar_removed'));
    } catch {
      setAvatarError(t('account.avatar_error_failed'));
    } finally {
      setAvatarBusy(false);
    }
  }

  async function handleSignOut() {
    await logout();
    void navigate(routes.home, { replace: true });
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center text-text-dim">
        {t('common.loading')}
      </div>
    );
  }

  if (!user && authError) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center px-6 text-center">
        <div className="max-w-md">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-primary-light">
            {t('auth.session_check_title')}
          </p>
          <h1 className="mt-3 text-2xl font-bold text-text-bright">
            {t('auth.session_check_failed')}
          </h1>
          <p className="mt-3 text-sm leading-6 text-text">
            {t('auth.session_check_desc')}
          </p>
          <button
            type="button"
            onClick={() => { void refreshUser(); }}
            className="button-accent-contrast mt-6 px-5 py-3 text-sm font-bold"
          >
            {t('common.retry')}
          </button>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center text-text-dim">
        {t('common.loading')}
      </div>
    );
  }

  const displayName = user.username || user.name || user.email.split('@')[0];
  const avatarSrc = user.image && failedAvatarUrl !== user.image ? user.image : null;
  const adminMfaEnabled = user.twoFactorEnabled || revealedAdminBackupCodes.length > 0;
  const currentSessionToken = betterAuthSession.data?.session.token ?? null;
  const puzzleTotal = puzzleProgress.totalCount || PUZZLES.length;
  const puzzlePercent = Math.min(100, Math.max(0, puzzleProgress.percentComplete));
  const joinedDate = formatJoinedDate(user.created_at, lang);
  const accountSectionLinks: Array<{ id: AccountSectionId; label: string }> = [
    { id: 'profile', label: t('account.nav_profile') },
    { id: 'training', label: t('account.nav_training') },
    { id: 'awards', label: t('account.nav_awards') },
    { id: 'preferences', label: t('account.nav_preferences') },
    { id: 'security', label: t('account.nav_security') },
  ];

  async function handleAdminMfaSetup() {
    setAdminEnabling(true);
    setAdminSecurityError('');
    setAdminSecurityMessage('');

    try {
      const response = await authClient.twoFactor.enable({ issuer: 'ThaiChess' });
      if (response.error) {
        throw response.error;
      }

      const setup = response.data;
      if (setup?.method !== 'totp') {
        throw new Error('Expected TOTP setup details.');
      }

      setAdminSetupUri(setup.totpURI);
      setPendingAdminBackupCodes(setup.backupCodes);
      setAdminSecurityMessage(t('account.admin_security_setup_started'));
    } catch {
      setAdminSecurityError(t('account.admin_security_setup_failed'));
    } finally {
      setAdminEnabling(false);
    }
  }

  async function handleAdminMfaVerify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAdminVerifying(true);
    setAdminSecurityError('');
    setAdminSecurityMessage('');

    try {
      const response = await authClient.twoFactor.verifyTotp({ code: adminSetupCode });
      if (response.error) {
        throw response.error;
      }

      await refreshUser();
      setRevealedAdminBackupCodes(pendingAdminBackupCodes);
      setPendingAdminBackupCodes([]);
      setAdminSetupUri('');
      setAdminSecurityMessage(t('account.admin_security_enabled_msg'));
      setAdminSetupCode('');
    } catch {
      setAdminSecurityError(t('account.admin_security_verify_failed'));
    } finally {
      setAdminVerifying(false);
    }
  }

  async function handleLoadSessions() {
    setSessionsLoading(true);
    setSessionsError('');

    try {
      const response = await authClient.listSessions();
      if (response.error) {
        throw response.error;
      }

      setSessions(response.data ?? []);
      setSessionsLoaded(true);
    } catch {
      setSessionsError(t('account.sessions_load_failed'));
    } finally {
      setSessionsLoading(false);
    }
  }

  async function handleRevokeSession(token: string) {
    setSessionsError('');

    try {
      const response = await authClient.revokeSession({ token });
      if (response.error) {
        throw response.error;
      }

      setSessions((current) => current.filter((session) => session.token !== token));
    } catch {
      setSessionsError(t('account.session_revoke_failed'));
    }
  }

  async function handleRevokeOtherSessions() {
    setSessionsError('');

    try {
      const response = await authClient.revokeOtherSessions();
      if (response.error) {
        throw response.error;
      }

      setSessions((current) => current.filter((session) => session.token === currentSessionToken));
    } catch {
      setSessionsError(t('account.sessions_revoke_others_failed'));
    }
  }

  return (
    <div className="min-h-screen bg-surface flex flex-col">
      <Header active={null} />
      <main id="main-content" className="ui-page flex-1 py-8 sm:py-10">
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
          {(user.fair_play_status === 'restricted' || authError) && (
            <div className="space-y-3">
              {user.fair_play_status === 'restricted' && (
                <div className="rounded-card border border-danger/30 bg-danger/10 px-4 py-4 text-sm text-danger">
                  <div className="font-semibold">{t('account.rated_restricted_title')}</div>
                  <p className="mt-1 text-danger/90">{t('account.rated_restricted_desc')}</p>
                  {user.rated_restriction_note && (
                    <p className="mt-2 text-xs text-danger/80">{user.rated_restriction_note}</p>
                  )}
                </div>
              )}
              {authError && (
                <div className="rounded-card border border-danger/30 bg-danger/10 px-4 py-4 text-sm text-danger">
                  <div className="font-semibold">{t('auth.session_check_failed')}</div>
                  <p className="mt-1 text-danger/90">{t('auth.session_check_desc')}</p>
                  <button
                    type="button"
                    onClick={() => { void refreshUser(); }}
                    className="button-accent-contrast mt-3 px-4 py-2 text-sm font-bold"
                  >
                    {t('common.retry')}
                  </button>
                </div>
              )}
            </div>
          )}

          <section className="ui-card overflow-hidden p-0">
            <div className="flex flex-col gap-6 p-5 sm:p-7 lg:flex-row lg:items-start lg:justify-between">
              <div className="flex min-w-0 flex-col gap-5 sm:flex-row sm:items-center">
                <div className="relative shrink-0 self-start sm:self-center">
                  <button
                    type="button"
                    onClick={() => avatarInputRef.current?.click()}
                    disabled={avatarBusy}
                    aria-label={t('account.avatar_change')}
                    className="group relative block h-24 w-24 overflow-hidden rounded-full border border-border bg-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:h-28 sm:w-28"
                  >
                    {avatarSrc ? (
                      <img
                        src={avatarSrc}
                        alt={t('account.avatar_alt', { name: displayName })}
                        className="h-full w-full object-cover"
                        onError={() => setFailedAvatarUrl(avatarSrc)}
                      />
                    ) : (
                      <PlayerAvatar seed={displayName} size={112} className="!h-full !w-full !rounded-full" />
                    )}
                    <span className="absolute inset-0 flex items-center justify-center rounded-full bg-surface/75 px-2 text-center text-xs font-semibold text-text-bright opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                      {avatarBusy ? t('account.avatar_uploading') : t('account.avatar_change_short')}
                    </span>
                  </button>
                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    aria-label={t('account.avatar_change')}
                    className="sr-only"
                    onChange={(event) => void handleAvatarSelect(event)}
                  />
                </div>

                <div className="min-w-0">
                  <p className="ui-eyebrow">{t('account.title')}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <h1 className="truncate font-display text-2xl font-bold tracking-tight text-text-bright sm:text-3xl">
                      {displayName}
                    </h1>
                    {user.role === 'admin' && (
                      <span className="rounded-full border border-accent/40 bg-accent/10 px-2.5 py-0.5 text-[0.68rem] font-semibold uppercase tracking-wide text-accent-text">
                        {t('account.role_admin')}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 truncate text-sm text-text-dim">{user.email}</p>

                  <div className="mt-2.5 flex flex-wrap gap-2 text-xs">
                    <span className="ui-chip">
                      {t('account.joined', { date: joinedDate })}
                    </span>
                  </div>

                  {!underStress && (
                    <p className="mt-3 max-w-xl text-sm leading-6 text-text-dim">
                      {t('account.hero_desc')}
                    </p>
                  )}

                  <Link
                    to={playerRoute(user.id)}
                    className="mt-2 inline-flex text-sm font-semibold text-primary hover:text-primary-light"
                  >
                    {t('account.view_public_profile')}
                  </Link>

                  {avatarNotice ? <p role="status" className="mt-3 text-sm text-success">{avatarNotice}</p> : null}
                  {avatarError ? <p role="alert" className="mt-3 text-sm text-danger">{avatarError}</p> : null}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 lg:shrink-0 lg:flex-col lg:items-stretch">
                <button
                  type="button"
                  onClick={() => avatarInputRef.current?.click()}
                  disabled={avatarBusy}
                  className="ui-btn-secondary"
                >
                  {avatarBusy
                    ? t('account.avatar_uploading')
                    : avatarSrc
                      ? t('account.avatar_change')
                      : t('account.avatar_add')}
                </button>
                {avatarSrc && !avatarBusy ? (
                  <button
                    type="button"
                    onClick={() => void handleAvatarRemove()}
                    className="ui-btn-secondary text-text-dim"
                  >
                    {t('account.avatar_remove')}
                  </button>
                ) : null}
                <button type="button" onClick={handleSignOut} className="ui-btn-danger">
                  {t('account.sign_out')}
                </button>
              </div>
            </div>

            {showDetails && (
              <div
                className="grid grid-cols-2 gap-px border-t border-border bg-border sm:grid-cols-5"
                role="group"
                aria-label={t('account.record')}
              >
                <StatTile
                  className="col-span-2 sm:col-span-1"
                  label={t('account.rating')}
                  value={Math.round(user.rating)}
                />
                <StatTile label={t('account.rated_games')} value={user.rated_games} />
                <StatTile label={t('account.wins')} value={user.wins} tone="text-primary-light" />
                <StatTile label={t('account.losses')} value={user.losses} tone="text-danger" />
                <StatTile label={t('account.draws')} value={user.draws} />
              </div>
            )}
          </section>

          {underStress && (
            <section className="ui-card space-y-3 p-4 sm:p-5">
              {user.fair_play_status === 'restricted' && (
                <AccountSecondaryAction onClick={() => navigate(routes.feedback)}>
                  {t('account.open_feedback')}
                </AccountSecondaryAction>
              )}
              {user.role === 'admin' && user.twoFactorEnabled && (
                <AccountSecondaryAction onClick={() => navigate(routes.fairPlay)}>
                  {t('account.open_fair_play')}
                </AccountSecondaryAction>
              )}
              <button
                type="button"
                aria-expanded={showAccountDetails}
                onClick={() => setShowAccountDetails((current) => !current)}
                className="ui-btn-secondary w-full"
              >
                {showAccountDetails ? t('account.hide_details') : t('account.show_details')}
              </button>
            </section>
          )}

          {showDetails && (
            <div className="grid gap-6 lg:grid-cols-[13rem_minmax(0,1fr)] lg:items-start">
              <aside className="flex flex-col gap-4 lg:sticky lg:top-20">
                <nav aria-label={t('account.nav_label')} className="ui-card p-2">
                  <ul className="flex gap-1 overflow-x-auto lg:flex-col">
                    {accountSectionLinks.map((section) => (
                      <li key={section.id} className="shrink-0">
                        <a
                          href={`#account-${section.id}`}
                          onClick={() => setActiveSection(section.id)}
                          aria-current={activeSection === section.id ? 'true' : undefined}
                          className={`block whitespace-nowrap rounded-card px-3 py-2 text-sm font-semibold transition-colors lg:rounded-control ${
                            activeSection === section.id
                              ? 'bg-surface-hover text-text-bright'
                              : 'text-text-dim hover:bg-surface-hover/60 hover:text-text-bright'
                          }`}
                        >
                          {section.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                </nav>

                <section className="ui-card space-y-3 p-4">
                  <h2 className="text-micro font-semibold text-text-dim">{t('account.actions_title')}</h2>
                  <div className="flex flex-wrap gap-2 lg:flex-col">
                    <AccountSecondaryAction onClick={() => navigate(routes.leaderboard)}>
                      {t('leaderboard.title')}
                    </AccountSecondaryAction>
                    {user.role === 'admin' && user.twoFactorEnabled && (
                      <>
                        <AccountSecondaryAction onClick={() => navigate(routes.feedback)}>
                          {t('account.open_feedback')}
                        </AccountSecondaryAction>
                        <AccountSecondaryAction onClick={() => navigate(routes.fairPlay)}>
                          {t('account.open_fair_play')}
                        </AccountSecondaryAction>
                      </>
                    )}
                  </div>
                </section>
              </aside>

              <div className="flex min-w-0 flex-col gap-6">
                <section id="account-profile" className="ui-card scroll-mt-24 p-5 sm:p-6">
                  <div>
                    <h2 className="text-xl font-bold text-text-bright">{t('account.section_profile')}</h2>
                    <p className="mt-1 text-sm leading-6 text-text-dim">{t('account.section_profile_desc')}</p>
                  </div>

                  <form onSubmit={handleSave} className="mt-5 space-y-3">
                    <label className="block">
                      <span className="ui-label">{t('account.username')}</span>
                      <input
                        type="text"
                        name="username"
                        autoComplete="username"
                        spellCheck={false}
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder={t('account.username_placeholder')}
                        className="ui-input"
                      />
                    </label>
                    <p className="text-xs leading-5 text-text-dim">{t('account.username_hint')}</p>
                    {usernameCooldownMessage && (
                      <p className="text-xs leading-5 text-text">{usernameCooldownMessage}</p>
                    )}
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="submit"
                        disabled={saving || usernameCooldownActive}
                        className="ui-btn-solid min-h-11 px-5 text-sm"
                      >
                        {saving ? t('account.saving') : t('account.save_profile')}
                      </button>
                      {message && <p role="status" className="text-sm text-success">{message}</p>}
                      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
                    </div>
                  </form>

                  <p className="mt-5 border-t border-border pt-4 text-xs leading-5 text-text-dim">
                    {t('account.avatar_hint')}
                  </p>
                </section>

                <section id="account-training" className="ui-card scroll-mt-24 space-y-5 p-5 sm:p-6">
                  <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                      <h2 className="text-xl font-bold text-text-bright">{t('account.puzzle_title')}</h2>
                      <p className="mt-1 text-sm text-text-dim">
                        {t('account.puzzle_percent', {
                          percent: puzzleProgress.percentComplete,
                          total: puzzleTotal,
                        })}
                      </p>
                    </div>
                    <span className="ui-chip">
                      {t('puzzle.completed', { done: puzzleProgress.completedCount, total: puzzleProgress.totalCount })}
                    </span>
                  </div>

                  <div
                    role="progressbar"
                    aria-label={t('account.puzzle_title')}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={puzzlePercent}
                    className="h-2 w-full overflow-hidden rounded-full bg-surface"
                  >
                    <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${puzzlePercent}%` }} />
                  </div>

                  <div className="rounded-card border border-border bg-surface/55 p-5">
                    <h3 className="text-micro font-semibold text-text-dim">
                      {t('account.puzzle_next_label')}
                    </h3>
                    {continuePuzzle ? (
                      <>
                        <div className="mt-2 font-display text-xl font-bold leading-tight text-text-bright">
                          #{continuePuzzle.id} · {formatPuzzleTitle(continuePuzzle.title)}
                        </div>
                        <p className="mt-2 text-sm leading-6 text-text">
                          {continuePuzzle.description}
                        </p>
                        <div className="mt-3 flex flex-wrap gap-2">
                          <span className="ui-chip">
                            {t(`puzzle.${continuePuzzle.difficulty}`)}
                          </span>
                          <span className="ui-chip">
                            {t(`theme.${continuePuzzle.theme}`)}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            if (!continuePuzzle) return;
                            void navigate(puzzleRoute(String(continuePuzzle.id)));
                          }}
                          className="button-accent-contrast mt-4 min-h-11 w-full py-3 text-sm sm:w-auto sm:px-8"
                        >
                          {t('account.puzzle_continue')}
                        </button>
                      </>
                    ) : (
                      <>
                        <div className="mt-2 font-display text-xl font-bold text-text-bright">{t('account.puzzle_all_done')}</div>
                        <p className="mt-2 text-sm leading-6 text-text-dim">{t('account.puzzle_all_done_desc')}</p>
                        <button
                          type="button"
                          onClick={() => navigate(routes.lessons)}
                          className="ui-btn-secondary mt-4 min-h-11 w-full py-3 text-sm sm:w-auto sm:px-8"
                        >
                          {t('puzzle.all_lessons')}
                        </button>
                      </>
                    )}
                  </div>

                  <div className="border-t border-border pt-5">
                    <button
                      type="button"
                      onClick={() => setShowHistory((current) => !current)}
                      className="ui-btn-secondary w-full justify-between sm:w-auto sm:justify-start sm:gap-3"
                      aria-expanded={showHistory}
                    >
                      <span>{showHistory ? t('account.hide_history') : t('account.show_history')}</span>
                      <span aria-hidden="true" className={`transition-transform ${showHistory ? 'rotate-180' : ''}`}>▾</span>
                    </button>
                  </div>

                  {showHistory && (
                    <div className="space-y-5">
                      <div>
                        <h3 className="text-sm font-semibold text-text-bright">{t('account.puzzle_last_played_label')}</h3>
                        {puzzleProgress.lastPlayed ? (
                          <>
                            <div className="mt-2 font-semibold text-text-bright">
                              #{puzzleProgress.lastPlayed.puzzle.id} · {formatPuzzleTitle(puzzleProgress.lastPlayed.puzzle.title)}
                            </div>
                            <p className="mt-1 text-sm text-text-dim">
                              {t('account.puzzle_last_played_meta', {
                                date: formatPuzzleActivityDate(puzzleProgress.lastPlayed.lastPlayedAt, lang),
                                status: puzzleProgress.lastPlayed.completedAt === null
                                  ? t('account.puzzle_status_in_progress')
                                  : t('account.puzzle_status_solved'),
                              })}
                            </p>
                          </>
                        ) : (
                          <p className="mt-2 text-sm text-text-dim">{t('account.puzzle_last_played_empty')}</p>
                        )}
                      </div>

                      <div>
                        <h3 className="text-sm font-semibold text-text-bright">{t('account.puzzle_recent_label')}</h3>
                        {puzzleProgress.recentCompleted.length > 0 ? (
                          <div className="mt-3 space-y-2">
                            {puzzleProgress.recentCompleted.map((entry) => (
                              <button
                                key={entry.puzzle.id}
                                type="button"
                                onClick={() => navigate(puzzleRoute(String(entry.puzzle.id)))}
                                className="w-full rounded-card border border-border bg-surface/65 px-4 py-3 text-left transition-colors hover:bg-surface-hover/60"
                              >
                                <div className="font-medium text-text-bright">
                                  #{entry.puzzle.id} · {formatPuzzleTitle(entry.puzzle.title)}
                                </div>
                                <div className="mt-1 flex flex-wrap gap-2 text-xs text-text-dim">
                                  <span>{t(`theme.${entry.puzzle.theme}`)}</span>
                                  <span>{t('account.puzzle_recent_meta', { date: formatPuzzleActivityDate(entry.completedAt ?? entry.lastPlayedAt, lang) })}</span>
                                </div>
                              </button>
                            ))}
                          </div>
                        ) : (
                          <p className="mt-2 text-sm text-text-dim">{t('account.puzzle_recent_empty')}</p>
                        )}
                      </div>
                    </div>
                  )}
                </section>

                <AwardsSection />

                <MyStudiesSection />

                <section id="account-preferences" className="ui-card scroll-mt-24 p-5 sm:p-6">
                  <div>
                    <h2 className="text-xl font-bold text-text-bright">{t('account.section_preferences')}</h2>
                    <p className="mt-1 text-sm leading-6 text-text-dim">{t('account.section_preferences_desc')}</p>
                  </div>
                  <div className="mt-5 divide-y divide-border">
                    <div className="pb-5">
                      <StreakReminderSetting />
                    </div>
                    <div className="pt-5">
                      <DailyStreakSetting />
                    </div>
                  </div>
                </section>

                <section id="account-security" className="ui-card scroll-mt-24 p-5 sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="text-xl font-bold text-text-bright">{t('account.section_security')}</h2>
                      <p className="mt-1 max-w-2xl text-sm leading-6 text-text-dim">
                        {t('account.section_security_desc')}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const next = !showSecurity;
                        setShowSecurity(next);
                        if (!next) {
                          setShowAdminMfa(false);
                        } else if (!sessionsLoaded && !sessionsLoading) {
                          void handleLoadSessions();
                        }
                      }}
                      className="ui-btn-secondary"
                      aria-expanded={showSecurity}
                    >
                      {showSecurity ? t('account.hide_security') : t('account.show_security')}
                    </button>
                  </div>

                  {showSecurity && (
                    <div className="mt-5 space-y-6">
                      <div className="space-y-4">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <h3 className="font-semibold text-text-bright">{t('account.sessions_title')}</h3>
                            <p className="mt-1 text-sm text-text-dim">{t('account.sessions_desc')}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => void handleLoadSessions()}
                            disabled={sessionsLoading}
                            className="ui-btn-secondary px-3 text-sm"
                          >
                            {sessionsLoading
                              ? t('account.sessions_loading')
                              : sessionsLoaded
                                ? t('account.sessions_refresh')
                                : t('account.sessions_show')}
                          </button>
                        </div>

                        {sessionsLoaded ? (
                          <div className="space-y-3">
                            {sessions.map((session) => {
                              const isCurrent = session.token === currentSessionToken;
                              return (
                                <div key={session.token} className="rounded-card border border-border bg-surface/65 px-4 py-3">
                                  <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0">
                                      <p className="flex flex-wrap items-center gap-2 font-medium text-text-bright">
                                        {isCurrent ? t('account.session_current') : t('account.session_other')}
                                        {isCurrent && (
                                          <span className="rounded-full bg-primary/15 px-2 py-0.5 text-micro font-semibold uppercase tracking-wide text-primary-light">
                                            {t('account.session_current_badge')}
                                          </span>
                                        )}
                                      </p>
                                      <p className="mt-1 break-words text-sm text-text-dim">
                                        {session.userAgent || t('account.session_unknown_device')}
                                      </p>
                                      <p className="mt-1 text-xs text-text-dim">
                                        {t('account.session_expires', { date: formatSessionDate(session.expiresAt, lang) })}
                                      </p>
                                    </div>
                                    {!isCurrent ? (
                                      <button
                                        type="button"
                                        onClick={() => void handleRevokeSession(session.token)}
                                        className="ui-btn-danger shrink-0 px-3 text-sm"
                                      >
                                        {t('account.session_sign_out_device')}
                                      </button>
                                    ) : null}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        ) : null}

                        {sessionsLoaded && sessions.some((session) => session.token !== currentSessionToken) ? (
                          <button
                            type="button"
                            onClick={() => void handleRevokeOtherSessions()}
                            className="ui-btn-secondary"
                          >
                            {t('account.session_sign_out_others')}
                          </button>
                        ) : null}

                        {sessionsError ? <p className="text-sm text-danger">{sessionsError}</p> : null}
                      </div>

                      {user.role === 'admin' && (
                        <div className="rounded-card border border-border bg-surface-alt/70 p-5">
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                              <h3 className="text-lg font-bold text-text-bright">{t('account.admin_security_title')}</h3>
                              <p className="mt-1 text-sm text-text-dim">
                                {t('account.admin_security_status', {
                                  status: adminMfaEnabled
                                    ? t('account.admin_security_enabled')
                                    : t('account.admin_security_disabled'),
                                })}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => setShowAdminMfa((current) => !current)}
                              className="ui-btn-secondary px-3 text-sm"
                              aria-expanded={showAdminMfa}
                            >
                              {showAdminMfa ? t('account.hide_admin_security') : t('account.show_admin_security')}
                            </button>
                          </div>

                          {showAdminMfa && (
                            <div className="mt-4 space-y-4 border-t border-border pt-4">
                              <p className="text-sm leading-6 text-text-dim">
                                {t('account.admin_security_desc')}
                              </p>

                              {!adminMfaEnabled ? (
                                <div className="space-y-4">
                                  <button
                                    type="button"
                                    onClick={() => void handleAdminMfaSetup()}
                                    disabled={adminEnabling}
                                    className="ui-btn-secondary"
                                  >
                                    {adminEnabling ? t('account.admin_security_preparing') : t('account.admin_security_setup')}
                                  </button>

                                  {adminSetupUri ? (
                                    <div className="space-y-4 rounded-card border border-border bg-surface/70 p-4">
                                      <p className="text-sm text-text-dim">
                                        {t('account.admin_security_uri_help')}
                                      </p>
                                      <code className="block overflow-x-auto rounded-card bg-surface px-3 py-3 text-xs text-text-bright">
                                        {adminSetupUri}
                                      </code>
                                      <form className="space-y-3" onSubmit={handleAdminMfaVerify}>
                                        <label className="block">
                                          <span className="ui-label">{t('account.admin_security_code')}</span>
                                          <input
                                            type="text"
                                            inputMode="numeric"
                                            autoComplete="one-time-code"
                                            value={adminSetupCode}
                                            onChange={(event) => setAdminSetupCode(event.target.value)}
                                            className="ui-input"
                                          />
                                        </label>
                                        <button
                                          type="submit"
                                          disabled={adminVerifying || adminSetupCode.trim().length === 0}
                                          className="ui-btn-secondary"
                                        >
                                          {adminVerifying ? t('account.admin_security_verifying') : t('account.admin_security_verify')}
                                        </button>
                                      </form>
                                    </div>
                                  ) : null}
                                </div>
                              ) : null}

                              {revealedAdminBackupCodes.length > 0 ? (
                                <div className="rounded-card border border-border bg-surface/70 p-4">
                                  <p className="text-sm font-medium text-text-bright">{t('account.admin_security_backup')}</p>
                                  <ul className="mt-3 grid gap-2 text-sm text-text-bright sm:grid-cols-2">
                                    {revealedAdminBackupCodes.map((backupCode) => (
                                      <li key={backupCode} className="rounded-card bg-surface px-3 py-2 font-mono">
                                        {backupCode}
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              ) : null}

                              {adminSecurityMessage ? <p className="text-sm text-success">{adminSecurityMessage}</p> : null}
                              {adminSecurityError ? <p className="text-sm text-danger">{adminSecurityError}</p> : null}
                            </div>
                          )}
                        </div>
                      )}

                      <div className="border-t border-border pt-5">
                        <DeleteAccountSection />
                      </div>
                    </div>
                  )}
                </section>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
