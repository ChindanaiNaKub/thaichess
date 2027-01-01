import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { captureProductEvent } from '../lib/analytics';
import { useTranslation } from '../lib/i18n';
import { clearPracticeQueue, readPracticeQueue } from '../lib/practiceQueue';
import { liveGameRoute } from '../lib/routes';
import { connectSocket, socket } from '../lib/socket';
import { formatSearchTime } from './quickPlayTimePresets';

export default function PracticeMatchmakingBanner() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [searching, setSearching] = useState(() => readPracticeQueue() !== null);
  const [paused, setPaused] = useState(false);
  const [queueSize, setQueueSize] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const startedAtRef = useRef<number | null>(readPracticeQueue()?.startedAt ?? null);
  const pausingRef = useRef(false);

  useEffect(() => {
    const session = readPracticeQueue();
    if (!session) return;
    startedAtRef.current = session.startedAt;
    connectSocket();

    const handleMatchFound = ({ gameId }: { gameId: string; color: 'white' | 'black' }) => {
      clearPracticeQueue();
      setSearching(false);
      void captureProductEvent('game_start', { source: 'matchmaking_from_practice' });
      void navigate(liveGameRoute(gameId));
    };

    const handleMatchmakingCancelled = () => {
      if (pausingRef.current) {
        pausingRef.current = false;
        return;
      }
      clearPracticeQueue();
      setSearching(false);
    };

    const handleQueueStatus = ({ playersInQueue }: { playersInQueue: number }) => {
      setQueueSize(playersInQueue);
    };

    socket.on('matchmaking_found', handleMatchFound);
    socket.on('matchmaking_cancelled', handleMatchmakingCancelled);
    socket.on('queue_status', handleQueueStatus);

    return () => {
      socket.off('matchmaking_found', handleMatchFound);
      socket.off('matchmaking_cancelled', handleMatchmakingCancelled);
      socket.off('queue_status', handleQueueStatus);
      if (readPracticeQueue()) {
        clearPracticeQueue();
        if (socket.connected) socket.emit('cancel_matchmaking');
      }
    };
  }, [navigate]);

  useEffect(() => {
    if (!searching || paused) return;
    const id = setInterval(() => {
      if (startedAtRef.current === null) return;
      setElapsed(Math.floor((Date.now() - startedAtRef.current) / 1000));
    }, 1000);
    return () => clearInterval(id);
  }, [searching, paused]);

  // A hidden tab cannot react to a match, so drop out of the queue instead of
  // letting a real opponent sit in a game whose clock is already running.
  useEffect(() => {
    if (!searching) return;

    const handleVisibilityChange = () => {
      if (document.visibilityState !== 'hidden') return;
      pausingRef.current = true;
      if (socket.connected) socket.emit('cancel_matchmaking');
      setPaused(true);
      setQueueSize(0);
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [searching]);

  if (!searching) return null;

  const handleResume = () => {
    const session = readPracticeQueue();
    if (!session) return;
    pausingRef.current = false;
    startedAtRef.current = Date.now();
    setElapsed(0);
    setPaused(false);
    connectSocket();
    socket.emit('find_game', { timeControl: session.timeControl });
  };

  const handleCancel = () => {
    pausingRef.current = false;
    clearPracticeQueue();
    if (socket.connected) socket.emit('cancel_matchmaking');
    setSearching(false);
  };

  const otherPlayersWaiting = Math.max(queueSize - 1, 0);

  return (
    <div
      data-testid="practice-matchmaking-banner"
      className="fixed bottom-4 left-1/2 z-40 w-[min(26rem,calc(100vw-2rem))] -translate-x-1/2 rounded-xl border border-surface-hover/80 bg-surface-alt/95 px-4 py-3 shadow-lg backdrop-blur"
    >
      {paused ? (
        <>
          <p className="text-sm font-semibold text-text-bright">{t('practice_queue.paused_title')}</p>
          <p className="mt-1 text-xs leading-5 text-text-dim">{t('practice_queue.paused_desc')}</p>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={handleResume}
              className="button-accent-contrast flex-1 rounded-lg px-3 py-2 text-sm font-bold"
            >
              {t('practice_queue.resume')}
            </button>
            <button
              type="button"
              onClick={handleCancel}
              className="ui-btn-secondary px-3 py-2 text-sm"
            >
              {t('common.cancel')}
            </button>
          </div>
        </>
      ) : (
        <div className="flex items-center gap-3">
          <span className="h-8 w-8 shrink-0 animate-spin rounded-full border-2 border-accent/45 border-t-transparent" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-text-bright">{t('practice_queue.title')}</p>
            <p className="mt-0.5 text-xs text-text-dim">
              {t('practice_queue.desc', { time: formatSearchTime(elapsed) })}
              {otherPlayersWaiting > 0 ? ` · ${t('quick.queue', { count: otherPlayersWaiting })}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCancel}
            className="ui-btn-secondary shrink-0 px-3 py-1.5 text-xs"
          >
            {t('common.cancel')}
          </button>
        </div>
      )}
    </div>
  );
}
