import type { ComponentProps } from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createEmptySummary,
  type AnalyzedMove,
  type GameAnalysis,
  type MoveClassification,
} from '@shared/analysis';
import GameReviewReport from '../components/GameReviewReport';
import { I18nProvider } from '../lib/i18n';
import { preloadDetectedTranslations } from '../lib/i18nRuntime';

function makeMove(params: {
  index: number;
  classification: MoveClassification;
  before: number;
  after: number;
  accuracy: number;
}): AnalyzedMove {
  return {
    move: {
      from: { row: 2, col: 0 },
      to: { row: 3, col: 0 },
    },
    moveIndex: params.index,
    evalBefore: 0,
    evalAfter: 0,
    evalDelta: 0,
    winPercentBefore: params.before,
    winPercentAfter: params.after,
    moveAccuracy: params.accuracy,
    bestMove: null,
    bestEval: 0,
    classification: params.classification,
    color: params.index % 2 === 0 ? 'white' : 'black',
  };
}

function makeReviewAnalysis(): GameAnalysis {
  const moves = [
    makeMove({ index: 0, classification: 'best', before: 50, after: 52, accuracy: 100 }),
    makeMove({ index: 1, classification: 'blunder', before: 48, after: 12, accuracy: 18 }),
    makeMove({ index: 2, classification: 'brilliant', before: 12, after: 82, accuracy: 100 }),
    makeMove({ index: 3, classification: 'good', before: 82, after: 74, accuracy: 91 }),
  ];
  const summary = {
    white: createEmptySummary(),
    black: createEmptySummary(),
  };
  for (const move of moves) {
    summary[move.color][move.classification] += 1;
  }

  return {
    moves,
    evaluations: [0, 30, -300, 500, 420],
    whiteAccuracy: 91.6,
    blackAccuracy: 78.2,
    summary,
    engine: {
      label: 'Browser Fairy-Stockfish',
      source: 'local',
      confidence: 'authoritative',
    },
  };
}

function renderReport(overrides?: Partial<ComponentProps<typeof GameReviewReport>>) {
  const props: ComponentProps<typeof GameReviewReport> = {
    analysis: makeReviewAnalysis(),
    analyzing: false,
    progress: null,
    error: null,
    selectedMoveIndex: -1,
    playerColor: 'white',
    whitePlayerName: 'Somchai',
    blackPlayerName: 'Malee',
    onSelectMove: vi.fn(),
    ...overrides,
  };

  return {
    props,
    ...render(
      <I18nProvider>
        <GameReviewReport {...props} />
      </I18nProvider>,
    ),
  };
}

describe('GameReviewReport', () => {
  beforeEach(async () => {
    await preloadDetectedTranslations();
  });

  it('shows a one-glance report with accuracy, coach, momentum, and move quality', () => {
    renderReport();

    expect(screen.getByTestId('game-review-report')).toBeInTheDocument();
    expect(within(screen.getByTestId('review-accuracy-white')).getByText('92')).toBeInTheDocument();
    expect(within(screen.getByTestId('review-accuracy-black')).getByText('78')).toBeInTheDocument();
    expect(screen.getByTestId('review-insight')).toHaveTextContent('A moment to remember');
    expect(screen.getByTestId('review-quality-breakdown')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /tap to jump/i })).toBeInTheDocument();
  });

  it('uses a compact review on the analysis page with only the essentials', () => {
    renderReport({ variant: 'compact' });

    expect(screen.getByTestId('review-compact-hero')).toBeInTheDocument();
    expect(screen.getByTestId('review-key-moments')).toBeInTheDocument();
    expect(screen.queryByTestId('review-insight')).not.toBeInTheDocument();
    expect(screen.queryByTestId('review-quality-breakdown')).not.toBeInTheDocument();
  });

  it('shows key moments and jumps to the selected turning point', () => {
    const onSelectMove = vi.fn();
    renderReport({ onSelectMove });

    const moments = screen.getByTestId('review-key-moments');
    expect(moments).toHaveTextContent('Blunder');
    expect(moments).toHaveTextContent('Brilliant');

    fireEvent.click(screen.getByTestId('review-moment-2'));
    expect(onSelectMove).toHaveBeenCalledWith(2);
  });

  it('shows the number of moves analyzed while the review is loading', () => {
    renderReport({
      analysis: null,
      analyzing: true,
      progress: { current: 12, total: 40, done: false },
    });

    expect(screen.getByTestId('review-loading')).toHaveTextContent('Move 12 of 40');
    expect(screen.getByTestId('review-loading')).toHaveTextContent('30%');
  });

  it('explains an interrupted review without hiding the engine error', () => {
    renderReport({
      analysis: null,
      error: 'Engine unavailable',
    });

    expect(screen.getByTestId('review-error')).toHaveTextContent('Review paused');
    expect(screen.getByTestId('review-error')).toHaveTextContent('Engine unavailable');
  });
});
