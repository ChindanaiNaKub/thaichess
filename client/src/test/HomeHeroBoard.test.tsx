import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import HomeHeroBoard from '../components/HomeHeroBoard';
import { buildHomeDemoLine, createDemoPieces } from '../lib/homeDemoLine';
import { createInitialGameState, getLegalMoves, makeMove } from '@shared/engine';
import { I18nProvider } from '../lib/i18n';
import { PieceStyleProvider } from '../lib/pieceStyle';

function renderBoard() {
  return render(
    <I18nProvider>
      <PieceStyleProvider>
        <HomeHeroBoard />
      </PieceStyleProvider>
    </I18nProvider>,
  );
}

function pieceTransforms(board: HTMLElement): string[] {
  return Array.from(board.querySelectorAll<HTMLElement>('.home-demo-piece')).map(
    (piece) => piece.style.transform,
  );
}

describe('buildHomeDemoLine', () => {
  it('plays only legal Makruk moves and is deterministic', () => {
    const line = buildHomeDemoLine();
    expect(line.length).toBeGreaterThanOrEqual(12);
    expect(buildHomeDemoLine()).toEqual(line);

    let state = createInitialGameState(0, 0);
    for (const ply of line) {
      const legal = getLegalMoves(state.board, ply.from);
      expect(legal.some((target) => target.row === ply.to.row && target.col === ply.to.col)).toBe(true);
      state = makeMove(state, ply.from, ply.to)!;
      expect(state).not.toBeNull();
    }

    expect(line.some((ply) => ply.capturedType !== null)).toBe(true);
  });

  it('starts from a full 32-piece position', () => {
    expect(createDemoPieces()).toHaveLength(32);
  });
});

describe('HomeHeroBoard', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  function stubIntersectionObserver() {
    let callback: IntersectionObserverCallback | null = null;

    class MockIntersectionObserver {
      root = null;
      rootMargin = '';
      thresholds = [];
      constructor(observerCallback: IntersectionObserverCallback) {
        callback = observerCallback;
      }
      observe() {}
      unobserve() {}
      disconnect() {}
      takeRecords() {
        return [];
      }
    }

    vi.stubGlobal('IntersectionObserver', MockIntersectionObserver);
    return (isIntersecting: boolean) => {
      callback?.(
        [{ isIntersecting } as IntersectionObserverEntry],
        {} as IntersectionObserver,
      );
    };
  }

  it('stays still at first paint and only starts moving once idle', () => {
    vi.useFakeTimers();
    stubIntersectionObserver();
    renderBoard();

    const board = screen.getByTestId('home-hero-board');
    expect(board).toHaveAttribute('aria-hidden', 'true');
    expect(board).toHaveAttribute('data-animating', 'false');
    expect(pieceTransforms(board)).toHaveLength(32);

    const initial = pieceTransforms(board);
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(board).toHaveAttribute('data-animating', 'false');

    act(() => {
      vi.advanceTimersByTime(150);
    });
    expect(board).toHaveAttribute('data-animating', 'true');
    expect(pieceTransforms(board)).toEqual(initial);

    act(() => {
      vi.advanceTimersByTime(1100);
    });
    expect(pieceTransforms(board)).not.toEqual(initial);
  });

  it('pauses while the hero board is off screen and resumes when it returns', () => {
    vi.useFakeTimers();
    const reportIntersection = stubIntersectionObserver();
    renderBoard();

    const board = screen.getByTestId('home-hero-board');
    act(() => {
      vi.advanceTimersByTime(2250);
    });
    expect(board).toHaveAttribute('data-animating', 'true');

    act(() => {
      reportIntersection(false);
    });
    expect(board).toHaveAttribute('data-animating', 'false');

    const paused = pieceTransforms(board);
    act(() => {
      vi.advanceTimersByTime(4000);
    });
    expect(pieceTransforms(board)).toEqual(paused);

    act(() => {
      reportIntersection(true);
    });
    act(() => {
      vi.advanceTimersByTime(1100);
    });
    expect(board).toHaveAttribute('data-animating', 'true');
    expect(pieceTransforms(board)).not.toEqual(paused);
  });

  it('keeps the board static when the visitor prefers reduced motion', () => {
    vi.useFakeTimers();
    stubIntersectionObserver();
    vi.stubGlobal(
      'matchMedia',
      vi.fn().mockImplementation((query: string) => ({
        matches: query.includes('prefers-reduced-motion'),
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    );

    renderBoard();

    const board = screen.getByTestId('home-hero-board');
    const initial = pieceTransforms(board);
    act(() => {
      vi.advanceTimersByTime(6000);
    });

    expect(board).toHaveAttribute('data-animating', 'false');
    expect(pieceTransforms(board)).toEqual(initial);
  });
});
