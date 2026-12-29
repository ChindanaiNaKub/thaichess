import { useCallback, useEffect, useState } from 'react';
import { toLocalDayKey } from '@shared/dailyStreak';
import type { FriendStreakSummary } from '@shared/friendStreak';
import { useAuth } from './auth';

export interface FriendStreakListItem extends FriendStreakSummary {
  id: string;
  partnerLabel: string;
}

export interface FriendStreaksData {
  day: string;
  active: FriendStreakListItem[];
  pending: { code: string; createdAt: number }[];
}

export interface FriendStreakInvitePreview {
  inviterLabel: string;
  pending: boolean;
  isOwnInvite: boolean;
}

export function useFriendStreaks() {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [data, setData] = useState<FriendStreaksData | null>(null);
  const [loading, setLoading] = useState(false);

  const reload = useCallback(async () => {
    if (!userId) {
      setData(null);
      return;
    }
    setLoading(true);
    try {
      const response = await fetch(`/api/friend-streaks?day=${toLocalDayKey()}`);
      setData(response.ok ? await response.json() as FriendStreaksData : null);
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { data, loading, reload };
}

export async function createFriendStreakInvite(): Promise<string | null> {
  try {
    const response = await fetch('/api/friend-streaks/invite', { method: 'POST' });
    if (!response.ok) return null;
    const data = await response.json() as { code?: string };
    return data.code ?? null;
  } catch {
    return null;
  }
}

export async function acceptFriendStreakInvite(code: string): Promise<boolean> {
  try {
    const response = await fetch('/api/friend-streaks/accept', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code }),
    });
    return response.ok;
  } catch {
    return false;
  }
}

export async function fetchFriendStreakInvite(code: string): Promise<FriendStreakInvitePreview | null> {
  try {
    const response = await fetch(`/api/friend-streaks/invite/${encodeURIComponent(code)}`);
    if (!response.ok) return null;
    return await response.json() as FriendStreakInvitePreview;
  } catch {
    return null;
  }
}
