import { getLocalDayForOffset, shouldSendStreakReminder } from '../../shared/reminders';
import { claimStreakReminder, listStreakReminderCandidates, markStreakReminderSent, releaseStreakReminderClaim } from './database';
import { logError, logInfo } from './logger';
import { isStreakReminderEmailConfigured, sendStreakReminderEmail } from './streakReminderEmail';

export const STREAK_REMINDER_INTERVAL_MS = 10 * 60 * 1000;

function resolveSiteUrl(): string {
  const configured = process.env.SITE_URL || process.env.PUBLIC_SITE_URL || process.env.APP_URL || 'https://thaichess.dev';
  return configured.replace(/\/+$/, '');
}

/**
 * One pass over opted-in users: sends at most one reminder per local day, only
 * during their chosen hour, and only while the streak can still be saved.
 */
export async function runStreakReminderPass(now: Date = new Date()): Promise<number> {
  if (!isStreakReminderEmailConfigured()) return 0;

  const candidates = await listStreakReminderCandidates();
  const siteUrl = resolveSiteUrl();
  let sent = 0;

  for (const candidate of candidates) {
    if (!shouldSendStreakReminder(candidate, now)) continue;
    const day = getLocalDayForOffset(now, candidate.timezoneOffsetMinutes);
    if (!(await claimStreakReminder(candidate.userId, day))) continue;
    const delivered = await sendStreakReminderEmail({
      to: candidate.email,
      streakDays: candidate.currentStreak,
      siteUrl,
    });
    if (!delivered) {
      await releaseStreakReminderClaim(candidate.userId, day);
      continue;
    }
    await markStreakReminderSent(candidate.userId, day);
    sent += 1;
  }

  if (sent > 0) logInfo('streak_reminders_sent', { count: sent });
  return sent;
}

export function startStreakReminderJob(): () => void {
  if (!isStreakReminderEmailConfigured()) return () => {};
  const timer = setInterval(() => {
    void runStreakReminderPass().catch((err) => logError('streak_reminder_pass_failed', err));
  }, STREAK_REMINDER_INTERVAL_MS);
  timer.unref?.();
  return () => clearInterval(timer);
}
