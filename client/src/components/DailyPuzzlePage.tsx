import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import type { Puzzle } from '@shared/puzzlesRuntime';
import { DAILY_PUZZLE_HEARTS, getDailyPuzzleNumber } from '@shared/dailyPuzzle';
import { addDaysToDayKey, toLocalDayKey } from '@shared/dailyStreak';
import { useDailyPuzzleGame } from '../hooks/useDailyPuzzleGame';
import { captureProductEvent } from '../lib/analytics';
import { useAuth } from '../lib/auth';
import { applyDailyStreakSummary, useDailyStreak, useQualifyDailyActivity } from '../lib/dailyStreak';
import { completeDailyPuzzleForDay, fetchDailyPuzzleCompletions, getDailyPuzzleForDay, markDailyPuzzleDone } from '../lib/dailyPuzzle';
import { useTranslation } from '../lib/i18n';
import { usePuzzleProgress } from '../lib/puzzleProgress';
import { routes } from '../lib/routes';
import { useToast } from '../lib/toast';
import { useCelebration } from '../lib/celebration';
import FriendStreakPanel from './FriendStreakPanel';
import Header from './Header';
import { getPublicPuzzleTitle, translatePuzzleContent } from './PuzzleShared';
import {
  DailyPuzzleBoardSection,
  DailyPuzzleCalendarSection,
  DailyPuzzleSummaryPanel,
} from './DailyPuzzleSections';

const PUZZLE_ID_SUFFIX = /\s*\([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\)$/i;

function getDailyPuzzleTitle(puzzle: Puzzle | null, t: (key: string, params?: Record<string, string | number>) => string): string {
  if (!puzzle) return '';
  return translatePuzzleContent(getPublicPuzzleTitle(puzzle.title).replace(PUZZLE_ID_SUFFIX, ''), t);
}

function getShareText(
  day: string,
  puzzleNumber: number,
  solvedHearts: number | null,
  streakCount: number,
  t: (key: string, params?: Record<string, string | number>) => string,
): string {
  const lines = [`${t('daily.title')} #${puzzleNumber} — ${day}`];
  if (solvedHearts !== null) {
    lines.push('♥'.repeat(solvedHearts) + '♡'.repeat(DAILY_PUZZLE_HEARTS - solvedHearts));
  }
  if (streakCount > 0) {
    lines.push(t('daily.share_streak_line', { count: streakCount }));
  }
  lines.push(`${window.location.origin}${routes.dailyPuzzle}`);
  return lines.join('\n');
}

function getLastSevenDays(day: string): string[] {
  const days: string[] = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    days.push(addDaysToDayKey(day, -offset));
  }
  return days;
}

export default function DailyPuzzlePage() {
  const { t, lang } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { markPuzzleCompleted } = usePuzzleProgress();
  const { celebrate } = useCelebration();
  const qualifyDailyActivity = useQualifyDailyActivity();
  const streak = useDailyStreak();
  const [searchParams] = useSearchParams();
  const inviteCode = searchParams.get('friend');

  const [day] = useState(() => toLocalDayKey());
  const puzzle = useMemo(() => getDailyPuzzleForDay(day), [day]);
  const [completedDays, setCompletedDays] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!user) {
      setCompletedDays([]);
      return;
    }
    let cancelled = false;
    void fetchDailyPuzzleCompletions(addDaysToDayKey(day, -6), day).then((days) => {
      if (cancelled) return;
      if (days.includes(day)) markDailyPuzzleDone(day);
      setCompletedDays(days);
    });
    return () => {
      cancelled = true;
    };
  }, [user, day]);

  const handleSolved = useCallback((heartsLeft: number) => {
    if (!puzzle) return;
    markDailyPuzzleDone(day);
    setCompletedDays(prev => (prev.includes(day) ? prev : [...prev, day]));
    celebrate('daily');
    void markPuzzleCompleted(puzzle.id);
    void captureProductEvent('daily_puzzle_complete', { puzzle_id: puzzle.id, hearts_left: heartsLeft });
    if (user) {
      void completeDailyPuzzleForDay(day, puzzle.id).then((result) => {
        if (result?.streak) applyDailyStreakSummary(result.streak);
      });
    } else {
      void qualifyDailyActivity('daily_puzzle');
    }
  }, [celebrate, day, markPuzzleCompleted, puzzle, qualifyDailyActivity, user]);

  const game = useDailyPuzzleGame({ puzzle, onSolved: handleSolved });

  const puzzleNumber = getDailyPuzzleNumber(day);
  const calendarDays = useMemo(() => getLastSevenDays(day), [day]);
  const weekdayFormatter = useMemo(
    () => new Intl.DateTimeFormat(lang === 'th' ? 'th-TH' : 'en-US', { weekday: 'short' }),
    [lang],
  );

  const shareText = useMemo(
    () => getShareText(day, puzzleNumber, game.solvedHearts, streak?.currentStreak ?? 0, t),
    [day, game.solvedHearts, puzzleNumber, streak, t],
  );

  const handleShare = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      showToast(t('daily.share_copied'), 'success');
    } catch {
      showToast(t('daily.share_failed'), 'error');
    }
  }, [shareText, showToast, t]);

  const handleSignIn = useCallback((source: string) => {
    void captureProductEvent('streak_cta_click', { source });
    void navigate(routes.login);
  }, [navigate]);

  const sideToMoveLabel = (puzzle?.sideToMove ?? 'white') === 'white' ? t('common.white') : t('common.black');
  const puzzleTitle = getDailyPuzzleTitle(puzzle, t);
  const puzzleTask = game.status === 'playing'
    ? t('puzzle.find_best', { color: sideToMoveLabel })
    : puzzle?.objective
      ? translatePuzzleContent(puzzle.objective, t)
      : t('puzzle.find_best', { color: sideToMoveLabel });

  return (
    <div className="bg-surface flex min-h-screen flex-col">
      <Header active="puzzles" subtitle={t('daily.nav')} />

      <main id="main-content" className="flex-1 px-4 py-4 sm:py-6">
        <div className="daily-puzzle-grid mx-auto grid w-full max-w-[1200px] gap-5 md:grid-cols-[minmax(0,1fr)_320px] md:items-start lg:grid-cols-[minmax(0,1fr)_380px]">
          <section className="flex min-h-0 min-w-0 flex-col items-center">
            <DailyPuzzleBoardSection puzzle={puzzle} game={game} />
          </section>

          <aside className="daily-puzzle-aside flex w-full min-w-0 flex-col gap-4">
            <DailyPuzzleSummaryPanel
              day={day}
              puzzleNumber={puzzleNumber}
              puzzleTitle={puzzleTitle}
              puzzleTask={puzzleTask}
              sideToMoveLabel={sideToMoveLabel}
              status={game.status}
              hearts={game.hearts}
              solvedHearts={game.solvedHearts}
              wrongMoveNotice={game.wrongMoveNotice}
              alreadySolvedToday={completedDays.includes(day)}
              streak={streak}
              copied={copied}
              isGuest={!user}
              onShare={() => { void handleShare(); }}
              onPlayStreak={() => { void navigate(routes.puzzleStreak); }}
              onSignIn={handleSignIn}
            />

            <DailyPuzzleCalendarSection
              days={calendarDays}
              completedDays={completedDays}
              today={day}
              weekdayFormatter={weekdayFormatter}
              isGuest={!user}
            />

            <FriendStreakPanel inviteCode={inviteCode} />
          </aside>
        </div>
      </main>
    </div>
  );
}
