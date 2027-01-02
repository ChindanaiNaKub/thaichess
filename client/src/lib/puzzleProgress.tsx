import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { captureProductEvent } from './analytics';
import { useAuth } from './auth';
import { qualifyDailyActivity } from './dailyStreak';
import {
  getCompletedPuzzleIds,
  getNowSeconds,
  mergePuzzleProgressRecords,
  readGuestPuzzleProgressRecords,
  writeGuestPuzzleProgressRecords,
} from './puzzleProgressStorage';
import { parseRemoteProgress, puzzleProgressQueryKey, puzzleProgressQueryOptions } from '../queries/puzzleProgress';
import {
  getPuzzleProgressSummary,
  type PuzzleProgressRecord,
  type PuzzleProgressSummary,
} from './puzzleProgressSummary';

export type { PuzzleProgressActivity, PuzzleProgressRecord, PuzzleProgressSummary } from './puzzleProgressSummary';

interface PuzzleProgressContextValue {
  progressRecords: PuzzleProgressRecord[];
  completedPuzzleIds: number[];
  completedPuzzleSet: Set<number>;
  loading: boolean;
  recordPuzzleVisited: (puzzleId: number) => Promise<void>;
  recordPuzzleFailed: (puzzleId: number) => Promise<void>;
  markPuzzleCompleted: (puzzleId: number) => Promise<void>;
}

const PuzzleProgressContext = createContext<PuzzleProgressContextValue | null>(null);
const EMPTY_PROGRESS_RECORDS: PuzzleProgressRecord[] = [];

async function readJsonOrThrow(response: Response) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(typeof data.error === 'string' ? data.error : 'Request failed.');
  }
  return data;
}

function recordPuzzleVisit(records: PuzzleProgressRecord[], puzzleId: number, timestamp = getNowSeconds()): PuzzleProgressRecord[] {
  const existing = records.find(record => record.puzzleId === puzzleId);
  return mergePuzzleProgressRecords(records, [{
    puzzleId,
    lastPlayedAt: timestamp,
    completedAt: existing?.completedAt ?? null,
    attempts: 0,
    successes: 0,
    failures: 0,
  }]);
}

function recordPuzzleCompletion(records: PuzzleProgressRecord[], puzzleId: number, timestamp = getNowSeconds()): PuzzleProgressRecord[] {
  return mergePuzzleProgressRecords(records, [{
    puzzleId,
    lastPlayedAt: timestamp,
    completedAt: timestamp,
    attempts: 1,
    successes: 1,
    failures: 0,
  }]);
}

function recordPuzzleFailure(records: PuzzleProgressRecord[], puzzleId: number, timestamp = getNowSeconds()): PuzzleProgressRecord[] {
  const existing = records.find(record => record.puzzleId === puzzleId);
  return mergePuzzleProgressRecords(records, [{
    puzzleId,
    lastPlayedAt: timestamp,
    completedAt: existing?.completedAt ?? null,
    attempts: 1,
    successes: 0,
    failures: 1,
  }]);
}

