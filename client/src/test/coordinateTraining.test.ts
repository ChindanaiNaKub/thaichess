import { describe, expect, it } from 'vitest';
import {
  ENGLISH_BOARD_FILES,
  THAI_BOARD_FILES,
  formatSquareLabel,
  parseCoordinateInput,
  type Language,
} from '@shared/boardNotation';
import {
  COORDINATE_ROUND_DURATION_MS,
  COORDINATE_START_DELAY_MS,
  clickCoordinateSquare,
  createIdleCoordinateRound,
  endCoordinateRound,
  pickTarget,
  resetCoordinateRound,
  resolveOrientation,
  startCoordinateRound,
  submitCoordinateName,
  tickCoordinateRound,
  type CoordinateRng,
  type CoordinateTrainingPreferences,
  type CoordinateTrainingRoundState,
} from '@shared/coordinateTraining';
import type { Position } from '@shared/types';

const ALL_SQUARES: Position[] = [];
for (let row = 0; row < 8; row += 1) {
  for (let col = 0; col < 8; col += 1) {
    ALL_SQUARES.push({ row, col });
  }
}

function sequenceRng(values: number[]): CoordinateRng {
  let index = 0;
  return () => {
    const value = values[index] ?? 0;
    index += 1;
    return value;
  };
}

function basePreferences(
  overrides: Partial<CoordinateTrainingPreferences> = {},
): CoordinateTrainingPreferences {
  return {
    mode: 'findSquare',
    timeControl: 'thirtySeconds',
    side: 'white',
    files: null,
    ranks: null,
    showCoordinates: true,
    showCoordinatesOnEverySquare: false,
    showPieces: true,
    ...overrides,
  };
}

function startPlaying(
  preferences: CoordinateTrainingPreferences,
  rng: CoordinateRng,
  now = 0,
): CoordinateTrainingRoundState {
  const delayed = startCoordinateRound(createIdleCoordinateRound(), preferences, now, rng);
  return tickCoordinateRound(delayed, now + COORDINATE_START_DELAY_MS, rng);
}

function playingState(state: CoordinateTrainingRoundState) {
  expect(state.status).toBe('playing');
  if (state.status !== 'playing') throw new Error('expected playing round');
  return state;
}

describe('coordinate notation', () => {
  it.each(['en', 'th'] as const)('round-trips all 64 squares in %s', (lang: Language) => {
    for (const square of ALL_SQUARES) {
      const label = formatSquareLabel(square, lang);
      expect(parseCoordinateInput(label, lang)).toEqual(square);
    }
  });

  it('uses Thai file letters and ranks numbered from one', () => {
    expect(formatSquareLabel({ row: 0, col: 0 }, 'th')).toBe(`${THAI_BOARD_FILES[0]}1`);
    expect(formatSquareLabel({ row: 7, col: 7 }, 'en')).toBe(`${ENGLISH_BOARD_FILES[7]}8`);
  });

  it('accepts Latin files and uppercase Latin in Thai mode', () => {
    expect(parseCoordinateInput('e4', 'th')).toEqual({ row: 3, col: 4 });
    expect(parseCoordinateInput('E4', 'th')).toEqual({ row: 3, col: 4 });
    expect(parseCoordinateInput('  H1  ', 'en')).toEqual({ row: 0, col: 7 });
  });

  it('rejects invalid or out-of-range input', () => {
    expect(parseCoordinateInput('4e', 'en')).toBeNull();
    expect(parseCoordinateInput('', 'en')).toBeNull();
    expect(parseCoordinateInput('e9', 'en')).toBeNull();
    expect(parseCoordinateInput('zz', 'en')).toBeNull();
    expect(parseCoordinateInput('e', 'en')).toBeNull();
    expect(parseCoordinateInput('e44', 'en')).toBeNull();
    expect(parseCoordinateInput('ก1', 'en')).toBeNull();
  });
});

