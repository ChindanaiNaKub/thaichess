import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import InlineCapturedSummary from '../components/InlineCapturedSummary';

vi.mock('../components/PieceSVG', () => ({
  default: ({
    type,
    color,
    crop,
    className,
  }: {
    type: string;
    color: string;
    crop?: boolean;
    className?: string;
  }) => (
    <div
      data-testid={`piece-${type}`}
      data-color={color}
      data-crop={crop ? 'true' : 'false'}
      data-class={className ?? ''}
    />
  ),
}));

vi.mock('../lib/i18n', () => ({
  useTranslation: () => ({
    t: (key: string, params?: Record<string, string | number>) => {
      switch (key) {
        case 'captured.captured_by':
          return `Pieces ${params?.name} captured`;
        case 'captured.advantage':
          return `+${params?.n} pts`;
        case 'captured.ahead':
          return `Ahead by ${params?.n} pts`;
        case 'captured.values':
          return 'Bia 1, Met 2, Bia Ngai 2, Khon 2.5, Ma 3, Rua 5';
        case 'captured.type_count':
          return `${params?.piece} ×${params?.count}`;
        case 'guide.pawn':
          return 'Bia (Pawn)';
        case 'guide.queen':
          return 'Met (Queen)';
        case 'guide.promoted':
          return 'Bia Ngai (Promoted)';
        case 'guide.bishop':
          return 'Khon (Bishop)';
        case 'guide.knight':
          return 'Ma (Knight)';
        case 'guide.rook':
          return 'Rua (Rook)';
        default:
          return key;
      }
    },
  }),
}));

describe('InlineCapturedSummary', () => {
  it('shows every captured type and the leader advantage', () => {
    render(
      <InlineCapturedSummary
        playerName="Panya"
        capturedPieces={[
          { type: 'P', count: 3, capturedColor: 'black' },
          { type: 'N', count: 1, capturedColor: 'black' },
        ]}
        advantage={6}
      />
    );

    expect(screen.getByTestId('inline-captured-summary')).toBeInTheDocument();
    expect(screen.getAllByTestId('piece-P').length).toBeGreaterThan(0);
    expect(screen.getAllByTestId('piece-N').length).toBeGreaterThan(0);
    expect(screen.getByText('×3')).toBeInTheDocument();
    expect(screen.getByTestId('inline-material-advantage')).toHaveTextContent('+6 pts');
    expect(screen.getByRole('button')).toHaveAttribute(
      'aria-label',
      expect.stringContaining('Pieces Panya captured'),
    );
  });

  it('hides the advantage when the sides are equal', () => {
    render(
      <InlineCapturedSummary
        playerName="Panya"
        capturedPieces={[{ type: 'P', count: 1, capturedColor: 'white' }]}
        advantage={null}
      />
    );

    expect(screen.queryByTestId('inline-material-advantage')).not.toBeInTheDocument();
  });

  it('reserves the row when there is nothing to summarize', () => {
    render(
      <InlineCapturedSummary capturedPieces={[]} advantage={null} playerName="Panya" />
    );

    expect(screen.getByTestId('inline-captured-summary')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('opens a tooltip with counts, advantage, and piece values', () => {
    render(
      <InlineCapturedSummary
        playerName="Panya"
        capturedPieces={[{ type: 'S', count: 1, capturedColor: 'black' }]}
        advantage={2.5}
      />
    );

    fireEvent.click(screen.getByRole('button'));

    const popover = screen.getByTestId('captured-summary-popover');
    expect(popover).toHaveTextContent('Pieces Panya captured');
    expect(popover).toHaveTextContent('Khon (Bishop) ×1');
    expect(popover).toHaveTextContent('Ahead by 2.5 pts');
    expect(popover).toHaveTextContent('Bia 1, Met 2, Bia Ngai 2, Khon 2.5, Ma 3, Rua 5');
  });

  it('keeps the popover open after the mobile tap sequence and closes on a second tap', () => {
    render(
      <InlineCapturedSummary
        playerName="Panya"
        capturedPieces={[{ type: 'P', count: 1, capturedColor: 'black' }]}
        advantage={1}
      />
    );

    const summary = screen.getByTestId('inline-captured-summary');
    const button = screen.getByRole('button');

    fireEvent.mouseEnter(summary);
    fireEvent.focus(button);
    fireEvent.click(button);

    expect(screen.getByTestId('captured-summary-popover')).toBeInTheDocument();

    fireEvent.click(button);
    expect(screen.queryByTestId('captured-summary-popover')).not.toBeInTheDocument();
  });

  it('keeps the popover open when a desktop click follows hover', () => {
    render(
      <InlineCapturedSummary
        playerName="Panya"
        capturedPieces={[{ type: 'N', count: 1, capturedColor: 'white' }]}
        advantage={null}
      />
    );

    const summary = screen.getByTestId('inline-captured-summary');
    const button = screen.getByRole('button');

    fireEvent.mouseEnter(summary);
    expect(screen.getByTestId('captured-summary-popover')).toBeInTheDocument();

    fireEvent.click(button);
    expect(screen.getByTestId('captured-summary-popover')).toBeInTheDocument();

    fireEvent.mouseLeave(summary);
    expect(screen.getByTestId('captured-summary-popover')).toBeInTheDocument();
  });

  it('dismisses the popover on outside pointer, Escape, and blur', () => {
    render(
      <div>
        <InlineCapturedSummary
          playerName="Panya"
          capturedPieces={[{ type: 'R', count: 1, capturedColor: 'black' }]}
          advantage={5}
        />
        <button type="button">Outside</button>
      </div>
    );

    const button = screen.getByRole('button', { name: /Pieces Panya captured/ });
    fireEvent.click(button);
    expect(screen.getByTestId('captured-summary-popover')).toBeInTheDocument();

    fireEvent.pointerDown(screen.getByRole('button', { name: 'Outside' }));
    expect(screen.queryByTestId('captured-summary-popover')).not.toBeInTheDocument();

    fireEvent.click(button);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByTestId('captured-summary-popover')).not.toBeInTheDocument();

    fireEvent.focus(button);
    expect(screen.getByTestId('captured-summary-popover')).toBeInTheDocument();
    fireEvent.blur(button);
    expect(screen.queryByTestId('captured-summary-popover')).not.toBeInTheDocument();
  });
});
