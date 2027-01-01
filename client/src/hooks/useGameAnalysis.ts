import { useEffect, useMemo, useRef, useState } from 'react';
import type { AnalysisProgress, GameAnalysis, GameAnalysisRequest } from '@shared/analysis';
import {
  DEFAULT_GAME_ANALYSIS_MOVETIME_MS,
  getContentGameAnalysisCacheKey,
  readCachedGameAnalysis,
  writeCachedGameAnalysis,
} from '../lib/analysisCache';
import type { WorkerResponse } from '../workers/analysisWorker';

interface UseGameAnalysisOptions extends GameAnalysisRequest {
  enabled: boolean;
}

interface UseGameAnalysisResult {
  analysis: GameAnalysis | null;
  analyzing: boolean;
  progress: AnalysisProgress | null;
  error: string | null;
}

export function useGameAnalysis(options: UseGameAnalysisOptions): UseGameAnalysisResult {
  const {
    enabled,
    analysisId,
    moves,
    movetimeMs = DEFAULT_GAME_ANALYSIS_MOVETIME_MS,
    depth = 2,
    rulesProfile,
  } = options;
  const workerRef = useRef<Worker | null>(null);
  const runKeyRef = useRef<string | null>(null);
  const [analysis, setAnalysis] = useState<GameAnalysis | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [progress, setProgress] = useState<AnalysisProgress | null>(null);
  const [error, setError] = useState<string | null>(null);

  const cacheKey = useMemo(() => (
    getContentGameAnalysisCacheKey({
      moves,
      rulesProfile,
      movetimeMs,
    })
  ), [movetimeMs, moves, rulesProfile]);
  const canUseWorker = typeof Worker !== 'undefined';

  useEffect(() => {
    return () => {
      workerRef.current?.terminate();
      workerRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!enabled || moves.length === 0) {
      workerRef.current?.terminate();
      workerRef.current = null;
      runKeyRef.current = null;
      setAnalysis(null);
      setAnalyzing(false);
      setProgress(null);
      setError(null);
      return;
    }

    if (!canUseWorker) {
      workerRef.current?.terminate();
      workerRef.current = null;
      runKeyRef.current = cacheKey;
      setAnalysis(null);
      setAnalyzing(false);
      setProgress(null);
      setError(null);
      return;
    }

    if (runKeyRef.current === cacheKey && analysis) {
      return;
    }

    const cached = readCachedGameAnalysis(cacheKey);
    if (cached && cached.moves?.length === moves.length) {
      runKeyRef.current = cacheKey;
      setAnalysis(cached);
      setAnalyzing(false);
      setProgress(null);
      setError(null);
      return;
    }

    runKeyRef.current = cacheKey;
    setAnalysis(null);
    setAnalyzing(true);
    setProgress(null);
    setError(null);

    workerRef.current?.terminate();
    const worker = new Worker(new URL('../workers/analysisWorker.ts', import.meta.url), { type: 'module' });
    workerRef.current = worker;

    worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
      const message = event.data;

      if (message.type === 'progress') {
        setProgress({ ...message.progress });
        return;
      }

      if (message.type === 'result') {
        writeCachedGameAnalysis(cacheKey, message.analysis);
        setAnalysis(message.analysis);
        setAnalyzing(false);
        setProgress(null);
        setError(null);
        worker.terminate();
        if (workerRef.current === worker) workerRef.current = null;
        return;
      }

      setAnalyzing(false);
      setProgress(null);
      setError(message.message || 'Analysis failed');
      worker.terminate();
      if (workerRef.current === worker) workerRef.current = null;
    };

    worker.postMessage({
      type: 'analyze',
      analysisId,
      moves,
      movetimeMs,
      depth,
      rulesProfile,
    });

    return () => {
      worker.terminate();
      if (workerRef.current === worker) workerRef.current = null;
    };
  }, [analysis, analysisId, cacheKey, canUseWorker, depth, enabled, movetimeMs, moves, rulesProfile]);

  return {
    analysis,
    analyzing,
    progress,
    error,
  };
}
