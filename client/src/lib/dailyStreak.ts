import { useCallback, useSyncExternalStore } from 'react';
import { summarizeDailyStreak, toLocalDayKey, type DailyStreakSummary } from '@shared/dailyStreak';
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

const GUEST_STREAK_KEY = 'thaichess:guest-daily-streak';

interface GuestStreakRecord {
  currentStreak: number;
  longestStreak: number;
  lastDay: string | null;
  hidden: boolean;
}

function readGuestStreakRecord(): GuestStreakRecord | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(GUEST_STREAK_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<GuestStreakRecord>;
    if (typeof parsed.currentStreak !== 'number' || typeof parsed.longestStreak !== 'number') return null;
    return {
      currentStreak: parsed.currentStreak,
      longestStreak: parsed.longestStreak,
      lastDay: typeof parsed.lastDay === 'string' ? parsed.lastDay : null,
      hidden: Boolean(parsed.hidden),
    };
  } catch {
    return null;
  }
}

function writeGuestStreakRecord(record: GuestStreakRecord): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(GUEST_STREAK_KEY, JSON.stringify(record));
  } catch {
    // Storage may be full or blocked; the guest streak still works for this session.
  }
}

function loadGuestSummary(day: string = toLocalDayKey()): DailyStreakSummary | null {
  const record = readGuestStreakRecord();
  if (!record) return null;
  return summarizeDailyStreak(record, day);
}

function qualifyGuestActivity(day: string): DailyStreakSummary {
  const record = readGuestStreakRecord();
  const previous = record ? summarizeDailyStreak(record, day) : null;
  let currentStreak = 1;
  if (previous && previous.lastDay) {
    const gap = previous.lastDay === day ? 0 : previous.qualifiedToday ? 0 : 1;
    if (gap === 0) currentStreak = previous.currentStreak;
    else if (previous.state === 'active' || previous.state === 'paused') currentStreak = previous.currentStreak + 1;
  }
  const nextRecord: GuestStreakRecord = {
    currentStreak,
    longestStreak: Math.max(currentStreak, record?.longestStreak ?? 0),
    lastDay: day,
    hidden: record?.hidden ?? false,
  };
  writeGuestStreakRecord(nextRecord);
  return summarizeDailyStreak(nextRecord, day);
}

let signedInForStreak: boolean | null = null;

export function setDailyStreakSignedIn(signedIn: boolean | null): void {
  signedInForStreak = signedIn;
  if (signedIn === true) {
    void loadDailyStreak(true);
    return;
  }
  if (signedIn === false) {
    loadedForDay = null;
    inFlightLoad = null;
    publishDailyStreak(loadGuestSummary());
  }
}

export async function loadDailyStreak(force = false): Promise<DailyStreakSummary | null> {
  if (signedInForStreak !== true) {
    if (signedInForStreak === false) {
      const guest = loadGuestSummary();
      publishDailyStreak(guest);
      return guest;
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
  if (signedInForStreak === false) {
    const summary = qualifyGuestActivity(day);
    loadedForDay = day;
    publishDailyStreak(summary);
    if (summary.qualifiedToday) {
      void captureProductEvent('streak_day', { action, streak: summary.currentStreak });
    }
    return summary;
  }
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
  return useCallback((action: DailyStreakAction) => qualifyDailyActivity(action), []);
}
