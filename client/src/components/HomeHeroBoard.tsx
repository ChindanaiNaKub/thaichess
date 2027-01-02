import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { getBoardFileLabel, getBoardRankLabel } from '../lib/boardNotation';
import {
  applyHomeDemoPly,
  buildHomeDemoLine,
  createDemoPieces,
  type HomeDemoPiece,
  type HomeDemoPly,
} from '../lib/homeDemoLine';
import { useCurrentLanguage } from '../lib/i18n';
import { useBoardAppearance } from '../lib/pieceStyle';
import PieceSVG from './PieceSVG';

const FIRST_MOVE_DELAY_MS = 1100;
const MOVE_INTERVAL_MS = 1000;
const RESET_FADE_MS = 340;
const RESET_FADE_IN_DELAY_MS = 40;

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function startWhenIdle(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  let cancel: (() => void) | undefined;

  const schedule = () => {
    if (typeof window.requestIdleCallback === 'function') {
      const idleId = window.requestIdleCallback(callback, { timeout: 2000 });
      cancel = () => window.cancelIdleCallback?.(idleId);
      return;
    }
    const timeoutId = window.setTimeout(callback, FIRST_MOVE_DELAY_MS);
    cancel = () => window.clearTimeout(timeoutId);
  };

  // Wait for the page to finish loading before asking for idle time, so the
  // opening moves never compete with first-load work.
  if (document.readyState !== 'complete') {
    const onLoad = () => schedule();
    window.addEventListener('load', onLoad, { once: true });
    return () => window.removeEventListener('load', onLoad);
  }

  schedule();
  return () => cancel?.();
}

/**
 * Decorative self-playing Makruk board for the homepage hero.
 *
 * The first paint is a still board. Motion starts only once the browser is
 * idle, and every step is a legal move produced by the shared Makruk engine.
 * Only `transform` and `opacity` are animated, and playback stops when the
 * board scrolls out of view or the tab is hidden.
 */
