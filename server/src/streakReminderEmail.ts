import { logWarn } from './logger';

export interface StreakReminderEmailParams {
  to: string;
  streakDays: number;
  siteUrl: string;
}

export function isStreakReminderEmailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim() && process.env.AUTH_FROM_EMAIL?.trim());
}

export function buildStreakReminderEmailText(params: StreakReminderEmailParams): string {
  const dailyUrl = `${params.siteUrl}/puzzles/daily`;
  const accountUrl = `${params.siteUrl}/account`;
  return [
    `Your ${params.streakDays}-day ThaiChess streak is still alive.`,
    '',
    'Solve today\'s puzzle or play a game before the day ends to keep it:',
    dailyUrl,
    '',
    'These reminders are optional. Turn them off in your account settings:',
    accountUrl,
  ].join('\n');
}

/**
 * Sends one streak reminder through Resend. Returns false (without throwing)
 * when email delivery is not configured or the request fails.
 */
export async function sendStreakReminderEmail(params: StreakReminderEmailParams): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY?.trim() || '';
  const fromEmail = process.env.AUTH_FROM_EMAIL?.trim() || '';
  if (!apiKey || !fromEmail) {
    logWarn('streak_reminder_email_not_configured');
    return false;
  }

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [params.to],
        subject: `Your ${params.streakDays}-day ThaiChess streak is still alive`,
        text: buildStreakReminderEmailText(params),
      }),
    });
    return response.ok;
  } catch {
    return false;
  }
}
