import { queryOptions } from '@tanstack/react-query';
import {
  clearGuestPuzzleProgressRecords,
  getNowSeconds,
  mergePuzzleProgressRecords,
  readGuestPuzzleProgressRecords,
  recordsEqual,
} from '../lib/puzzleProgressStorage';
import { normalizePuzzleProgressRecords, type PuzzleProgressRecord } from '../lib/puzzleProgressSummary';

async function readJsonOrThrow(response: Response) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(typeof data.error === 'string' ? data.error : 'Request failed.');
  }
  return data;
}

export function parseRemoteProgress(data: unknown): PuzzleProgressRecord[] {
  if (data && typeof data === 'object') {
    const obj = data as Record<string, unknown>;
    if (Array.isArray(obj.progressRecords)) {
      return normalizePuzzleProgressRecords(obj.progressRecords as PuzzleProgressRecord[]);
    }

    if (Array.isArray(obj.completedPuzzleIds)) {
      const timestamp = getNowSeconds();
      return normalizePuzzleProgressRecords(
        (obj.completedPuzzleIds as number[]).map((puzzleId) => ({
          puzzleId: Number(puzzleId),
          lastPlayedAt: timestamp,
          completedAt: timestamp,
          attempts: 1,
          successes: 1,
          failures: 0,
        })),
      );
    }
  }

  return [];
}

export function puzzleProgressQueryKey(userId: string) {
  return ['puzzleProgress', userId] as const;
}

async function loadAuthenticatedPuzzleProgress(): Promise<PuzzleProgressRecord[]> {
  const guestRecords = readGuestPuzzleProgressRecords();
  const progressResponse = await fetch('/api/puzzle-progress');
  const progressData = await readJsonOrThrow(progressResponse);
  const remoteRecords = parseRemoteProgress(progressData);

  let mergedRecords = mergePuzzleProgressRecords(remoteRecords, guestRecords);
  const shouldSyncGuestProgress = guestRecords.length > 0 && !recordsEqual(remoteRecords, mergedRecords);

  if (shouldSyncGuestProgress) {
    const syncResponse = await fetch('/api/puzzle-progress/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ progressRecords: guestRecords }),
    });
    const syncData = await readJsonOrThrow(syncResponse);
    mergedRecords = parseRemoteProgress(syncData);
    clearGuestPuzzleProgressRecords();
  }

  return mergedRecords;
}

export function puzzleProgressQueryOptions(userId: string, enabled: boolean) {
  return queryOptions({
    queryKey: puzzleProgressQueryKey(userId),
    enabled,
    queryFn: loadAuthenticatedPuzzleProgress,
    staleTime: 30_000,
  });
}
