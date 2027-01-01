import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  listStreakReminderCandidates: vi.fn(),
  markStreakReminderSent: vi.fn(),
  claimStreakReminder: vi.fn(),
  releaseStreakReminderClaim: vi.fn(),
  sendStreakReminderEmail: vi.fn(),
  isStreakReminderEmailConfigured: vi.fn(() => true),
}));

vi.mock('../database', () => ({
  listStreakReminderCandidates: mocks.listStreakReminderCandidates,
  markStreakReminderSent: mocks.markStreakReminderSent,
  claimStreakReminder: mocks.claimStreakReminder,
  releaseStreakReminderClaim: mocks.releaseStreakReminderClaim,
}));

vi.mock('../streakReminderEmail', () => ({
  sendStreakReminderEmail: mocks.sendStreakReminderEmail,
  isStreakReminderEmailConfigured: mocks.isStreakReminderEmailConfigured,
}));

import { runStreakReminderPass } from '../streakReminderJob';

const now = new Date('2026-12-28T12:00:00Z');

function candidate(overrides: Record<string, unknown> = {}) {
  return {
    userId: 'user-1',
    email: 'player@example.com',
    name: 'Player',
    enabled: true,
    hour: 19,
    timezoneOffsetMinutes: 420,
    lastSentDay: null,
    currentStreak: 4,
    lastDay: '2026-12-27',
    ...overrides,
  };
}

describe('runStreakReminderPass', () => {
  beforeEach(() => {
    mocks.listStreakReminderCandidates.mockReset();
    mocks.markStreakReminderSent.mockReset();
    mocks.claimStreakReminder.mockReset();
    mocks.claimStreakReminder.mockResolvedValue(true);
    mocks.releaseStreakReminderClaim.mockReset();
    mocks.sendStreakReminderEmail.mockReset();
    mocks.sendStreakReminderEmail.mockResolvedValue(true);
    mocks.isStreakReminderEmailConfigured.mockReturnValue(true);
  });

  it('sends one reminder to a due user and marks the local day', async () => {
    mocks.listStreakReminderCandidates.mockResolvedValue([candidate()]);

    expect(await runStreakReminderPass(now)).toBe(1);
    expect(mocks.sendStreakReminderEmail).toHaveBeenCalledTimes(1);
    expect(mocks.sendStreakReminderEmail).toHaveBeenCalledWith({
      to: 'player@example.com',
      streakDays: 4,
      siteUrl: expect.stringMatching(/^https?:\/\//),
    });
    expect(mocks.markStreakReminderSent).toHaveBeenCalledWith('user-1', '2026-12-28');
  });

  it('skips users outside their hour, already reminded, or safe for today', async () => {
    mocks.listStreakReminderCandidates.mockResolvedValue([
      candidate({ userId: 'wrong-hour', hour: 20 }),
      candidate({ userId: 'already-sent', lastSentDay: '2026-12-28' }),
      candidate({ userId: 'already-played', lastDay: '2026-12-28' }),
      candidate({ userId: 'lapsed', lastDay: '2026-12-20' }),
      candidate({ userId: 'disabled', enabled: false }),
    ]);

    expect(await runStreakReminderPass(now)).toBe(0);
    expect(mocks.sendStreakReminderEmail).not.toHaveBeenCalled();
    expect(mocks.markStreakReminderSent).not.toHaveBeenCalled();
  });

  it('does not mark the day as sent when delivery fails', async () => {
    mocks.listStreakReminderCandidates.mockResolvedValue([candidate()]);
    mocks.sendStreakReminderEmail.mockResolvedValue(false);

    expect(await runStreakReminderPass(now)).toBe(0);
    expect(mocks.markStreakReminderSent).not.toHaveBeenCalled();
  });

  it('does nothing when email delivery is not configured', async () => {
    mocks.isStreakReminderEmailConfigured.mockReturnValue(false);
    mocks.listStreakReminderCandidates.mockResolvedValue([candidate()]);

    expect(await runStreakReminderPass(now)).toBe(0);
    expect(mocks.listStreakReminderCandidates).not.toHaveBeenCalled();
  });
});
