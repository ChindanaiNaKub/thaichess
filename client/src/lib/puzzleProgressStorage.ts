import { readLocalStorage, removeLocalStorage, writeLocalStorage } from './safeStorage';
import { normalizePuzzleProgressRecords, type PuzzleProgressRecord } from './puzzleProgressSummary';

const LEGACY_COMPLETED_PUZZLES_KEY = 'completedPuzzles';
const GUEST_COMPLETED_PUZZLES_KEY = 'completedPuzzlesGuest';
const LEGACY_GUEST_PUZZLE_PROGRESS_KEY = 'puzzleProgressGuest';
const GUEST_PUZZLE_PROGRESS_KEY = 'puzzleProgressGuest:v1';

export function getNowSeconds(): number {
  return Math.floor(Date.now() / 1000);
}

function normalizePuzzleIds(puzzleIds: number[]): number[] {
  const normalized: number[] = [];
  for (const puzzleId of puzzleIds) {
    const value = Number(puzzleId);
    if (Number.isInteger(value) && value > 0) {
      normalized.push(value);
    }
  }
  return Array.from(new Set(normalized)).sort((a, b) => a - b);
}

export function mergePuzzleProgressRecords(...recordSets: PuzzleProgressRecord[][]): PuzzleProgressRecord[] {
  return normalizePuzzleProgressRecords(recordSets.flat());
}

export function getCompletedPuzzleIds(records: PuzzleProgressRecord[]): number[] {
  const completedIds: number[] = [];
  for (const record of records) {
    if (record.completedAt !== null) {
      completedIds.push(record.puzzleId);
    }
  }
  return normalizePuzzleIds(completedIds);
}

function readStoredPuzzleIds(key: string): number[] {
  const raw = readLocalStorage(key);
  if (!raw) return [];

  try {
    return normalizePuzzleIds(JSON.parse(raw) as number[]);
  } catch {
    return [];
  }
}

function readStoredPuzzleProgressRecords(key: string): PuzzleProgressRecord[] {
  const raw = readLocalStorage(key);
  if (!raw) return [];

  try {
    return normalizePuzzleProgressRecords(JSON.parse(raw) as PuzzleProgressRecord[]);
  } catch {
    return [];
  }
}

export function writeGuestPuzzleProgressRecords(records: PuzzleProgressRecord[]): void {
  writeLocalStorage(
    GUEST_PUZZLE_PROGRESS_KEY,
    JSON.stringify(normalizePuzzleProgressRecords(records)),
  );
}

export function clearGuestPuzzleProgressRecords(): void {
  removeLocalStorage(GUEST_PUZZLE_PROGRESS_KEY);
  removeLocalStorage(LEGACY_GUEST_PUZZLE_PROGRESS_KEY);
  removeLocalStorage(GUEST_COMPLETED_PUZZLES_KEY);
  removeLocalStorage(LEGACY_COMPLETED_PUZZLES_KEY);
}

export function readGuestPuzzleProgressRecords(): PuzzleProgressRecord[] {
  let guestRecords = readStoredPuzzleProgressRecords(GUEST_PUZZLE_PROGRESS_KEY);
  if (!guestRecords.length) {
    const legacyRecords = readStoredPuzzleProgressRecords(LEGACY_GUEST_PUZZLE_PROGRESS_KEY);
    if (legacyRecords.length) {
      writeGuestPuzzleProgressRecords(legacyRecords);
      removeLocalStorage(LEGACY_GUEST_PUZZLE_PROGRESS_KEY);
      guestRecords = legacyRecords;
    }
  }

  const guestIds = readStoredPuzzleIds(GUEST_COMPLETED_PUZZLES_KEY);
  const legacyIds = readStoredPuzzleIds(LEGACY_COMPLETED_PUZZLES_KEY);
  const completedIds = normalizePuzzleIds([...guestIds, ...legacyIds]);

  if (!completedIds.length) {
    return guestRecords;
  }

  const migrationTimestamp = getNowSeconds();
  const mergedRecords = mergePuzzleProgressRecords(
    guestRecords,
    completedIds.map((puzzleId) => ({
      puzzleId,
      lastPlayedAt: migrationTimestamp,
      completedAt: migrationTimestamp,
      attempts: 1,
      successes: 1,
      failures: 0,
    })),
  );

  writeGuestPuzzleProgressRecords(mergedRecords);
  removeLocalStorage(GUEST_COMPLETED_PUZZLES_KEY);
  removeLocalStorage(LEGACY_COMPLETED_PUZZLES_KEY);
  return mergedRecords;
}

export function recordsEqual(a: PuzzleProgressRecord[], b: PuzzleProgressRecord[]): boolean {
  if (a.length !== b.length) return false;

  return a.every((record, index) => {
    const other = b[index];
    return record.puzzleId === other.puzzleId
      && record.lastPlayedAt === other.lastPlayedAt
      && record.completedAt === other.completedAt
      && record.attempts === other.attempts
      && record.successes === other.successes
      && record.failures === other.failures;
  });
}
