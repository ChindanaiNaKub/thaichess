import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { getDailyPuzzleNumber } from '@shared/dailyPuzzle';
import { toLocalDayKey } from '@shared/dailyStreak';
import { captureProductEvent } from '../lib/analytics';
import { useDailyStreak } from '../lib/dailyStreak';
import { isValidGameCode, liveGameRoute, routes } from '../lib/routes';
import { useTranslation } from '../lib/i18n';
import { usePublicLiveGames } from '../hooks/usePublicLiveGames';
import { usePrefetchQueries } from '../hooks/usePrefetchQueries';
import { scheduleIdlePrimaryNavPrefetch } from '../lib/routePrefetch';
import type { PrivateGameColorPreference } from '@shared/types';
import { HomePageView } from './HomePageView';
import { REQUEST_PENDING_TIMEOUT_MS } from './quickPlayTimePresets';

const TIME_PRESETS = [
  { label: '1+0', nameKey: 'time.bullet', initial: 60, increment: 0 },
  { label: '3+0', nameKey: 'time.blitz', initial: 180, increment: 0 },
  { label: '3+2', nameKey: 'time.blitz', initial: 180, increment: 2 },
  { label: '5+0', nameKey: 'time.blitz', initial: 300, increment: 0 },
  { label: '5+3', nameKey: 'time.rapid', initial: 300, increment: 3 },
  { label: '10+0', nameKey: 'time.rapid', initial: 600, increment: 0 },
  { label: '10+5', nameKey: 'time.rapid', initial: 600, increment: 5 },
  { label: '15+10', nameKey: 'time.classical', initial: 900, increment: 10 },
  { label: '30+0', nameKey: 'time.classical', initial: 1800, increment: 0 },
];

