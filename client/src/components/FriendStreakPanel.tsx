import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { FriendStreakSummary } from '@shared/friendStreak';
import { useAuth } from '../lib/auth';
import {
  acceptFriendStreakInvite,
  createFriendStreakInvite,
  fetchFriendStreakInvite,
  useFriendStreaks,
  type FriendStreakInvitePreview,
} from '../lib/friendStreaks';
import { useTranslation } from '../lib/i18n';
import { routes } from '../lib/routes';
import { useToast } from '../lib/toast';

function getFriendStreakStateKey(streak: FriendStreakSummary): string {
  if (streak.state === 'active') {
    return streak.qualifiedToday ? 'friends.state_both_today' : 'friends.state_waiting_today';
  }
  if (streak.state === 'paused') return 'friends.state_paused';
  if (streak.state === 'lapsed') return 'friends.state_lapsed';
  return 'friends.state_starts';
}

interface FriendStreakPanelProps {
  inviteCode: string | null;
}

export default function FriendStreakPanel({ inviteCode }: FriendStreakPanelProps) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { data, reload } = useFriendStreaks();
  const [preview, setPreview] = useState<FriendStreakInvitePreview | null>(null);
  const [inviteMissing, setInviteMissing] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user || !inviteCode) {
      setPreview(null);
      setInviteMissing(false);
      return;
    }
    let cancelled = false;
    void fetchFriendStreakInvite(inviteCode).then((result) => {
      if (cancelled) return;
      setPreview(result);
      setInviteMissing(result === null);
    });
    return () => {
      cancelled = true;
    };
  }, [inviteCode, user]);

  const buildInviteLink = useCallback((code: string) => (
    `${window.location.origin}${routes.dailyPuzzle}?friend=${code}`
  ), []);

  const handleInvite = useCallback(async () => {
    if (!user || busy) return;
    setBusy(true);
    const code = await createFriendStreakInvite();
    setBusy(false);
    if (!code) {
      showToast(t('friends.invite_failed'), 'error');
      return;
    }
    showToast(t('friends.invite_created'), 'success');
    await reload();
  }, [busy, reload, showToast, t, user]);

  const handleCopy = useCallback(async (code: string) => {
    try {
      await navigator.clipboard.writeText(buildInviteLink(code));
      showToast(t('friends.copied'), 'success');
    } catch {
      showToast(t('friends.copied'), 'info');
    }
  }, [buildInviteLink, showToast, t]);

  const handleAccept = useCallback(async () => {
    if (!inviteCode || busy) return;
    setBusy(true);
    const accepted = await acceptFriendStreakInvite(inviteCode);
    setBusy(false);
    if (!accepted) {
      showToast(t('friends.accept_failed'), 'error');
      return;
    }
    showToast(t('friends.accepted'), 'success');
    setPreview(null);
    await reload();
  }, [busy, inviteCode, reload, showToast, t]);

  const active = data?.active ?? [];
  const pending = data?.pending ?? [];

  if (!user && !inviteCode) return null;

  return (
    <section className="ui-card p-4" data-testid="friend-streak-panel">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-text-bright">{t('friends.title')}</h2>
          <p className="mt-1 text-xs leading-relaxed text-text-dim">{t('friends.desc')}</p>
        </div>
        {user ? (
          <button
            type="button"
            onClick={() => { void handleInvite(); }}
            disabled={busy}
            className="ui-btn-secondary shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-semibold disabled:opacity-60"
          >
            {t('friends.invite')}
          </button>
        ) : null}
      </div>

      {inviteCode && !user ? (
        <div className="mt-3 rounded-lg border border-gold/25 bg-gold/10 p-3">
          <p className="text-xs leading-relaxed text-text-dim">{t('friends.guest_accept')}</p>
          <button
            type="button"
            onClick={() => { void navigate(routes.login); }}
            className="mt-2 rounded-lg button-accent-contrast px-3 py-1.5 text-xs font-semibold"
          >
            {t('friends.signin')}
          </button>
        </div>
      ) : null}

      {inviteCode && user && preview && !preview.isOwnInvite && preview.pending ? (
        <div className="mt-3 rounded-lg border border-accent/35 bg-accent/10 p-3" data-testid="friend-streak-invite-card">
          <p className="text-xs leading-relaxed text-text-bright">
            {t('friends.invite_from', { name: preview.inviterLabel || t('common.guest') })}
          </p>
          <button
            type="button"
            onClick={() => { void handleAccept(); }}
            disabled={busy}
            className="mt-2 rounded-lg button-accent-contrast px-3 py-1.5 text-xs font-semibold disabled:opacity-60"
          >
            {t('friends.accept')}
          </button>
        </div>
      ) : null}

      {inviteCode && user && inviteMissing ? (
        <p className="mt-3 text-xs text-text-dim">{t('friends.accept_failed')}</p>
      ) : null}

      {active.length > 0 ? (
        <ul className="mt-3 space-y-2">
          {active.map(streak => (
            <li key={streak.id} className="flex items-center justify-between gap-3 text-xs" data-testid="friend-streak-row">
              <span className="min-w-0 truncate font-semibold text-text-bright">{streak.partnerLabel || '—'}</span>
              <span className="shrink-0 text-text-dim">
                {t('friends.days', { count: streak.currentStreak })}
                {' · '}
                {t(getFriendStreakStateKey(streak))}
              </span>
            </li>
          ))}
        </ul>
      ) : null}

      {pending.length > 0 ? (
        <ul className="mt-3 space-y-2">
          {pending.map(invite => (
            <li key={invite.code} className="rounded-lg border border-surface-hover/70 bg-surface/60 p-2">
              <p className="text-xs text-text-dim">{t('friends.pending_hint')}</p>
              <div className="mt-1 flex gap-2">
                <input
                  readOnly
                  value={buildInviteLink(invite.code)}
                  aria-label={t('friends.copy')}
                  className="min-w-0 flex-1 rounded border border-surface-hover bg-surface px-2 py-1 text-[11px] text-text-dim"
                />
                <button
                  type="button"
                  onClick={() => { void handleCopy(invite.code); }}
                  className="ui-btn-secondary shrink-0 rounded px-2 py-1 text-[11px]"
                >
                  {t('friends.copy')}
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
