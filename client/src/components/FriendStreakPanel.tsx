import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import {
  acceptFriendStreakInvite,
  createFriendStreakInvite,
  useFriendStreaks,
} from '../lib/friendStreaks';
import { useTranslation } from '../lib/i18n';
import { routes } from '../lib/routes';
import { useToast } from '../lib/toast';
import { ActiveFriendStreakList, InviteActionCard, PendingInviteList } from './FriendStreakSections';

function buildInviteLink(code: string): string {
  return `${window.location.origin}${routes.dailyPuzzle}?friend=${code}`;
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
  const [busy, setBusy] = useState(false);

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
    } catch {
      /* clipboard unavailable; the link stays selectable in the input */
    }
    showToast(t('friends.copied'), 'success');
  }, [showToast, t]);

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
    await reload();
  }, [busy, inviteCode, reload, showToast, t]);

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

      <InviteActionCard
        inviteCode={inviteCode}
        isSignedIn={Boolean(user)}
        busy={busy}
        onSignIn={() => { void navigate(routes.login); }}
        onAccept={() => { void handleAccept(); }}
      />

      <ActiveFriendStreakList streaks={data?.active ?? []} />
      <PendingInviteList
        invites={data?.pending ?? []}
        buildInviteLink={buildInviteLink}
        onCopy={(code) => { void handleCopy(code); }}
      />
    </section>
  );
}
