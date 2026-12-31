import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { ComponentProps } from 'react';
import { render, fireEvent } from '@testing-library/react';
import type { Board as BoardType, Position, PieceColor, Move } from '@shared/types';
import { createInitialBoard } from '@shared/engine';
import Board, { type Arrow } from '../components/Board';
import { ensureTranslations } from '../lib/i18nRuntime';

vi.mock('../components/PieceSVG', () => ({
  default: ({ type, color }: { type: string; color: string }) => {
    return <div data-testid={`piece-${type}-${color}`} />;
  },
}));

vi.mock('../lib/pieceStyle', async () => {
  const actual = await vi.importActual<typeof import('../lib/pieceStyle')>('../lib/pieceStyle');

  return {
    ...actual,
    useBoardAppearance: () => ({
      boardTheme: {
        baseColor: '#d0b285',
        gridColor: '#8c6b42',
        surfaceBackground: 'linear-gradient(180deg, rgba(255,255,255,0.12), transparent 16%, transparent 82%, rgba(77,52,24,0.08)), #d0b285',
        frameBackground: 'linear-gradient(180deg, rgba(120,85,45,0.4), rgba(48,33,21,0.56))',
        coordinateColor: '#775a38',
        hoverBackground: 'linear-gradient(180deg, rgba(255,255,255,0.1), transparent 45%), #dbc096',
        selectedBackground: 'linear-gradient(180deg, rgba(255,255,255,0.12), transparent 45%), #c5a36f',
        selectedRing: '#f1e1b8',
        lastMoveBackground: 'linear-gradient(180deg, rgba(255,255,255,0.08), transparent 42%), #cfb47c',
        premoveBackground: 'linear-gradient(180deg, rgba(255,255,255,0.08), transparent 42%), #b8c19b',
        premoveRing: '#dce3ba',
        legalDot: 'rgba(36, 30, 24, 0.28)',
        legalCapture: 'rgba(36, 30, 24, 0.28)',
        checkOverlay: 'radial-gradient(ellipse at center, rgba(177, 51, 39, 0.74) 0%, rgba(114, 26, 21, 0.34) 56%, transparent 82%)',
        legacyPreviewLight: '#ead3b0',
        legacyPreviewDark: '#b48758',
        material: 'wood',
        validation: {
          gridContrast: 1.5,
          weakestPieceContrast: 2.5,
        },
      },
    }),
  };
});

const createProps = (overrides: Partial<ComponentProps<typeof Board>> = {}): ComponentProps<typeof Board> => ({
  board: createInitialBoard(),
  playerColor: 'white' as PieceColor,
  isMyTurn: true,
  legalMoves: [],
  selectedSquare: null,
  lastMove: null,
  isCheck: false,
  checkSquare: null,
  onSquareClick: vi.fn(),
  onPieceDrop: vi.fn(),
  ...overrides,
});

