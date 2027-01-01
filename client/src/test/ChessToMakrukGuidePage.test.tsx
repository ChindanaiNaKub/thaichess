import { act, fireEvent, render, screen } from '@testing-library/react';
import type { Board, Position } from '@shared/types';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import ChessToMakrukGuidePage from '../components/ChessToMakrukGuidePage';
import { I18nProvider } from '../lib/i18n';

type GuideBoardProps = {
  disabled?: boolean;
  board: Board;
  legalMoves: Position[];
  onSquareClick: (pos: Position) => void;
};

const { boardProps } = vi.hoisted(() => ({
  boardProps: { current: null as GuideBoardProps | null },
}));

vi.mock('../components/Header', () => ({
  default: ({ subtitle }: { subtitle?: string }) => <div data-testid="header">{subtitle}</div>,
}));

vi.mock('../components/PieceSVG', () => ({
  default: ({ type }: { type: string }) => <span data-testid={`piece-${type}`} />,
}));

vi.mock('../components/Board', () => ({
  default: (props: GuideBoardProps) => {
    boardProps.current = props;
    return <div data-testid="guide-board" data-disabled={String(Boolean(props.disabled))} />;
  },
}));

function wrapper({ children }: { children: ReactNode }) {
  return (
    <MemoryRouter initialEntries={['/chess-to-makruk']}>
      <I18nProvider>{children}</I18nProvider>
    </MemoryRouter>
  );
}

function clickSquare(row: number, col: number) {
  act(() => {
    boardProps.current?.onSquareClick({ row, col });
  });
}

describe('ChessToMakrukGuidePage', () => {
  beforeEach(() => {
    localStorage.setItem('thaichess-lang', 'en');
    boardProps.current = null;
  });

  it('walks a chess player through the renamed pieces with interactive moves', () => {
    render(<ChessToMakrukGuidePage />, { wrapper });

    expect(screen.getByRole('heading', { name: 'From chess to Thai chess' })).toBeInTheDocument();
    expect(screen.queryByText(/queen is a Met/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Next step' }));

    expect(screen.getByRole('heading', { name: 'Your queen is a Met.' })).toBeInTheDocument();
    clickSquare(3, 3);
    expect(boardProps.current?.legalMoves).toEqual(
      expect.arrayContaining([
        { row: 2, col: 2 },
        { row: 2, col: 4 },
        { row: 4, col: 2 },
        { row: 4, col: 4 },
      ]),
    );
    expect(boardProps.current?.legalMoves).toHaveLength(4);

    clickSquare(2, 2);
    expect(screen.getByText('That is a Met move: one diagonal step. That is the whole piece.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next step' })).toBeEnabled();

    fireEvent.click(screen.getByRole('button', { name: 'Next step' }));
    expect(screen.getByRole('heading', { name: 'Your bishop is a Khon.' })).toBeInTheDocument();
    clickSquare(3, 4);
    expect(boardProps.current?.legalMoves).toEqual(
      expect.arrayContaining([{ row: 4, col: 4 }]),
    );
    clickSquare(4, 4);
    expect(boardProps.current?.board[4][4]).toMatchObject({ type: 'S', color: 'white' });

    fireEvent.click(screen.getByRole('button', { name: 'Next step' }));
    expect(screen.getByRole('heading', { name: 'Pawns start on rank 3 and promote on rank 6.' })).toBeInTheDocument();
    clickSquare(4, 3);
    clickSquare(5, 3);
    expect(boardProps.current?.board[5][3]).toMatchObject({ type: 'PM', color: 'white' });
    expect(screen.getByText(/The pawn is now a Bia Ngai/)).toBeInTheDocument();
  });

  it('checks the unlearn quiz and shows the counting and ready steps', () => {
    render(<ChessToMakrukGuidePage />, { wrapper });

    fireEvent.click(screen.getByRole('button', { name: 'Next step' }));
    clickSquare(3, 3);
    clickSquare(2, 2);
    fireEvent.click(screen.getByRole('button', { name: 'Next step' }));
    clickSquare(3, 4);
    clickSquare(4, 4);
    fireEvent.click(screen.getByRole('button', { name: 'Next step' }));
    clickSquare(4, 3);
    clickSquare(5, 3);
    fireEvent.click(screen.getByRole('button', { name: 'Next step' }));

    expect(screen.getByRole('heading', { name: 'Unlearn three chess habits.' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Castling' }));
    fireEvent.click(screen.getByRole('button', { name: 'En passant' }));
    fireEvent.click(screen.getByRole('button', { name: 'Double-square first pawn move' }));
    fireEvent.click(screen.getByRole('button', { name: 'Check answer' }));

    expect(screen.getByText('Exactly. No castling, no en passant, no two-square pawn leaps.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next step' })).toBeEnabled();

    fireEvent.click(screen.getByRole('button', { name: 'Next step' }));
    expect(screen.getByRole('heading', { name: 'The endgame counting rule.' })).toBeInTheDocument();
    expect(screen.getByText('1 Ruea')).toBeInTheDocument();
    expect(screen.getByText('16')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Start 16-move countdown' }));
    expect(screen.getByText('16 moves left')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Next step' }));
    expect(screen.getByRole('heading', { name: 'You are ready to play Makruk.' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Play vs bot' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Try the lesson course' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Play online' })).toBeInTheDocument();
  });

  it('rejects the wrong piece move and keeps Next locked', () => {
    render(<ChessToMakrukGuidePage />, { wrapper });

    fireEvent.click(screen.getByRole('button', { name: 'Next step' }));
    clickSquare(0, 4);
    clickSquare(1, 4);

    expect(screen.getByRole('alert')).toHaveTextContent(/Pick the Met/);
    expect(screen.getByRole('button', { name: 'Next step' })).toBeDisabled();
  });
});