export default function HomePage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { t } = useTranslation();
  const { prefetchGames, prefetchLeaderboard } = usePrefetchQueries();
  const dailyStreak = useDailyStreak();
  const [todayDayKey] = useState(() => toLocalDayKey());
  const dailyPuzzleNumber = getDailyPuzzleNumber(todayDayKey);

  const [selectedTime, setSelectedTime] = useState(TIME_PRESETS[3]);
  const [selectedColor, setSelectedColor] = useState<PrivateGameColorPreference>('random');
  const [isCreating, setIsCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [createTicket, setCreateTicket] = useState(0);
  const [joinId, setJoinId] = useState('');
  const [joinError, setJoinError] = useState<string | null>(null);
  const [privatePanel, setPrivatePanel] = useState<'create' | 'join'>('create');
  const [privateExpanded, setPrivateExpanded] = useState(false);
  const [deferredContentReady, setDeferredContentReady] = useState(import.meta.env.MODE === 'test');
  const [showDeferredContent, setShowDeferredContent] = useState(false);
  const { games: liveGames, loading: liveGamesLoading } = usePublicLiveGames({ status: 'live', limit: 4, enabled: showDeferredContent });
  
  const gameCreatedHandlerRef = useRef<((payload: { gameId: string }) => void) | null>(null);
  const connectHandlerRef = useRef<(() => void) | null>(null);
  const errorHandlerRef = useRef<((payload: { message: string }) => void) | null>(null);
  const socketRef = useRef<typeof import('../lib/socket')['socket'] | null>(null);
  const deferredContentRef = useRef<HTMLDivElement | null>(null);
  const latestTRef = useRef(t);

  useEffect(() => {
    latestTRef.current = t;
  }, [t]);

  const cleanupCreateHandlers = () => {
    const socket = socketRef.current;
    if (!socket) {
      gameCreatedHandlerRef.current = null;
      connectHandlerRef.current = null;
      errorHandlerRef.current = null;
      return;
    }

    if (gameCreatedHandlerRef.current) {
      socket.off('game_created', gameCreatedHandlerRef.current);
      gameCreatedHandlerRef.current = null;
    }

    if (connectHandlerRef.current) {
      socket.off('connect', connectHandlerRef.current);
      connectHandlerRef.current = null;
    }

    if (errorHandlerRef.current) {
      socket.off('error', errorHandlerRef.current);
      errorHandlerRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      cleanupCreateHandlers();
    };
  }, []);

  useEffect(() => {
    if (createTicket === 0) return;

    let cancelled = false;
    let timeoutId: number | undefined;
    let handleCreated: ((payload: { gameId: string }) => void) | undefined;
    let handleError: ((payload: { message: string }) => void) | undefined;
    let emitCreateGame: (() => void) | undefined;

    void import('../lib/socket').then(({ connectSocket, socket }) => {
      if (cancelled) return;

      socketRef.current = socket;
      connectSocket();
      cleanupCreateHandlers();

      handleCreated = ({ gameId }: { gameId: string }) => {
        setIsCreating(false);
        cleanupCreateHandlers();
        void captureProductEvent('game_start', { source: 'create' });
        void navigate(liveGameRoute(gameId));
      };

      handleError = ({ message }: { message: string }) => {
        setIsCreating(false);
        setCreateError(message);
        cleanupCreateHandlers();
      };

      emitCreateGame = () => {
        connectHandlerRef.current = null;
        socket.emit('create_game', {
          timeControl: { initial: selectedTime.initial, increment: selectedTime.increment },
          colorPreference: selectedColor,
        });
      };

      gameCreatedHandlerRef.current = handleCreated;
      errorHandlerRef.current = handleError;
      connectHandlerRef.current = emitCreateGame;
      socket.on('game_created', handleCreated);
      socket.on('error', handleError);
      socket.once('connect', emitCreateGame);

      if (socket.connected) {
        socket.off('connect', emitCreateGame);
        connectHandlerRef.current = null;
        emitCreateGame();
      }

      timeoutId = window.setTimeout(() => {
        setIsCreating(false);
        setCreateError(latestTRef.current('quick.load_failed'));
        cleanupCreateHandlers();
      }, REQUEST_PENDING_TIMEOUT_MS);
    }).catch(() => {
      if (cancelled) return;
      setIsCreating(false);
      setCreateError(latestTRef.current('quick.load_failed'));
    });

    return () => {
      cancelled = true;
      if (timeoutId !== undefined) window.clearTimeout(timeoutId);
      const socket = socketRef.current;
      if (socket && handleCreated && handleError && emitCreateGame) {
        socket.off('game_created', handleCreated);
        socket.off('error', handleError);
        socket.off('connect', emitCreateGame);
      }
      gameCreatedHandlerRef.current = null;
      errorHandlerRef.current = null;
      connectHandlerRef.current = null;
    };
  }, [createTicket, navigate, selectedColor, selectedTime.increment, selectedTime.initial]);

  // Prefetch likely next pages when idle
  useEffect(() => {
    if (typeof window === 'undefined') return;
    
    const prefetchWhenIdle = () => {
      // Prefetch games and leaderboard data for faster navigation
      prefetchGames();
      prefetchLeaderboard();
    };

    // Use requestIdleCallback if available, otherwise setTimeout
    if ('requestIdleCallback' in window) {
      const idleId = window.requestIdleCallback(prefetchWhenIdle, { timeout: 2000 });
      return () => window.cancelIdleCallback?.(idleId);
    } else {
      const timeoutId = setTimeout(prefetchWhenIdle, 1000);
      return () => clearTimeout(timeoutId);
    }
  }, [prefetchGames, prefetchLeaderboard]);

  useEffect(() => scheduleIdlePrimaryNavPrefetch(), []);

  useEffect(() => {
    if (deferredContentReady || typeof window === 'undefined') return;

    const markReady = () => setDeferredContentReady(true);

    if (document.readyState === 'complete') {
      markReady();
      return;
    }

    window.addEventListener('load', markReady, { once: true });
    return () => window.removeEventListener('load', markReady);
  }, [deferredContentReady]);

  useEffect(() => {
    if (showDeferredContent || !deferredContentReady) return;

    if (import.meta.env.MODE === 'test') {
      setShowDeferredContent(true);
      return;
    }

    const target = deferredContentRef.current;
    if (!target) return;

    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      setShowDeferredContent(true);
      observer.disconnect();
    }, {
      rootMargin: '120px 0px',
    });

    observer.observe(target);

    return () => {
      observer.disconnect();
    };
  }, [deferredContentReady, showDeferredContent]);

  const handleCreateGame = () => {
    setCreateError(null);
    setIsCreating(true);
    setCreateTicket((ticket) => ticket + 1);
  };

  const handleJoinGame = () => {
    const trimmedJoinId = joinId.trim();
    if (!trimmedJoinId) {
      setJoinError(t('home.join_prompt'));
      return;
    }
    if (!isValidGameCode(trimmedJoinId)) {
      setJoinError(t('home.join_invalid'));
      return;
    }
    setJoinError(null);
    void captureProductEvent('game_start', { source: 'join' });
    void navigate(liveGameRoute(trimmedJoinId));
  };

  const openCreatePanel = () => {
    setPrivateExpanded(true);
    setPrivatePanel('create');
    setJoinError(null);
  };

  useEffect(() => {
    if (searchParams.get('private') !== 'create') return;
    openCreatePanel();
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.delete('private');
      return next;
    }, { replace: true });
  }, [searchParams, setSearchParams]);

  const openJoinPanel = () => {
    setPrivateExpanded(true);
    setPrivatePanel('join');
    setJoinError(null);
  };

  const closePrivatePanel = () => {
    setPrivateExpanded(false);
    setJoinError(null);
    setCreateError(null);
  };

  const learnCards = [
    {
      href: routes.whatIsMakruk,
      title: t('home.learn_card.what_is_title'),
      desc: t('home.learn_card.what_is_desc'),
    },
    {
      href: routes.chessToMakruk,
      title: t('home.learn_card.from_chess_title'),
      desc: t('home.learn_card.from_chess_desc'),
    },
    {
      href: routes.howToPlayMakruk,
      title: t('home.learn_card.how_to_title'),
      desc: t('home.learn_card.how_to_desc'),
    },
    {
      href: routes.playMakrukOnline,
      title: t('home.learn_card.play_online_title'),
      desc: t('home.learn_card.play_online_desc'),
    },
  ];

  return (
    <HomePageView
      navigate={navigate}
      liveGames={liveGames}
      liveGamesLoading={liveGamesLoading}
      showDeferredContent={showDeferredContent}
      deferredContentRef={deferredContentRef}
      selectedTime={selectedTime}
      setSelectedTime={setSelectedTime}
      selectedColor={selectedColor}
      setSelectedColor={setSelectedColor}
      isCreating={isCreating}
      createError={createError}
      privatePanel={privatePanel}
      privateExpanded={privateExpanded}
      joinId={joinId}
      setJoinId={(value) => {
        setJoinId(value);
        if (joinError) setJoinError(null);
      }}
      joinError={joinError}
      timePresets={TIME_PRESETS}
      learnCards={learnCards}
      dailyPuzzleNumber={dailyPuzzleNumber}
      dailyStreak={dailyStreak}
      openCreatePanel={openCreatePanel}
      openJoinPanel={openJoinPanel}
      closePrivatePanel={closePrivatePanel}
      handleCreateGame={handleCreateGame}
      handleJoinGame={handleJoinGame}
    />
  );
}