describe('Board Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.setItem('thaichess-lang', 'en');
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(() => ({
      x: 0,
      y: 0,
      width: 800,
      height: 800,
      top: 0,
      right: 800,
      bottom: 800,
      left: 0,
      toJSON: () => ({}),
    }));
  });

  describe('Rendering', () => {
    it('should render 64 squares', () => {
      const { container } = render(<Board {...createProps()} />);
      const squares = container.querySelectorAll('[class*="board-square"]');
      expect(squares.length).toBe(64);
    });

    it('should render pieces on the board', () => {
      const { container } = render(<Board {...createProps()} />);
      const pieces = container.querySelectorAll('[data-testid^="piece-"]');
      expect(pieces.length).toBe(32);
    });

    it('should render white king', () => {
      const { container } = render(<Board {...createProps()} />);
      const whiteKing = container.querySelector('[data-testid="piece-K-white"]');
      expect(whiteKing).toBeInTheDocument();
    });

    it('should render black king', () => {
      const { container } = render(<Board {...createProps()} />);
      const blackKing = container.querySelector('[data-testid="piece-K-black"]');
      expect(blackKing).toBeInTheDocument();
    });

    it('should render promoted pawns with the stored owner color', () => {
      const board: BoardType = Array.from({ length: 8 }, () => Array(8).fill(null));
      board[5][7] = { type: 'PM', color: 'white' };
      board[2][7] = { type: 'PM', color: 'black' };

      const { container } = render(<Board {...createProps({ board })} />);

      expect(container.querySelector('[data-testid="piece-PM-white"]')).toBeInTheDocument();
      expect(container.querySelector('[data-testid="piece-PM-black"]')).toBeInTheDocument();
    });

    it('should render English file labels by default', () => {
      const { getByTestId } = render(<Board {...createProps()} />);

      expect(getByTestId('board-file-label-0')).toHaveTextContent('a');
      expect(getByTestId('board-file-label-1')).toHaveTextContent('b');
      expect(getByTestId('board-file-label-7')).toHaveTextContent('h');
      expect(getByTestId('board-rank-label-0')).toHaveTextContent('1');
      expect(getByTestId('board-rank-label-7')).toHaveTextContent('8');
    });

    it('should announce the piece name and colour in each square label', async () => {
      await ensureTranslations('en');
      const { getByTestId } = render(<Board {...createProps()} />);

      expect(getByTestId('board-square-0-4')).toHaveAttribute('aria-label', 'e1, Met (Queen), White');
      expect(getByTestId('board-square-3-4')).toHaveAttribute('aria-label', 'e4');
    });

    it('should render Thai file labels when Thai is selected', () => {
      window.localStorage.setItem('thaichess-lang', 'th');

      const { getByTestId } = render(<Board {...createProps()} />);

      expect(getByTestId('board-file-label-0')).toHaveTextContent('ก');
      expect(getByTestId('board-file-label-1')).toHaveTextContent('ข');
      expect(getByTestId('board-file-label-2')).toHaveTextContent('ค');
      expect(getByTestId('board-file-label-7')).toHaveTextContent('ญ');
    });

    it('should keep file labels oriented with the black side view', () => {
      const { container } = render(<Board {...createProps({ playerColor: 'black' })} />);

      const visibleFiles = [...container.querySelectorAll('.board-coordinate-file')]
        .map((label) => label.textContent);
      expect(visibleFiles).toEqual(['h', 'g', 'f', 'e', 'd', 'c', 'b', 'a']);
    });
  });

  describe('Square Highlighting', () => {
    it('should highlight selected square', () => {
      const selectedSquare: Position = { row: 2, col: 4 };
      const { container } = render(
        <Board {...createProps({ selectedSquare })} />
      );
      const selectedSquareEl = container.querySelector('.board-square-selected');
      expect(selectedSquareEl).toBeInTheDocument();
    });

    it('should highlight last move squares', () => {
      const lastMove: Move = {
        from: { row: 2, col: 4 },
        to: { row: 3, col: 4 },
      };
      const { container } = render(
        <Board {...createProps({ lastMove })} />
      );
      const lastMoveSquares = container.querySelectorAll('[class*="board-square-lastmove"]');
      expect(lastMoveSquares.length).toBe(2);
      expect(container.querySelector('[data-testid="board-lastmove-overlay-from-2-4"]')).toBeInTheDocument();
      expect(container.querySelector('[data-testid="board-lastmove-overlay-to-3-4"]')).toBeInTheDocument();
    });

    it('should highlight check square', () => {
      const checkSquare: Position = { row: 0, col: 4 };
      const { container } = render(
        <Board {...createProps({ isCheck: true, checkSquare })} />
      );
      const checkSquareEl = container.querySelector('.board-square-check');
      expect(checkSquareEl).toBeInTheDocument();
    });

    it('should show legal move dots', () => {
      const legalMoves: Position[] = [{ row: 3, col: 4 }, { row: 3, col: 3 }];
      const { container } = render(<Board {...createProps({ legalMoves })} />);
      const legalDots = container.querySelectorAll('.legal-dot');
      expect(legalDots.length).toBe(legalMoves.length);
    });

    it('should highlight premove squares', () => {
      const premove = { from: { row: 2, col: 4 }, to: { row: 3, col: 4 } };
      const { container } = render(<Board {...createProps({ premove })} />);
      const premoveSquares = container.querySelectorAll('[class*="board-square-premove"]');
      expect(premoveSquares.length).toBe(2);
    });
  });

  describe('Arrows', () => {
    it('should render arrows', () => {
      const arrows: Arrow[] = [
        { from: { row: 2, col: 4 }, to: { row: 4, col: 4 }, color: '#15781B' },
      ];
      const { container } = render(<Board {...createProps({ arrows })} />);
      const svg = container.querySelector('svg');
      expect(svg).toBeInTheDocument();
      const lines = svg?.querySelectorAll('line');
      expect(lines?.length).toBe(1);
    });

    it('should render multiple arrows', () => {
      const arrows: Arrow[] = [
        { from: { row: 2, col: 4 }, to: { row: 4, col: 4 }, color: '#15781B' },
        { from: { row: 2, col: 3 }, to: { row: 4, col: 2 }, color: '#e84040' },
      ];
      const { container } = render(<Board {...createProps({ arrows })} />);
      const lines = container.querySelectorAll('svg line');
      expect(lines.length).toBe(2);
    });

    it('should not render svg when no arrows', () => {
      const { container } = render(<Board {...createProps({ arrows: [] })} />);
      const svg = container.querySelector('svg');
      expect(svg).not.toBeInTheDocument();
    });

    it('should create an arrow on right-drag when using internal arrows', () => {
      const { getByTestId, container } = render(<Board {...createProps()} />);

      fireEvent.mouseDown(getByTestId('board-square-2-4'), { button: 2, clientX: 450, clientY: 550 });
      fireEvent.mouseMove(getByTestId('board'), { clientX: 450, clientY: 450 });
      fireEvent.mouseUp(getByTestId('board'), { button: 2, clientX: 450, clientY: 450, shiftKey: true });

      const arrowLines = container.querySelectorAll('svg line');
      expect(arrowLines.length).toBe(1);
      expect(arrowLines[0]).toHaveAttribute('stroke', '#e84040');
    });

    it('should clear external arrows on left mouse down before normal interaction', () => {
      const onArrowsChange = vi.fn();
      const arrows: Arrow[] = [
        { from: { row: 2, col: 4 }, to: { row: 3, col: 4 }, color: '#15781B' },
      ];

      const { getByTestId } = render(
        <Board {...createProps({ arrows, onArrowsChange })} />
      );

      fireEvent.mouseDown(getByTestId('board-square-2-4'), { button: 0, clientX: 450, clientY: 550 });

      expect(onArrowsChange).toHaveBeenCalledWith([]);
    });
  });

  describe('Interactions', () => {
    it('should call onSquareClick when square is clicked', () => {
      const onSquareClick = vi.fn();
      const { container } = render(<Board {...createProps({ onSquareClick })} />);
      const squares = container.querySelectorAll('[class*="board-square"]');
      fireEvent.click(squares[0]);
      expect(onSquareClick).toHaveBeenCalled();
    });

    it('should prevent context menu', () => {
      const { container } = render(<Board {...createProps()} />);
      const board = container.firstChild as HTMLElement;
      const contextMenuEvent = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
      board.dispatchEvent(contextMenuEvent);
      expect(contextMenuEvent.defaultPrevented).toBe(true);
    });

    it('should call onPieceDrop when dragging a piece to another square', () => {
      const onPieceDrop = vi.fn();
      const { getByTestId } = render(<Board {...createProps({ onPieceDrop })} />);

      fireEvent.mouseDown(getByTestId('board-square-2-4'), { button: 0, clientX: 450, clientY: 550 });
      fireEvent.mouseMove(getByTestId('board'), { clientX: 450, clientY: 450 });
      fireEvent.mouseUp(getByTestId('board'), { button: 0, clientX: 450, clientY: 450 });

      expect(onPieceDrop).toHaveBeenCalledWith({ row: 2, col: 4 }, { row: 3, col: 4 });
    });

    it('should call onPieceDrop when a touch drag ends on a different square', () => {
      const onPieceDrop = vi.fn();
      const { getByTestId } = render(<Board {...createProps({ onPieceDrop })} />);
      const sourceSquare = getByTestId('board-square-2-4');
      const board = getByTestId('board');

      fireEvent.touchStart(sourceSquare, {
        touches: [{ clientX: 450, clientY: 550 }],
      });
      fireEvent.touchMove(board, {
        touches: [{ clientX: 450, clientY: 450 }],
      });
      fireEvent.touchEnd(board, {
        changedTouches: [{ clientX: 450, clientY: 450 }],
      });

      expect(onPieceDrop).toHaveBeenCalledWith({ row: 2, col: 4 }, { row: 3, col: 4 });
    });

    it('should allow dragging the side to move even when board orientation stays white', () => {
      const onPieceDrop = vi.fn();
      const { getByTestId } = render(
        <Board
          {...createProps({
            playerColor: 'white',
            draggableColor: 'black',
            onPieceDrop,
          })}
        />
      );

      fireEvent.mouseDown(getByTestId('board-square-5-4'), { button: 0, clientX: 450, clientY: 250 });
      fireEvent.mouseMove(getByTestId('board'), { clientX: 450, clientY: 350 });
      fireEvent.mouseUp(getByTestId('board'), { button: 0, clientX: 450, clientY: 350 });

      expect(onPieceDrop).toHaveBeenCalledWith({ row: 5, col: 4 }, { row: 4, col: 4 });
    });

    it('should ignore click and touch interactions when disabled', () => {
      const onSquareClick = vi.fn();
      const onPieceDrop = vi.fn();
      const { getByTestId } = render(
        <Board {...createProps({ disabled: true, onSquareClick, onPieceDrop })} />
      );

      fireEvent.click(getByTestId('board-square-2-4'));
      fireEvent.touchStart(getByTestId('board-square-2-4'), {
        touches: [{ clientX: 450, clientY: 550 }],
      });
      fireEvent.touchEnd(getByTestId('board'), {
        changedTouches: [{ clientX: 450, clientY: 450 }],
      });

      expect(onSquareClick).not.toHaveBeenCalled();
      expect(onPieceDrop).not.toHaveBeenCalled();
    });
  });

  describe('Keyboard model', () => {
    it('exposes a single tab stop and hides square stops', () => {
      const { getByTestId, container } = render(<Board {...createProps()} />);

      const board = getByTestId('board');
      expect(board).toHaveAttribute('tabindex', '0');
      expect(board).toHaveAttribute('role', 'application');

      const squares = container.querySelectorAll('[data-testid^="board-square-"]');
      expect(squares.length).toBe(64);
      for (const square of squares) {
        expect(square).not.toHaveAttribute('tabindex');
      }
    });

    it('moves the square cursor with arrow keys and announces the square', () => {
      const { getByTestId } = render(<Board {...createProps()} />);
      const board = getByTestId('board');

      expect(board.getAttribute('aria-activedescendant')).toMatch(/-square-0-4$/);

      fireEvent.keyDown(board, { key: 'ArrowUp' });
      expect(board.getAttribute('aria-activedescendant')).toMatch(/-square-1-4$/);
      fireEvent.keyDown(board, { key: 'ArrowUp' });
      expect(board.getAttribute('aria-activedescendant')).toMatch(/-square-2-4$/);

      expect(getByTestId('board-announcer')).toHaveTextContent('e3');
    });

    it('selects and moves with Enter and Space', () => {
      const onSquareClick = vi.fn();
      const { getByTestId } = render(<Board {...createProps({ onSquareClick })} />);
      const board = getByTestId('board');

      fireEvent.keyDown(board, { key: 'ArrowUp' });
      fireEvent.keyDown(board, { key: 'ArrowUp' });
      fireEvent.keyDown(board, { key: 'Enter' });
      expect(onSquareClick).toHaveBeenLastCalledWith({ row: 2, col: 4 });

      fireEvent.keyDown(board, { key: ' ' });
      expect(onSquareClick).toHaveBeenCalledTimes(2);
    });

    it('announces selection and moves', () => {
      const { getByTestId, rerender } = render(<Board {...createProps()} />);
      const announcer = getByTestId('board-announcer');

      rerender(<Board {...createProps({ selectedSquare: { row: 2, col: 4 } })} />);
      expect(announcer).toHaveTextContent(/Selected/i);
      expect(announcer).toHaveTextContent('e3');

      rerender(
        <Board
          {...createProps({
            selectedSquare: null,
            lastMove: { from: { row: 2, col: 4 }, to: { row: 3, col: 4 } },
          })}
        />,
      );
      expect(announcer).toHaveTextContent(/Move e3 to e4/i);
    });

    it('removes inert boards from the tab order and accessibility tree', () => {
      const { getByTestId, queryByTestId, container } = render(
        <Board {...createProps({ interactive: false })} />,
      );

      const board = getByTestId('board');
      expect(board).not.toHaveAttribute('tabindex');
      expect(board).toHaveAttribute('aria-hidden', 'true');
      expect(board).not.toHaveAttribute('aria-activedescendant');
      expect(queryByTestId('board-announcer')).toBeNull();
      expect(container.querySelector('[data-testid^="board-square-"][tabindex]')).toBeNull();
    });
  });

  describe('Edge Cases', () => {
    it('should render empty board', () => {
      const emptyBoard: BoardType = Array(8).fill(null).map(() => Array(8).fill(null));
      const { container } = render(<Board {...createProps({ board: emptyBoard })} />);
      const pieces = container.querySelectorAll('[data-testid^="piece-"]');
      expect(pieces.length).toBe(0);
    });

    it('hides coordinates and can label every square', () => {
      const { queryByTestId } = render(
        <Board {...createProps({ showCoordinates: false })} />
      );
      expect(queryByTestId('board-file-label-0')).toBeNull();

      const labeled = render(
        <Board {...createProps({ showCoordinates: true, coordinatesOnEverySquare: true })} />
      );
      expect(labeled.getByTestId('board-square-coord-0-0')).toHaveTextContent('a1');
    });

    it('does not drag pieces in click-only mode', () => {
      const onPieceDrop = vi.fn();
      const onSquareClick = vi.fn();
      const { getByTestId } = render(
        <Board {...createProps({ clickOnly: true, onPieceDrop, onSquareClick })} />
      );
      fireEvent.mouseDown(getByTestId('board-square-0-0'));
      fireEvent.mouseUp(getByTestId('board'));
      fireEvent.click(getByTestId('board-square-0-0'));
      expect(onPieceDrop).not.toHaveBeenCalled();
      expect(onSquareClick).toHaveBeenCalledWith({ row: 0, col: 0 });
    });

    it('should render square highlights and annotations', () => {
      const { getByTestId, getByText } = render(
        <Board
          {...createProps({
            squareHighlights: [{ pos: { row: 2, col: 4 }, color: 'rgb(255, 0, 0)' }],
            squareAnnotations: [{ pos: { row: 2, col: 4 }, icon: '!', bgColor: 'gold' }],
          })}
        />
      );

      expect(getByTestId('board-square-2-4')).toHaveStyle({ backgroundColor: 'rgb(255, 0, 0)' });
      expect(getByText('!')).toBeInTheDocument();
    });
  });
});
