import { describe, expect, it } from 'vitest';
import {
  divisionAfterWeek,
  getIsoWeekKey,
  invertOutcome,
  leaguePointsForOutcome,
} from '@shared/campLeague';

describe('campLeague', () => {
  it('computes ISO week keys', () => {
    expect(getIsoWeekKey(new Date('2026-12-28T06:00:00Z'))).toBe('2026-W53');
    expect(getIsoWeekKey(new Date('2026-01-01T00:00:00Z'))).toBe('2026-W01');
    expect(getIsoWeekKey(new Date('2024-01-01T00:00:00Z'))).toBe('2024-W01');
  });

  it('awards league points for each outcome', () => {
    expect(leaguePointsForOutcome('win')).toBe(3);
    expect(leaguePointsForOutcome('draw')).toBe(1);
    expect(leaguePointsForOutcome('loss')).toBe(0);
    expect(invertOutcome('win')).toBe('loss');
    expect(invertOutcome('draw')).toBe('draw');
  });

  it('promotes the top quarter and relegates the bottom quarter once a division has enough camps', () => {
    expect(divisionAfterWeek({ division: 1, rank: 1, total: 8, minCamps: 4 })).toEqual({
      division: 2,
      promoted: true,
      relegated: false,
    });
    expect(divisionAfterWeek({ division: 2, rank: 8, total: 8, minCamps: 4 })).toEqual({
      division: 1,
      promoted: false,
      relegated: true,
    });
    expect(divisionAfterWeek({ division: 2, rank: 4, total: 8, minCamps: 4 })).toEqual({
      division: 2,
      promoted: false,
      relegated: false,
    });
    expect(divisionAfterWeek({ division: 3, rank: 1, total: 8, maxDivision: 3 })).toEqual({
      division: 3,
      promoted: false,
      relegated: false,
    });
  });

  it('does not move camps when the division is too small', () => {
    expect(divisionAfterWeek({ division: 1, rank: 1, total: 3 })).toEqual({
      division: 1,
      promoted: false,
      relegated: false,
    });
  });
});
