import { useEffect, useState } from 'react';
import type { FriendStreakListItem } from '../lib/friendStreaks';
import { fetchFriendStreakInvite, type FriendStreakInvitePreview } from '../lib/friendStreaks';
import { useTranslation } from '../lib/i18n';
import ShareLinkButton from './ShareLinkButton';

function getFriendStreakStateKey(streak: FriendStreakListItem): string {
  if (streak.state === 'active') {
    return streak.qualifiedToday ? 'friends.state_both_today' : 'friends.state_waiting_today';
  }
  if (streak.state === 'paused') return 'friends.state_paused';
  if (streak.state === 'lapsed') return 'friends.state_lapsed';
  return 'friends.state_starts';
}

interface InviteActionCardProps {
  inviteCode: string | null;
  isSignedIn: boolean;
  busy: boolean;
  onSignIn: () => void;
  onAccept: () => void;
}

export function InviteActionCard({ inviteCode, isSignedIn, busy, onSignIn, onAccept }: InviteActionCardProps) {
  const { t } = useTranslation();
  const [preview, setPreview] = useState<FriendStreakInvitePreview | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!isSignedIn || !inviteCode) {
      setPreview(null);
      setFailed(false);
      return;
    }
    let cancelled = false;
    void fetchFriendStreakInvite(inviteCode).then((result) => {
      if (cancelled) return;
      setPreview(result);
      setFailed(result === null);
    });
    return () => {
      cancelled = true;
    };
  }, [inviteCode, isSignedIn]);

  if (!inviteCode) return null;

  if (!isSignedIn) {
    return (
      <div className="mt-3 rounded-control border border-gold/25 bg-gold/10 p-3">
        <p className="text-xs leading-relaxed text-text-dim">{t('friends.guest_accept')}</p>
        <button
          type="button"
          onClick={onSignIn}
          className="mt-2 button-accent-contrast px-3 py-1.5 text-xs font-semibold"
        >
          {t('friends.signin')}
        </button>
      </div>
    );
  }

  if (failed) {
    return <p className="mt-3 text-xs text-text-dim">{t('friends.accept_failed')}</p>;
  }

  if (!preview || preview.isOwnInvite || !preview.pending) return null;

  return (
    <div className="mt-3 rounded-control border border-accent/35 bg-accent/10 p-3" data-testid="friend-streak-invite-card">
      <p className="text-xs leading-relaxed text-text-bright">
        {t('friends.invite_from', { name: preview.inviterLabel || t('common.guest') })}
      </p>
      <button
        type="button"
        onClick={onAccept}
        disabled={busy}
        className="mt-2 button-accent-contrast px-3 py-1.5 text-xs font-semibold disabled:opacity-60"
      >
        {t('friends.accept')}
      </button>
    </div>
  );
}

export function ActiveFriendStreakList({ streaks }: { streaks: FriendStreakListItem[] }) {
  const { t } = useTranslation();
  if (streaks.length === 0) return null;

  return (
    <ul className="mt-3 space-y-2">
      {streaks.map(streak => (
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
  );
}

interface PendingInviteListProps {
  invites: { code: string; createdAt: number }[];
  buildInviteLink: (code: string) => string;
  onCopy: (code: string) => void;
}

export function PendingInviteList({ invites, buildInviteLink, onCopy }: PendingInviteListProps) {
  const { t } = useTranslation();
  if (invites.length === 0) return null;

  return (
    <ul className="mt-3 space-y-2">
      {invites.map(invite => (
        <li key={invite.code} className="rounded-control border border-border bg-surface/60 p-2">
          <p className="text-xs text-text-dim">{t('friends.pending_hint')}</p>
          <div className="mt-1 flex flex-wrap gap-2">
            <input
              readOnly
              value={buildInviteLink(invite.code)}
              aria-label={t('friends.copy')}
              className="min-w-0 flex-1 rounded border border-border bg-surface px-2 py-1 text-micro text-text-dim"
            />
            <button
              type="button"
              onClick={() => onCopy(invite.code)}
              className="ui-btn-secondary shrink-0 rounded px-2 py-1 text-micro"
            >
              {t('friends.copy')}
            </button>
            <ShareLinkButton url={buildInviteLink(invite.code)} compact />
          </div>
        </li>
      ))}
    </ul>
  );
}