export function PuzzleProgressProvider({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const queryClient = useQueryClient();
  const [guestRecords, setGuestRecords] = useState<PuzzleProgressRecord[]>(() => readGuestPuzzleProgressRecords());

  const remoteQuery = useQuery(puzzleProgressQueryOptions(user?.id ?? '', !authLoading && Boolean(user?.id)));

  const progressRecords = !user
    ? guestRecords
    : (remoteQuery.data ?? (remoteQuery.isPending ? guestRecords : EMPTY_PROGRESS_RECORDS));
  const loading = authLoading || (Boolean(user) && remoteQuery.isPending);
  const progressRecordsRef = useRef(progressRecords);

  useEffect(() => {
    progressRecordsRef.current = progressRecords;
  }, [progressRecords]);

  const applyRecords = useCallback((nextRecords: PuzzleProgressRecord[]) => {
    progressRecordsRef.current = nextRecords;
    if (user?.id) {
      queryClient.setQueryData(puzzleProgressQueryKey(user.id), nextRecords);
      return;
    }
    setGuestRecords(nextRecords);
  }, [queryClient, user]);

  const recordPuzzleVisited = useCallback(async (puzzleId: number) => {
    const normalizedPuzzleId = Number(puzzleId);
    if (!Number.isInteger(normalizedPuzzleId) || normalizedPuzzleId <= 0) return;

    const nextRecords = recordPuzzleVisit(progressRecordsRef.current, normalizedPuzzleId);
    applyRecords(nextRecords);

    if (!user) {
      writeGuestPuzzleProgressRecords(nextRecords);
      return;
    }

    try {
      const response = await fetch('/api/puzzle-progress/visit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ puzzleId: normalizedPuzzleId }),
      });
      const data = await readJsonOrThrow(response);
      applyRecords(parseRemoteProgress(data));
    } catch {
      applyRecords(nextRecords);
    }
  }, [applyRecords, user]);

  const markPuzzleCompleted = useCallback(async (puzzleId: number) => {
    const normalizedPuzzleId = Number(puzzleId);
    if (!Number.isInteger(normalizedPuzzleId) || normalizedPuzzleId <= 0) return;

    const nextRecords = recordPuzzleCompletion(progressRecordsRef.current, normalizedPuzzleId);
    applyRecords(nextRecords);
    void captureProductEvent('puzzle_complete', { puzzle_id: normalizedPuzzleId });

    if (!user) {
      writeGuestPuzzleProgressRecords(nextRecords);
      return;
    }

    try {
      const response = await fetch('/api/puzzle-progress/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ puzzleId: normalizedPuzzleId }),
      });
      const data = await readJsonOrThrow(response);
      applyRecords(parseRemoteProgress(data));
      void qualifyDailyActivity('puzzle');
    } catch {
      applyRecords(nextRecords);
    }
  }, [applyRecords, user]);

  const recordPuzzleFailed = useCallback(async (puzzleId: number) => {
    const normalizedPuzzleId = Number(puzzleId);
    if (!Number.isInteger(normalizedPuzzleId) || normalizedPuzzleId <= 0) return;

    const nextRecords = recordPuzzleFailure(progressRecordsRef.current, normalizedPuzzleId);
    applyRecords(nextRecords);

    if (!user) {
      writeGuestPuzzleProgressRecords(nextRecords);
      return;
    }

    try {
      const response = await fetch('/api/puzzle-progress/attempt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ puzzleId: normalizedPuzzleId, succeeded: false }),
      });
      const data = await readJsonOrThrow(response);
      applyRecords(parseRemoteProgress(data));
    } catch {
      applyRecords(nextRecords);
    }
  }, [applyRecords, user]);

  const completedPuzzleIds = useMemo(() => getCompletedPuzzleIds(progressRecords), [progressRecords]);

  const value = useMemo<PuzzleProgressContextValue>(() => ({
    progressRecords,
    completedPuzzleIds,
    completedPuzzleSet: new Set(completedPuzzleIds),
    loading,
    recordPuzzleVisited,
    recordPuzzleFailed,
    markPuzzleCompleted,
  }), [completedPuzzleIds, loading, markPuzzleCompleted, progressRecords, recordPuzzleFailed, recordPuzzleVisited]);

  return (
    <PuzzleProgressContext.Provider value={value}>
      {children}
    </PuzzleProgressContext.Provider>
  );
}

export function usePuzzleProgress() {
  const context = useContext(PuzzleProgressContext);
  if (!context) {
    throw new Error('usePuzzleProgress must be used within a PuzzleProgressProvider');
  }
  return context;
}

export function usePuzzleProgressSummary(): PuzzleProgressSummary {
  const { progressRecords } = usePuzzleProgress();
  return useMemo(() => getPuzzleProgressSummary(progressRecords), [progressRecords]);
}
