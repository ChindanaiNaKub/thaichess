export type TimePace = 'bullet' | 'blitz' | 'rapid' | 'classical';

export const TIME_PACE_ORDER: TimePace[] = ['bullet', 'blitz', 'rapid', 'classical'];

const PRESET_PACE_BY_TIME_CONTROL: Record<string, TimePace> = {
  '60:0': 'bullet',
  '180:0': 'blitz',
  '180:2': 'blitz',
  '300:0': 'blitz',
  '300:3': 'rapid',
  '600:0': 'rapid',
  '600:5': 'rapid',
  '900:10': 'classical',
  '1800:0': 'classical',
};

/** Map any clock to one of the four Makruk paces; known presets match exactly. */
export function getTimeControlPace(initial: number, increment: number): TimePace {
  const exact = PRESET_PACE_BY_TIME_CONTROL[`${initial}:${increment}`];
  if (exact) return exact;

  const minutes = initial / 60;
  if (minutes <= 2) return 'bullet';
  if (minutes <= 5) return 'blitz';
  if (minutes <= 10) return 'rapid';
  return 'classical';
}

export function isTimePace(value: unknown): value is TimePace {
  return value === 'bullet' || value === 'blitz' || value === 'rapid' || value === 'classical';
}
