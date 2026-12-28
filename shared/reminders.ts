import { countDaysBetweenDayKeys, DAILY_STREAK_GRACE_DAYS, toLocalDayKey } from './dailyStreak';

export const DEFAULT_REMINDER_HOUR = 19;
export const DEFAULT_REMINDER_TIMEZONE_OFFSET_MINUTES = 420;

export interface StreakReminderSettings {
  enabled: boolean;
  hour: number;
  timezoneOffsetMinutes: number;
}

export interface StreakReminderStreak {
  currentStreak: number;
  lastDay: string | null;
  enabled: boolean;
  hour: number;
  timezoneOffsetMinutes: number;
  lastSentDay: string | null;
}

export interface LocalClock {
  day: string;
  hour: number;
}

/** Converts an instant to the user's local calendar day and hour using a fixed UTC offset. */
export function getLocalClock(now: Date, timezoneOffsetMinutes: number): LocalClock {
  const shifted = new Date(now.getTime() + timezoneOffsetMinutes * 60_000);
  return {
    day: shifted.toISOString().slice(0, 10),
    hour: shifted.getUTCHours(),
  };
}

/**
 * True while the streak can still be saved by qualifying today: one or two days
 * since the last qualified day, matching the grace window of the streak itself.
 */
export function isStreakAtRisk(record: Pick<StreakReminderStreak, 'currentStreak' | 'lastDay'>, todayKey: string): boolean {
  if (record.currentStreak <= 0 || !record.lastDay) return false;
  const gap = countDaysBetweenDayKeys(record.lastDay, todayKey);
  return gap >= 1 && gap <= DAILY_STREAK_GRACE_DAYS;
}

/**
 * At most one reminder per local day, only during the user's chosen hour, and
 * only when the streak is alive and still savable today.
 */
export function shouldSendStreakReminder(streak: StreakReminderStreak, now: Date = new Date()): boolean {
  if (!streak.enabled) return false;
  if (streak.lastSentDay !== null) {
    const localDay = getLocalClock(now, streak.timezoneOffsetMinutes).day;
    if (streak.lastSentDay === localDay) return false;
  }
  const { day, hour } = getLocalClock(now, streak.timezoneOffsetMinutes);
  if (hour !== streak.hour) return false;
  return isStreakAtRisk(streak, day);
}

export function getLocalDayForOffset(now: Date, timezoneOffsetMinutes: number): string {
  const shifted = new Date(now.getTime() + timezoneOffsetMinutes * 60_000);
  return shifted.toISOString().slice(0, 10);
}

export { toLocalDayKey };