export default function HomeHeroBoard({ className }: { className?: string }) {
  const { boardTheme, showCoordinates = true } = useBoardAppearance();
  const lang = useCurrentLanguage();
  const reducedMotion = useMemo(prefersReducedMotion, []);
  const [pieces, setPieces] = useState<HomeDemoPiece[]>(() => createDemoPieces());
  const [lastMove, setLastMove] = useState<HomeDemoPly | null>(null);
  const [started, setStarted] = useState(false);
  const [inView, setInView] = useState(true);
  const [pageVisible, setPageVisible] = useState(() =>
    typeof document === 'undefined' ? true : !document.hidden,
  );
  const boardRef = useRef<HTMLDivElement | null>(null);
  const lineRef = useRef<HomeDemoPly[] | null>(null);
  const cursorRef = useRef(0);
  const generationRef = useRef(0);

  const active = started && inView && pageVisible && !reducedMotion;

  useEffect(() => {
    if (reducedMotion) return;
    return startWhenIdle(() => setStarted(true));
  }, [reducedMotion]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const onVisibilityChange = () => setPageVisible(!document.hidden);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, []);

  useEffect(() => {
    if (reducedMotion || typeof IntersectionObserver === 'undefined') return;
    const target = boardRef.current;
    if (!target) return;

    const observer = new IntersectionObserver(
      (entries) => {
        setInView(entries.some((entry) => entry.isIntersecting));
      },
      { threshold: 0.05 },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [reducedMotion]);

  useEffect(() => {
    if (!active) return;

    const line = lineRef.current ?? (lineRef.current = buildHomeDemoLine());
    if (line.length === 0) return;

    let cancelled = false;
    let timer: number | undefined;

    const schedule = (next: () => void, delay: number) => {
      timer = window.setTimeout(next, delay);
    };

    const fadeOutAndRestart = () => {
      setPieces((current) => current.map((piece) => ({ ...piece, captured: true })));
      setLastMove(null);
      schedule(() => {
        if (cancelled) return;
        generationRef.current += 1;
        cursorRef.current = 0;
        setPieces(createDemoPieces(generationRef.current).map((piece) => ({ ...piece, captured: true })));
        schedule(() => {
          if (cancelled) return;
          setPieces(createDemoPieces(generationRef.current));
          schedule(step, MOVE_INTERVAL_MS);
        }, RESET_FADE_IN_DELAY_MS);
      }, RESET_FADE_MS);
    };

    const step = () => {
      if (cancelled) return;
      const ply = line[cursorRef.current];
      if (!ply) {
        fadeOutAndRestart();
        return;
      }
      cursorRef.current += 1;
      setPieces((current) => applyHomeDemoPly(current, ply));
      setLastMove(ply);
      schedule(step, MOVE_INTERVAL_MS);
    };

    schedule(step, FIRST_MOVE_DELAY_MS);
    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
    };
  }, [active]);

  const placePiece = (row: number, col: number) => `translate(${col * 100}%, ${(7 - row) * 100}%)`;
  const squares = useMemo(() => {
    const cells = [];

    for (let displayRow = 0; displayRow < 8; displayRow += 1) {
      for (let displayCol = 0; displayCol < 8; displayCol += 1) {
        const row = 7 - displayRow;
        const col = displayCol;
        cells.push(
          <div
            key={`${row}-${col}`}
            className="relative"
            style={{ boxShadow: `inset 0 0 0 1px ${boardTheme.gridColor}` }}
          >
            {displayCol === 0 && (
              <span
                className="board-coordinate board-coordinate-rank top-0.5 left-1"
                aria-hidden="true"
                style={{ color: boardTheme.coordinateColor }}
              >
                {getBoardRankLabel(row)}
              </span>
            )}
            {displayRow === 7 && (
              <span
                className="board-coordinate board-coordinate-file bottom-0.5 right-1"
                aria-hidden="true"
                style={{ color: boardTheme.coordinateColor }}
              >
                {getBoardFileLabel(col, lang)}
              </span>
            )}
          </div>,
        );
      }
    }

    return cells;
  }, [boardTheme, lang]);

  return (
    <div
      ref={boardRef}
      className={`home-demo-board relative aspect-square w-full overflow-hidden rounded-board bg-[#14100d] ${className ?? ''}`}
      data-testid="home-hero-board"
      data-animating={active ? 'true' : 'false'}
      aria-hidden="true"
      style={{ '--board-coordinates-display': showCoordinates ? 'block' : 'none' } as CSSProperties}
    >
      <div
        className="relative grid h-full w-full grid-cols-8 overflow-hidden rounded-board"
        style={{
          background: boardTheme.surfaceBackground,
          boxShadow: `inset 0 0 0 1px ${boardTheme.gridColor}`,
        }}
      >
        {squares}
      </div>

      {lastMove && (
        <>
          <span
            className="home-demo-highlight"
            style={{
              transform: placePiece(lastMove.from.row, lastMove.from.col),
              background: boardTheme.lastMoveBackground,
            }}
          />
          <span
            className="home-demo-highlight"
            style={{
              transform: placePiece(lastMove.to.row, lastMove.to.col),
              background: boardTheme.lastMoveBackground,
            }}
          />
        </>
      )}

      <div className="pointer-events-none absolute inset-0">
        {pieces.map((piece) => (
          <div
            key={piece.id}
            className="home-demo-piece absolute left-0 top-0 h-[12.5%] w-[12.5%]"
            style={{ transform: placePiece(piece.row, piece.col) }}
          >
            <div
              className="home-demo-piece-inner absolute inset-[11%] flex items-center justify-center drop-shadow-[0_6px_12px_rgba(0,0,0,0.18)]"
              data-faded={piece.captured ? 'true' : 'false'}
            >
              <PieceSVG type={piece.type} color={piece.color} className="h-full w-full" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
