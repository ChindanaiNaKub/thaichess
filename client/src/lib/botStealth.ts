/**
 * Bot stealth utilities for human-like bot behavior
 * Makes bot opponents feel like real human players through stealth naming
 * and realistic behavior patterns.
 */

/**
 * Array of 20 human-like guest names for bot stealth mode.
 * Names follow patterns commonly seen in online gaming platforms.
 */
export const GUEST_NAMES: readonly string[] = [
  'Guest_4729',
  'Guest_8153',
  'Player_2847',
  'Player_6391',
  'Guest_1528',
  'Guest_9034',
  'Player_4716',
  'Player_8205',
  'Guest_3672',
  'Guest_5948',
  'Player_1384',
  'Player_7562',
  'Guest_4209',
  'Guest_6813',
  'Player_9537',
  'Player_2046',
  'Guest_7391',
  'Guest_1856',
  'Player_5728',
  'Player_3194',
];

/**
 * Returns a random name from the GUEST_NAMES array.
 * @returns A random guest name string
 */
export function getRandomGuestName(): string {
  const randomIndex = Math.floor(Math.random() * GUEST_NAMES.length);
  return GUEST_NAMES[randomIndex];
}

/**
 * Returns a random name from GUEST_NAMES that is not in the exclude list.
 * If all names are excluded, returns a random name from the full list.
 * @param exclude - Array of names to exclude from selection
 * @returns A random guest name not in the exclude list
 */
export function getRandomGuestNameExcluding(exclude: string[]): string {
  const excludeSet = new Set(exclude);
  const availableNames = GUEST_NAMES.filter((name) => !excludeSet.has(name));

  if (availableNames.length === 0) {
    // Fallback: return any random name if all are excluded
    return getRandomGuestName();
  }

  const randomIndex = Math.floor(Math.random() * availableNames.length);
  return availableNames[randomIndex];
}

/**
 * Calculates a realistic thinking delay for bot moves based on move number and difficulty.
 * 
 * Formula:
 * - Base delay: 800ms + (difficulty * 250ms)
 * - Add random variance: 0-1500ms
 * - Opening moves (0-4): 40% faster
 * - Complex positions (20-40): 50% longer
 * 
 * @param moveNumber - The current move number (0-indexed)
 * @param difficulty - Bot difficulty level (1-10)
 * @returns Delay in milliseconds
 */
export function getBotThinkingDelay(moveNumber: number, difficulty: number): number {
  // Base delay calculation
  const baseDelay = 800 + (difficulty * 250);
  
  // Random variance: 0-1500ms
  const variance = Math.floor(Math.random() * 1501);
  
  let delay = baseDelay + variance;
  
  // Opening moves (0-4): 40% faster
  if (moveNumber >= 0 && moveNumber <= 4) {
    delay = Math.floor(delay * 0.6);
  }
  
  // Complex positions (20-40): 50% longer
  if (moveNumber >= 20 && moveNumber <= 40) {
    delay = Math.floor(delay * 1.5);
  }
  
  return delay;
}

/**
 * Determines whether to show "thinking" status indicator.
 * 
 * Rules:
 * - Early moves (0-15): 30% chance
 * - Later moves (16+): 70% chance
 * 
 * @param moveNumber - The current move number (0-indexed)
 * @returns Boolean indicating whether to show thinking status
 */
export function shouldShowThinking(moveNumber: number): boolean {
  const chance = moveNumber <= 15 ? 0.3 : 0.7;
  return Math.random() < chance;
}
