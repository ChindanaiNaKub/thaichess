import { useCallback, useSyncExternalStore } from 'react';
import { toLocalDayKey, type DailyStreakSummary } from '@shared/dailyStreak';
import { captureProductEvent } from './analytics';

export type DailyStreakAction = 'game' | 'puzzle' | 'lesson' | 'daily_puzzle';

const listeners = new Set<(summary: DailyStreakSummary | null) => void>();
let cachedSummary: DailyStreakSummary | null = null;
let inFlightLoad: Promise<DailyStreakSummary | null> | null = null;
let loadedForDay: string | null = null;

function publishDailyStreak(summary: DailyStreakSummary | null): void {
  cachedSummary = summary;
  for (const listener of listeners) {
    listener(summary);
  }
}

export function subscribeDailyStreak(listener: (summary: DailyStreakSummary | null) => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getCachedDailyStreak(): DailyStreakSummary | null {
  return cachedSummary;
}

export function applyDailyStreakSummary(summary: DailyStreakSummary): void {
  loadedForDay = summary.lastDay ?? loadedForDay;
  publishDailyStreak(summary);
}

export function resetDailyStreakCache(): void {
  cachedSummary = null;
  loadedForDay = null;
  inFlightLoad = null;
  publishDailyStreak(null);
}

let signedInForStreak: boolean | null = null;

export function setDailyStreakSignedIn(signedIn: boolean | null): void {
  signedInForStreak = signedIn;
  if (signedIn === true) {
    void loadDailyStreak(true);
    return;
  }
  if (signedIn === false) {
    resetDailyStreakCache();
  }
}

export async function loadDailyStreak(force = false): Promise<DailyStreakSummary | null> {
  if (signedInForStreak !== true) {
    if (signedInForStreak === false) {
      publishDailyStreak(null);
    }
    return null;
  }

  const day = toLocalDayKey();
  if (!force && loadedForDay === day && cachedSummary) return cachedSummary;
  if (inFlightLoad) return inFlightLoad;

  inFlightLoad = (async () => {
    try {
      const response = await fetch(`/api/streak?day=${day}`);
      if (!response.ok) {
        publishDailyStreak(null);
        return null;
      }
      const summary = await response.json() as DailyStreakSummary;
      loadedForDay = day;
      publishDailyStreak(summary);
      return summary;
    } catch {
      return cachedSummary;
    } finally {
      inFlightLoad = null;
    }
  })();

  return inFlightLoad;
}

export async function qualifyDailyActivity(
  action: DailyStreakAction,
  day: string = toLocalDayKey(),
): Promise<DailyStreakSummary | null> {
  if (!cachedSummary && signedInForStreak === true) {
    await loadDailyStreak();
  }
  if (!cachedSummary) return null;
  try {
    const response = await fetch('/api/streak/qualify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ day, action }),
    });
    if (!response.ok) return null;
    const summary = await response.json() as DailyStreakSummary;
    loadedForDay = day;
    publishDailyStreak(summary);
    if (summary.qualifiedToday) {
      void captureProductEvent('streak_day', { action, streak: summary.currentStreak });
    }
    return summary;
  } catch {
    return null;
  }
}

export async function setDailyStreakHidden(hidden: boolean): Promise<boolean> {
  try {
    const response = await fetch('/api/streak/visibility', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ hidden }),
    });
    if (!response.ok) return false;
    if (cachedSummary) {
      publishDailyStreak({ ...cachedSummary, hidden });
    }
    return true;
  } catch {
    return false;
  }
}

function subscribeToLoadedDailyStreak(listener: (summary: DailyStreakSummary | null) => void): () => void {
  listeners.add(listener);
  if (listeners.size === 1) {
    void loadDailyStreak(true);
  }
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Reads the signed-in user's daily streak from the shared store so the header
 * badge and the daily puzzle page see the same value without prop drilling.
 * The first subscriber starts one load; the server's 401 for guests clears it.
 */
export function useDailyStreak(): DailyStreakSummary | null {
  return useSyncExternalStore(subscribeToLoadedDailyStreak, getCachedDailyStreak, getCachedDailyStreak);
}

export function useQualifyDailyActivity(): (action: DailyStreakAction) => Promise<DailyStreakSummary | null> {
  return useCallback((action: DailyStreakAction) => {
    if (!cachedSummary) return Promise.resolve(null);
    return qualifyDailyActivity(action);
  }, []);
}
