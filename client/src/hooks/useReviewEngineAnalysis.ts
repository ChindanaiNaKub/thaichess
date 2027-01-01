import { useEffect, useRef, useState, useCallback } from 'react';
import type { AnalysisPositionSnapshot, PositionAnalysisResult } from '@shared/engineAdapter';
import { requestPositionAnalysis } from '../lib/analysis';
import { requestBrowserPositionAnalysis } from '../lib/browserEngineAnalysis';
import {
  clearPositionAnalysisCache,
  loadPositionAnalysisCache,
  persistPositionAnalysisCache,
  readPositionAnalysisResult,
  writePositionAnalysisResult,
} from '../lib/positionAnalysisCache';

interface UseReviewEngineAnalysisOptions {
  enabled: boolean;
  snapshot: AnalysisPositionSnapshot | null;
  engineSource?: 'server' | 'browser-with-server-fallback';
  serverFallbackEnabled?: boolean;
}

interface UseReviewEngineAnalysisResult {
  analysis: PositionAnalysisResult | null;
  analyzing: boolean;
  error: string | null;
}

const REVIEW_ENGINE_MOVETIME_MS = 700;
const REVIEW_ENGINE_DEBOUNCE_MS = 800; // Increased from 120ms to 800ms to avoid rate limits
const MAX_RETRIES = 3;
const RETRY_DELAY_BASE_MS = 2000; // Start with 2 second delay for retries

// Simple request deduplication cache
const requestCache = new Map<string, Promise<PositionAnalysisResult>>();

/** Test helper — clears in-flight/deduped analysis promises between cases. */
export function clearReviewEngineRequestCache() {
  requestCache.clear();
  void clearPositionAnalysisCache();
}

function getCacheKey(snapshot: AnalysisPositionSnapshot, options: {
  movetimeMs: number;
  multipv: number;
  engineSource: string;
  serverFallbackEnabled: boolean;
}): string {
  const position = JSON.stringify(snapshot.board) + snapshot.turn + JSON.stringify(snapshot.counting);
  return `${position}:${options.movetimeMs}:${options.multipv}:${options.engineSource}:${options.serverFallbackEnabled}`;
}

export function useReviewEngineAnalysis(
  options: UseReviewEngineAnalysisOptions,
): UseReviewEngineAnalysisResult {
  const {
    enabled,
    snapshot,
    engineSource = 'browser-with-server-fallback',
    serverFallbackEnabled = true,
  } = options;
  const requestIdRef = useRef(0);
  const retryCountRef = useRef(0);
  const retryTimeoutRef = useRef<number | null>(null);
  const [analysis, setAnalysis] = useState<PositionAnalysisResult | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Clear retry timeout on unmount
  useEffect(() => {
    return () => {
      if (retryTimeoutRef.current) {
        window.clearTimeout(retryTimeoutRef.current);
      }
    };
  }, []);

  const performAnalysis = useCallback(async (
    requestId: number,
    controller: AbortController,
    attemptNumber: number,
  ): Promise<void> => {
    if (!snapshot) return;

    const cacheKey = getCacheKey(snapshot, {
      movetimeMs: REVIEW_ENGINE_MOVETIME_MS,
      multipv: 3,
      engineSource,
      serverFallbackEnabled,
    });

    // Check if there's already an in-flight request for this position
    let analysisPromise = requestCache.get(cacheKey);

    if (!analysisPromise) {
      const serverRequest = () => requestPositionAnalysis(snapshot, {
        movetimeMs: REVIEW_ENGINE_MOVETIME_MS,
        multipv: 3,
        signal: controller.signal,
      });

      analysisPromise = engineSource === 'browser-with-server-fallback'
        ? requestBrowserPositionAnalysis(snapshot, {
            movetimeMs: REVIEW_ENGINE_MOVETIME_MS,
            signal: controller.signal,
          }).catch((browserError) => {
            if (!serverFallbackEnabled) throw browserError;
            return serverRequest();
          })
        : serverRequest();

      requestCache.set(cacheKey, analysisPromise);

      // Clean up cache after request completes (success or failure)
      analysisPromise
        .then(() => {
          setTimeout(() => requestCache.delete(cacheKey), 100);
        })
        .catch(() => {
          setTimeout(() => requestCache.delete(cacheKey), 100);
        });
    }

    try {
      const result = await analysisPromise;
      writePositionAnalysisResult(snapshot, REVIEW_ENGINE_MOVETIME_MS, result);
      void persistPositionAnalysisCache();

      // Only update state if this is still the current request
      if (requestIdRef.current !== requestId) return;

      setAnalysis(result);
      setError(null);
      retryCountRef.current = 0;
    } catch (requestError) {
      // Only update state if this is still the current request and not aborted
      if (controller.signal.aborted || requestIdRef.current !== requestId) return;

      // Check if it's a rate limit error (429)
      const errorMessage = requestError instanceof Error ? requestError.message : 'Engine analysis failed';
      const isRateLimitError = errorMessage.includes('429') || errorMessage.includes('Too Many Requests');

      if (isRateLimitError && attemptNumber < MAX_RETRIES) {
        // Exponential backoff for rate limit errors
        const delay = RETRY_DELAY_BASE_MS * Math.pow(2, attemptNumber);
        retryCountRef.current = attemptNumber + 1;

        retryTimeoutRef.current = window.setTimeout(() => {
          if (requestIdRef.current === requestId) {
            void performAnalysis(requestId, controller, attemptNumber + 1);
          }
        }, delay);

        return;
      }

      setAnalysis(null);
      setError(isRateLimitError
        ? 'Analysis rate limit reached. Please wait a moment and try again.'
        : errorMessage,
      );
    } finally {
      if (requestIdRef.current === requestId) {
        setAnalyzing(false);
      }
    }
  }, [engineSource, serverFallbackEnabled, snapshot]);

  useEffect(() => {
    // Clear any pending retry timeout
    if (retryTimeoutRef.current) {
      window.clearTimeout(retryTimeoutRef.current);
      retryTimeoutRef.current = null;
    }

    if (!enabled || !snapshot) {
      setAnalysis(null);
      setAnalyzing(false);
      setError(null);
      retryCountRef.current = 0;
      return;
    }

    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    const controller = new AbortController();
    let cancelled = false;
    let timer: number | null = null;

    void loadPositionAnalysisCache().then(() => {
      if (cancelled || controller.signal.aborted) return;

      const cached = readPositionAnalysisResult(snapshot, REVIEW_ENGINE_MOVETIME_MS);
      if (cached) {
        setAnalysis(cached);
        setAnalyzing(false);
        setError(null);
        retryCountRef.current = 0;
        return;
      }

      timer = window.setTimeout(() => {
        if (cancelled || controller.signal.aborted) return;
        setAnalyzing(true);
        setError(null);
        retryCountRef.current = 0;
        void performAnalysis(requestId, controller, 0);
      }, REVIEW_ENGINE_DEBOUNCE_MS);
    });

    return () => {
      cancelled = true;
      if (timer !== null) window.clearTimeout(timer);
      controller.abort();
    };
  }, [enabled, snapshot, performAnalysis]);

  return {
    analysis,
    analyzing,
    error,
  };
}
