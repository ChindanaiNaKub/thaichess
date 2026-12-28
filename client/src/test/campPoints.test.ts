import { describe, expect, it } from 'vitest';
import {
  CAMP_DAILY_STREAK_BONUS_CAP,
  CAMP_FIXTURE_MAX_STAKE,
  CAMP_FIXTURE_MIN_STAKE,
  computeDailyBoutPoints,
  fixtureBetCreditReason,
  fixtureBetPayout,
  fixtureBetStatusForOutcome,
  isValidFixtureStake,
} from '@shared/campPoints';

describe('camp site points', () => {
  it('awards daily bout points with a capped streak bonus', () => {
    expect(computeDailyBoutPoints('win', 1)).toBe(15);
    expect(computeDailyBoutPoints('draw', 1)).toBe(10);
    expect(computeDailyBoutPoints('loss', 1)).toBe(6);
    expect(computeDailyBoutPoints('win', 3)).toBe(19);
    expect(computeDailyBoutPoints('win', 20)).toBe(15 + CAMP_DAILY_STREAK_BONUS_CAP);
  });

  it('pays fixture bets at even money and refunds draws', () => {
    expect(fixtureBetPayout(10, 'win')).toBe(20);
    expect(fixtureBetPayout(10, 'draw')).toBe(10);
    expect(fixtureBetPayout(10, 'loss')).toBe(0);
    expect(fixtureBetStatusForOutcome('win')).toBe('won');
    expect(fixtureBetStatusForOutcome('draw')).toBe('push');
    expect(fixtureBetStatusForOutcome('loss')).toBe('lost');
    expect(fixtureBetCreditReason('draw')).toBe('fixture_refund');
    expect(fixtureBetCreditReason('win')).toBe('fixture_payout');
  });

  it('validates stake bounds', () => {
    expect(isValidFixtureStake(CAMP_FIXTURE_MIN_STAKE)).toBe(true);
    expect(isValidFixtureStake(CAMP_FIXTURE_MAX_STAKE)).toBe(true);
    expect(isValidFixtureStake(CAMP_FIXTURE_MIN_STAKE - 1)).toBe(false);
    expect(isValidFixtureStake(CAMP_FIXTURE_MAX_STAKE + 1)).toBe(false);
    expect(isValidFixtureStake(10.5)).toBe(false);
  });
});
