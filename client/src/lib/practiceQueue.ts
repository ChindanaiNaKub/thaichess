import type { TimeControl } from '@shared/types';

export interface PracticeQueueSession {
  timeControl: TimeControl;
  startedAt: number;
}

/**
 * Set when the player takes the practice-bot fallback from quick play while
 * still queued for a human opponent. The bot screen reads it to keep the
 * search alive and hand the player over the moment a real match appears.
 */
let current: PracticeQueueSession | null = null;

export function startPracticeQueue(timeControl: TimeControl) {
  current = { timeControl, startedAt: Date.now() };
}

export function readPracticeQueue(): PracticeQueueSession | null {
  return current;
}

export function clearPracticeQueue() {
  current = null;
}
