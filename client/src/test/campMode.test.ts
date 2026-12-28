import { describe, expect, it } from 'vitest';
import {
  CAMP_STARTING_RATING,
  campLevelForRating,
  campStyleToEnginePersona,
  computeCampEloChange,
  normalizeCampStyle,
} from '@shared/campMode';
import { simulateCampBout } from '@shared/campBout';
import { createInitialGameState, makeMove } from '@shared/engine';

describe('campMode', () => {
  it('clamps style sliders into bounds and snaps to the step', () => {
    const style = normalizeCampStyle('mat', { aggression: 5, caution: -3, trickiness: 1.03 });
    expect(style.aggression).toBe(2);
    expect(style.caution).toBe(0);
    expect(style.trickiness).toBeCloseTo(1.05, 5);
  });

  it('maps a camp rating to the nearest bot strength level', () => {
    expect(campLevelForRating(CAMP_STARTING_RATING)).toBe(3);
    expect(campLevelForRating(2260)).toBe(12);
    expect(campLevelForRating(100)).toBe(1);
  });

  it('computes symmetric Elo changes and rewards upsets more', () => {
    const favoriteWin = computeCampEloChange(1200, 1000, 'win');
    const underdogWin = computeCampEloChange(1000, 1200, 'win');
    expect(underdogWin.delta).toBeGreaterThan(favoriteWin.delta);
    expect(computeCampEloChange(1000, 1000, 'draw').delta).toBe(0);
  });

  it('maps an archetype and style onto the bot engine persona', () => {
    const persona = campStyleToEnginePersona('khao', { aggression: 0.5, caution: 1.75, trickiness: 0.25 }, 4);
    expect(persona).toMatchObject({
      level: 4,
      aggression: 0.5,
      caution: 1.75,
      trickiness: 0.25,
      development: 0.85,
      endgame: 1.4,
    });
  });
});

describe('simulateCampBout', () => {
  const baseOptions = {
    campArchetype: 'fimeu' as const,
    campStyle: { aggression: 1, caution: 1, trickiness: 1 },
    campLevel: 1,
    campColor: 'white' as const,
    opponentBotId: 'mae-mali',
    opponentLevel: 2,
    maxPlies: 24,
    moveBudgetMs: 12,
    seed: 424242,
  };

  it('plays a legal game and reports consistent stats', () => {
    const result = simulateCampBout(baseOptions);

    expect(result.moves.length).toBeGreaterThan(0);
    expect(result.moveCount).toBe(result.moves.length);

    let state = createInitialGameState(0, 0);
    for (const move of result.moves) {
      const next = makeMove(state, move.from, move.to);
      expect(next).not.toBeNull();
      state = next!;
    }
    expect(result.finalBoard).toEqual(state.board);
    expect(['win', 'loss', 'draw']).toContain(result.outcome);
    expect(result.campStats.captures).toBeGreaterThanOrEqual(0);
    expect(result.opponentStats.maxMaterialLead).toBeGreaterThanOrEqual(0);
    if (result.turningPoint) {
      expect(result.turningPoint.ply).toBeGreaterThan(0);
      expect(result.turningPoint.ply).toBeLessThanOrEqual(result.moves.length);
    }
    if (result.outcome === 'draw') {
      expect(result.turningPoint).toBeNull();
    }
  });

});