describe('pickTarget', () => {
  it('treats empty and null filters as the full board', () => {
    const previous = { row: 3, col: 4 };
    const fromNull = pickTarget({
      previous,
      files: null,
      ranks: null,
      rng: sequenceRng([0.1, 0, 0]),
    });
    const fromEmpty = pickTarget({
      previous,
      files: [],
      ranks: [],
      rng: sequenceRng([0.1, 0, 0]),
    });
    expect(fromEmpty).toEqual(fromNull);
    expect(fromNull.col).toBeGreaterThanOrEqual(0);
    expect(fromNull.col).toBeLessThanOrEqual(7);
  });

  it('keeps picks inside file and rank filters', () => {
    const rng = sequenceRng(Array.from({ length: 90 }, (_, index) => (index % 10) / 10));
    for (let step = 0; step < 30; step += 1) {
      const square = pickTarget({
        previous: { row: 0, col: 0 },
        files: [1, 2],
        ranks: [6, 7],
        rng,
      });
      expect([1, 2]).toContain(square.col);
      expect([6, 7]).toContain(square.row);
    }
  });

  it('drops the previous file or rank when more than one remains', () => {
    const previous = { row: 3, col: 4 };
    for (let seed = 0; seed < 40; seed += 1) {
      const dropFile = seed % 2 === 0;
      const rng = sequenceRng([
        dropFile ? 0.1 : 0.9,
        ((seed * 3) % 10) / 10,
        ((seed * 7) % 10) / 10,
      ]);
      const next = pickTarget({ previous, files: null, ranks: null, rng });
      if (dropFile) expect(next.col).not.toBe(previous.col);
      else expect(next.row).not.toBe(previous.row);
    }
  });

  it('drops the remaining axis when only one file or rank is available', () => {
    const previous = { row: 3, col: 4 };
    const nextFromSingleFile = pickTarget({
      previous,
      files: [4],
      ranks: null,
      rng: sequenceRng([0.1, 0, 0]),
    });
    expect(nextFromSingleFile.col).toBe(4);
    expect(nextFromSingleFile.row).not.toBe(previous.row);

    const nextFromSingleRank = pickTarget({
      previous,
      files: null,
      ranks: [3],
      rng: sequenceRng([0.9, 0, 0]),
    });
    expect(nextFromSingleRank.row).toBe(3);
    expect(nextFromSingleRank.col).not.toBe(previous.col);
  });

  it('returns the only square in a single-square pool', () => {
    const only = { row: 5, col: 2 };
    for (let step = 0; step < 20; step += 1) {
      expect(pickTarget({
        previous: only,
        files: [2],
        ranks: [5],
        rng: sequenceRng([step / 20, 0.99, 0.99]),
      })).toEqual(only);
    }
  });
});

