import { describe, expect, it } from 'vitest';
import {
  advanceCampDailyStreak,
  computeCampTrainingGain,
  getNextCampSpecializationUnlock,
  getUnlockedCampSpecializations,
  isCampSpecializationUnlocked,
  summarizeCampDailyStreak,
} from '@shared/campTraining';
import {
  campStyleToEnginePersona,
  dailyHouseOpponent,
} from '@shared/campMode';

describe('camp training progression', () => {
  it('rewards wins more than draws and losses, and pays more for upsets', () => {
    const base = {
      campRating: 1000,
      opponentRating: 1000,
      mode: 'sparring' as const,
    };
    const win = computeCampTrainingGain({ ...base, outcome: 'win' });
    const draw = computeCampTrainingGain({ ...base, outcome: 'draw' });
    const loss = computeCampTrainingGain({ ...base, outcome: 'loss' });

    expect(win).toBeGreaterThan(draw);
    expect(draw).toBeGreaterThan(loss);

    const upset = computeCampTrainingGain({ ...base, outcome: 'win', opponentRating: 1200 });
    const expected = computeCampTrainingGain({ ...base, outcome: 'win', opponentRating: 800 });
    expect(upset).toBeGreaterThan(expected);

    const daily = computeCampTrainingGain({ ...base, outcome: 'win', mode: 'daily' });
    const sparring = computeCampTrainingGain({ ...base, outcome: 'win', mode: 'sparring' });
    expect(daily).toBeGreaterThan(sparring);
  });

  it('unlocks specializations at their training thresholds', () => {
    expect(getUnlockedCampSpecializations(0)).toEqual([]);
    expect(getUnlockedCampSpecializations(35)).toEqual(['opening']);
    expect(getUnlockedCampSpecializations(55)).toEqual(['opening', 'endgame', 'tactics']);
    expect(isCampSpecializationUnlocked('endgame', 54)).toBe(false);
    expect(isCampSpecializationUnlocked('endgame', 55)).toBe(true);
    expect(getNextCampSpecializationUnlock(0)).toEqual({ id: 'opening', unlockCost: 35, pointsNeeded: 35 });
    expect(getNextCampSpecializationUnlock(40)).toEqual({ id: 'tactics', unlockCost: 45, pointsNeeded: 5 });
    expect(getNextCampSpecializationUnlock(200)).toBeNull();
  });

  it('paces fresh camps to unlock every specialization within a short run of wins', () => {
    const equalWinGain = computeCampTrainingGain({
      outcome: 'win',
      campRating: 760,
      opponentRating: 760,
      mode: 'sparring',
    });
    expect(equalWinGain).toBe(12);
    expect(Math.ceil(35 / equalWinGain)).toBeLessThanOrEqual(3);
    expect(Math.ceil(55 / equalWinGain)).toBeLessThanOrEqual(5);
  });

  it('applies specialization bonuses and trade-offs to the engine persona', () => {
    const style = { aggression: 1, caution: 1, trickiness: 1 };
    const base = campStyleToEnginePersona('fimeu', style, 5);
    const opening = campStyleToEnginePersona('fimeu', style, 5, 'opening');
    const endgame = campStyleToEnginePersona('fimeu', style, 5, 'endgame');
    const tactics = campStyleToEnginePersona('fimeu', style, 5, 'tactics');

    expect(base.specialization).toBeUndefined();
    expect(opening.development).toBeGreaterThan(base.development);
    expect(opening.endgame).toBeLessThan(base.endgame);
    expect(opening.specialization).toBe('opening');

    expect(endgame.endgame).toBeGreaterThan(base.endgame);
    expect(endgame.development).toBeLessThan(base.development);
    expect(endgame.specialization).toBe('endgame');

    expect(tactics.trickiness).toBeGreaterThan(base.trickiness);
    expect(tactics.caution).toBeLessThan(base.caution);
    expect(tactics.specialization).toBe('tactics');
  });

  it('keeps the daily streak on consecutive days and resets after a gap', () => {
    const day1 = advanceCampDailyStreak({ currentStreak: 0, longestStreak: 0, lastDay: null }, '2026-12-01');
    expect(day1).toEqual({ currentStreak: 1, longestStreak: 1, lastDay: '2026-12-01' });

    const sameDay = advanceCampDailyStreak(day1, '2026-12-01');
    expect(sameDay).toEqual(day1);

    const day2 = advanceCampDailyStreak(day1, '2026-12-02');
    expect(day2).toEqual({ currentStreak: 2, longestStreak: 2, lastDay: '2026-12-02' });

    const afterGap = advanceCampDailyStreak(day2, '2026-12-05');
    expect(afterGap).toEqual({ currentStreak: 1, longestStreak: 2, lastDay: '2026-12-05' });

    const backdated = advanceCampDailyStreak(afterGap, '2026-12-03');
    expect(backdated).toEqual(afterGap);
  });

  it('summarizes an active streak and lets a missed day lapse it', () => {
    const record = { currentStreak: 3, longestStreak: 5, lastDay: '2026-12-03' };
    expect(summarizeCampDailyStreak(record, '2026-12-03')).toMatchObject({
      currentStreak: 3,
      longestStreak: 5,
      qualifiedToday: true,
    });
    expect(summarizeCampDailyStreak(record, '2026-12-04')).toMatchObject({
      currentStreak: 3,
      qualifiedToday: false,
    });
    expect(summarizeCampDailyStreak(record, '2026-12-06')).toMatchObject({
      currentStreak: 0,
      longestStreak: 5,
      qualifiedToday: false,
    });
  });

  it('picks a deterministic daily opponent near the camp level', () => {
    const first = dailyHouseOpponent('camp-1', '2026-12-28', 3);
    const second = dailyHouseOpponent('camp-1', '2026-12-28', 3);
    expect(first).toEqual(second);
    expect(Math.abs(first.level - 3)).toBeLessThanOrEqual(2);
  });
});
