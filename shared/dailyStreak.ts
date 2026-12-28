export const DAILY_STREAK_GRACE_DAYS = 2;
export const DAILY_STREAK_MILESTONES = [3, 7, 14, 30, 100, 365] as const;
export const DEFAULT_STREAK_TIME_ZONE = 'Asia/Bangkok';

const DAY_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const MS_PER_DAY = 86_400_000;

export function isValidDayKey(value: unknown): value is string {
  if (typeof value !== 'string' || !DAY_KEY_PATTERN.test(value)) return false;
  const time = Date.parse(`${value}T00:00:00Z`);
  if (Number.isNaN(time)) return false;
  return new Date(time).toISOString().slice(0, 10) === value;
}

export function toLocalDayKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function toDayKeyInTimeZone(date: Date, timeZone: string = DEFAULT_STREAK_TIME_ZONE): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const get = (type: string) => parts.find(part => part.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

export function dayKeyToDayNumber(dayKey: string): number {
  return Math.floor(Date.parse(`${dayKey}T00:00:00Z`) / MS_PER_DAY);
}

export function addDaysToDayKey(dayKey: string, days: number): string {
  return new Date((dayKeyToDayNumber(dayKey) + days) * MS_PER_DAY).toISOString().slice(0, 10);
}

export function countDaysBetweenDayKeys(fromDay: string, toDay: string): number {
  return dayKeyToDayNumber(toDay) - dayKeyToDayNumber(fromDay);
}

export type DailyStreakState = 'none' | 'active' | 'paused' | 'lapsed';

export interface DailyStreakSummary {
  currentStreak: number;
  longestStreak: number;
  lastDay: string | null;
  state: DailyStreakState;
  qualifiedToday: boolean;
  hidden: boolean;
  nextMilestone: number | null;
}

export interface DailyStreakRecordLike {
  currentStreak: number;
  longestStreak: number;
  lastDay: string | null;
  hidden: boolean;
}

export function summarizeDailyStreak(
  record: DailyStreakRecordLike | null,
  todayKey: string,
): DailyStreakSummary {
  const longestStreak = Math.max(0, record?.longestStreak ?? 0);
  const hidden = record?.hidden ?? false;

  if (!record || record.currentStreak <= 0 || !record.lastDay) {
    return {
      currentStreak: 0,
      longestStreak,
      lastDay: record?.lastDay ?? null,
      state: 'none',
      qualifiedToday: false,
      hidden,
      nextMilestone: DAILY_STREAK_MILESTONES[0],
    };
  }

  const gap = countDaysBetweenDayKeys(record.lastDay, todayKey);

  if (gap <= 0) {
    return {
      currentStreak: record.currentStreak,
      longestStreak,
      lastDay: record.lastDay,
      state: 'active',
      qualifiedToday: gap === 0,
      hidden,
      nextMilestone: getNextMilestone(record.currentStreak),
    };
  }

  if (gap === 1) {
    return {
      currentStreak: record.currentStreak,
      longestStreak,
      lastDay: record.lastDay,
      state: 'active',
      qualifiedToday: false,
      hidden,
      nextMilestone: getNextMilestone(record.currentStreak),
    };
  }

  if (gap === DAILY_STREAK_GRACE_DAYS) {
    return {
      currentStreak: record.currentStreak,
      longestStreak,
      lastDay: record.lastDay,
      state: 'paused',
      qualifiedToday: false,
      hidden,
      nextMilestone: getNextMilestone(record.currentStreak),
    };
  }

  return {
    currentStreak: 0,
    longestStreak,
    lastDay: record.lastDay,
    state: 'lapsed',
    qualifiedToday: false,
    hidden,
    nextMilestone: DAILY_STREAK_MILESTONES[0],
  };
}

export function getNextMilestone(streak: number): number | null {
  return DAILY_STREAK_MILESTONES.find(milestone => milestone > streak) ?? null;
}

export function isDailyStreakMilestone(streak: number): boolean {
  return (DAILY_STREAK_MILESTONES as readonly number[]).includes(streak);
}