describe('coordinate round state', () => {
  it('resolves a random side from rng and keeps a fixed side', () => {
    expect(resolveOrientation('white', sequenceRng([0.9]))).toBe('white');
    expect(resolveOrientation('black', sequenceRng([0.1]))).toBe('black');
    expect(resolveOrientation('random', sequenceRng([0.1]))).toBe('white');
    expect(resolveOrientation('random', sequenceRng([0.9]))).toBe('black');
  });

  it('waits 1s after start before the first target', () => {
    const rng = sequenceRng([0.1, 0.2, 0.3, 0.4, 0.5, 0.6]);
    const delayed = startCoordinateRound(
      createIdleCoordinateRound(),
      basePreferences({ side: 'random' }),
      1_000,
      rng,
    );
    expect(delayed).toMatchObject({
      status: 'delaying',
      orientation: 'white',
      delayUntil: 1_000 + COORDINATE_START_DELAY_MS,
    });

    const stillWaiting = tickCoordinateRound(delayed, 1_999, rng);
    expect(stillWaiting.status).toBe('delaying');

    const playing = playingState(tickCoordinateRound(delayed, 2_000, rng));
    expect(playing.startedAt).toBe(2_000);
    expect(playing.correct).toBe(0);
    expect(playing.wrong).toBe(0);
  });

  it('increments score and advances to the previewed next square', () => {
    const rng = sequenceRng(Array.from({ length: 40 }, (_, index) => ((index * 3) % 10) / 10));
    const playing = playingState(startPlaying(basePreferences(), rng));
    const previewed = playing.next;
    const afterHit = playingState(clickCoordinateSquare(playing, playing.current, 1_000, rng));
    expect(afterHit.correct).toBe(1);
    expect(afterHit.wrong).toBe(0);
    expect(afterHit.current).toEqual(previewed);
    expect(afterHit.next).not.toEqual(previewed);
  });

  it('keeps the same targets after a miss', () => {
    const rng = sequenceRng(Array.from({ length: 40 }, (_, index) => ((index * 5) % 10) / 10));
    const playing = playingState(startPlaying(basePreferences(), rng));
    const miss = ALL_SQUARES.find((square) => (
      square.row !== playing.current.row || square.col !== playing.current.col
    ));
    if (!miss) throw new Error('expected a miss square');

    const afterMiss = playingState(clickCoordinateSquare(playing, miss, 1_000, rng));
    expect(afterMiss.correct).toBe(0);
    expect(afterMiss.wrong).toBe(1);
    expect(afterMiss.current).toEqual(playing.current);
    expect(afterMiss.next).toEqual(playing.next);
  });

  it('retries a wrong name without advancing', () => {
    const rng = sequenceRng(Array.from({ length: 40 }, (_, index) => ((index * 7) % 10) / 10));
    const playing = playingState(startPlaying(basePreferences({ mode: 'nameSquare' }), rng));
    const wrongLabel = formatSquareLabel(
      playing.current.col === 0 ? { row: playing.current.row, col: 1 } : { row: playing.current.row, col: 0 },
      'en',
    );
    const afterMiss = playingState(submitCoordinateName(playing, wrongLabel, 'en', 1_000, rng));
    expect(afterMiss.wrong).toBe(1);
    expect(afterMiss.current).toEqual(playing.current);
    expect(afterMiss.next).toEqual(playing.next);

    const afterHit = playingState(submitCoordinateName(
      afterMiss,
      formatSquareLabel(afterMiss.current, 'th'),
      'th',
      1_100,
      rng,
    ));
    expect(afterHit.correct).toBe(1);
    expect(afterHit.current).toEqual(playing.next);
  });

  it('ends a timed round at 30000ms from the playing timestamp', () => {
    const rng = sequenceRng(Array.from({ length: 20 }, () => 0.2));
    const playing = playingState(startPlaying(basePreferences({ timeControl: 'thirtySeconds' }), rng, 0));
    const deadline = playing.startedAt + COORDINATE_ROUND_DURATION_MS;
    const stillPlaying = tickCoordinateRound(playing, deadline - 1, rng);
    expect(stillPlaying.status).toBe('playing');

    const ended = tickCoordinateRound(playing, deadline, rng);
    expect(ended.status).toBe('ended');
    if (ended.status !== 'ended') throw new Error('expected ended round');
    expect(ended.result.durationMs).toBe(COORDINATE_ROUND_DURATION_MS);
    expect(ended.result.timeControl).toBe('thirtySeconds');
  });

  it('never expires an untimed round', () => {
    const rng = sequenceRng(Array.from({ length: 20 }, () => 0.3));
    const playing = playingState(startPlaying(basePreferences({ timeControl: 'untimed' }), rng, 0));
    const laterNow = playing.startedAt + COORDINATE_ROUND_DURATION_MS * 4;
    const later = tickCoordinateRound(playing, laterNow, rng);
    expect(later.status).toBe('playing');

    const ended = endCoordinateRound(later, laterNow);
    expect(ended.status).toBe('ended');
    if (ended.status !== 'ended') throw new Error('expected ended round');
    expect(ended.result.durationMs).toBe(laterNow - playing.startedAt);
  });

  it('resets score when a new round starts', () => {
    const rng = sequenceRng(Array.from({ length: 80 }, (_, index) => ((index * 2) % 10) / 10));
    const playing = playingState(startPlaying(basePreferences({ timeControl: 'untimed' }), rng, 0));
    const scored = playingState(clickCoordinateSquare(playing, playing.current, 1_000, rng));
    expect(scored.correct).toBe(1);

    const ended = endCoordinateRound(scored, 2_000);
    const delayed = startCoordinateRound(
      ended,
      basePreferences({ timeControl: 'untimed' }),
      3_000,
      rng,
    );
    const nextRound = playingState(tickCoordinateRound(delayed, 3_000 + COORDINATE_START_DELAY_MS, rng));
    expect(nextRound.correct).toBe(0);
    expect(nextRound.wrong).toBe(0);

    expect(resetCoordinateRound()).toEqual(createIdleCoordinateRound());
    expect(ended.status).toBe('ended');
  });
});
