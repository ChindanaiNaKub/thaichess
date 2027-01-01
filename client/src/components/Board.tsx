import { useState, useCallback, useRef, useEffect, useLayoutEffect, useId, memo, type CSSProperties, type KeyboardEvent, type MouseEvent, type ReactNode, type TouchEvent } from 'react';
import type { Board as BoardType, Position, PieceColor, Move, Piece } from '@shared/types';
import { getBoardFileLabel, getBoardRankLabel } from '../lib/boardNotation';
import { getPieceColorKey, getPieceNameKey } from '../lib/pieceLabels';
import { translate, type Language } from '../lib/i18nRuntime';
import { useCurrentLanguage } from '../lib/i18n';
import { useBoardAppearance } from '../lib/pieceStyle';
import { PIECE_SLIDE_MS, moveKey, planPieceSlide, prefersReducedMotion, type SlidePlan } from '../lib/boardAnimation';
import { playIllegalSound } from '../lib/sounds';
import PieceSVG from './PieceSVG';

import type { Arrow, SquareHighlight } from '../lib/boardTypes';

export type { Arrow, SquareHighlight };

export interface SquareAnnotation {
  pos: Position;
  icon: ReactNode;
  bgColor: string;
}

function handleContextMenu(e: MouseEvent) {
  e.preventDefault();
}

interface BoardSquareProps {
  displayRow: number;
  displayCol: number;
  boardRow: number;
  boardCol: number;
  piece: Piece | null;
  isDragging: boolean;
  legal: boolean;
  lastMoveRole: 'from' | 'to' | null;
  annotation: SquareAnnotation | null;
  highlightColor: string | null;
  selected: boolean;
  check: boolean;
  premove: boolean;
  cursor: boolean;
  squareId: string;
  animationState?: 'lift' | 'settle';
  lang: Language;
  showEdgeCoordinates: boolean;
  coordinatesOnEverySquare: boolean;
  onMouseDown: (e: MouseEvent<HTMLDivElement>, row: number, col: number) => void;
  onTouchStart: (e: TouchEvent<HTMLDivElement>, row: number, col: number) => void;
  onClick: (row: number, col: number) => void;
}

const BoardSquare = memo(function BoardSquare({
  displayRow,
  displayCol,
  boardRow,
  boardCol,
  piece,
  isDragging,
  legal,
  lastMoveRole,
  annotation,
  highlightColor,
  selected,
  check,
  premove,
  cursor,
  squareId,
  animationState,
  lang,
  showEdgeCoordinates,
  coordinatesOnEverySquare,
  onMouseDown,
  onTouchStart,
  onClick,
}: BoardSquareProps) {
  const classes = ['board-square', 'board-square-neutral'];
  if (highlightColor) {
    classes.length = 0;
    classes.push('board-square');
  } else if (premove) {
    classes.push('board-square-premove');
  } else if (selected) {
    classes.push('board-square-selected');
  } else if (lastMoveRole) {
    classes.push('board-square-lastmove');
  }

  if (check) {
    classes.push('board-square-check');
  }

  if (cursor) {
    classes.push('board-square-cursor');
  }

  const hasCapture = legal && piece !== null;
  const animationClass = animationState === 'lift' ? 'piece-lift' : animationState === 'settle' ? 'piece-landed' : '';
  const coordinateLabel = `${getBoardFileLabel(boardCol, lang)}${getBoardRankLabel(boardRow)}`;
  const baseSquareLabel = piece
    ? `${coordinateLabel}, ${translate(getPieceNameKey(piece.type), undefined, lang)}, ${translate(getPieceColorKey(piece.color), undefined, lang)}`
    : coordinateLabel;
  const squareLabel = legal
    ? `${baseSquareLabel}, ${translate('board.legal_move', undefined, lang)}`
    : baseSquareLabel;

  return (
    <div
      id={squareId}
      role="button"
      aria-label={squareLabel}
      className={`absolute ${classes.join(' ')} select-none`}
      data-testid={`board-square-${boardRow}-${boardCol}`}
      style={{
        left: `${displayCol * 12.5}%`,
        top: `${displayRow * 12.5}%`,
        width: '12.5%',
        height: '12.5%',
        ...(highlightColor ? { backgroundColor: highlightColor } : undefined),
      }}
      onMouseDown={(e) => onMouseDown(e, boardRow, boardCol)}
      onTouchStart={(e) => onTouchStart(e, boardRow, boardCol)}
      onClick={() => onClick(boardRow, boardCol)}
    >
      {showEdgeCoordinates && displayCol === 0 && (
        <span
          className="board-coordinate board-coordinate-rank top-0.5 left-1"
          data-testid={`board-rank-label-${boardRow}`}
          aria-hidden="true"
          style={{ color: 'var(--board-coordinate)' }}
        >
          {getBoardRankLabel(boardRow)}
        </span>
      )}
      {showEdgeCoordinates && displayRow === 7 && (
        <span
          className="board-coordinate board-coordinate-file bottom-0.5 right-1"
          data-testid={`board-file-label-${boardCol}`}
          aria-hidden="true"
          style={{ color: 'var(--board-coordinate)' }}
        >
          {getBoardFileLabel(boardCol, lang)}
        </span>
      )}
      {coordinatesOnEverySquare && (
        <span
          className="board-coordinate board-coordinate-square bottom-0.5 left-1"
          data-testid={`board-square-coord-${boardRow}-${boardCol}`}
          aria-hidden="true"
          style={{ color: 'var(--board-coordinate)' }}
        >
          {coordinateLabel}
        </span>
      )}

      {lastMoveRole && (
        <div
          className={`board-lastmove-overlay board-lastmove-overlay-${lastMoveRole}`}
          data-testid={`board-lastmove-overlay-${lastMoveRole}-${boardRow}-${boardCol}`}
        />
      )}

      {legal && !hasCapture && <div className="legal-dot" />}
      {legal && hasCapture && <div className="legal-capture" />}

      {piece && !isDragging && (
        <div
          className={`absolute board-piece z-[2] flex items-center justify-center piece ${selected ? 'piece-selected' : ''} ${animationClass}`}
          data-testid={`board-piece-${boardRow}-${boardCol}`}
        >
          <PieceSVG type={piece.type} color={piece.color} className="w-full h-full" />
        </div>
      )}

      {annotation && (
        <div
          className="absolute pointer-events-none flex items-center justify-center rounded-full shadow-lg border-2 border-white/80"
          style={{
            top: '4%',
            right: '4%',
            width: '32%',
            height: '32%',
            backgroundColor: annotation.bgColor,
            color: '#20170b',
            zIndex: 60,
          }}
        >
          {typeof annotation.icon === 'string' ? (
            <span
              style={{
                fontSize: '72%',
                fontWeight: 800,
                fontFamily: '"Noto Sans Thai", "Noto Sans", "DejaVu Sans", system-ui, sans-serif',
                lineHeight: 1,
                textShadow: '0 1px 0 rgba(255,255,255,0.35)',
              }}
            >
              {annotation.icon}
            </span>
          ) : (
            annotation.icon
          )}
        </div>
      )}
    </div>
  );
});

interface BoardProps {
  board: BoardType;
  playerColor: PieceColor | null;
  draggableColor?: PieceColor | null;
  isMyTurn: boolean;
  legalMoves: Position[];
  selectedSquare: Position | null;
  lastMove: Move | null;
  isCheck: boolean;
  checkSquare: Position | null;
  onSquareClick: (pos: Position) => void;
  onSquareRightClick?: (pos: Position) => void;
  onPieceDrop: (from: Position, to: Position) => void;
  disabled?: boolean;
  premove?: { from: Position; to: Position } | null;
  arrows?: Arrow[];
  onArrowsChange?: (arrows: Arrow[]) => void;
  squareHighlights?: SquareHighlight[];
  squareAnnotations?: SquareAnnotation[];
  allowAnyPieceDrag?: boolean;
  className?: string;
  showCoordinates?: boolean;
  coordinatesOnEverySquare?: boolean;
  clickOnly?: boolean;
  interactive?: boolean;
}

export default memo(function Board({
  board,
  playerColor,
  draggableColor: draggableColorProp,
  legalMoves,
  selectedSquare,
  lastMove,
  isCheck,
  checkSquare,
  onSquareClick,
  onSquareRightClick,
  onPieceDrop,
  disabled,
  premove,
  arrows: externalArrows,
  onArrowsChange,
  squareHighlights,
  squareAnnotations,
  allowAnyPieceDrag = false,
  className,
  showCoordinates: showCoordinatesProp,
  coordinatesOnEverySquare = false,
  clickOnly = false,
  interactive = true,
}: BoardProps) {
  const { boardTheme, showCoordinates: appearanceShowCoordinates = true, pieceScale = 100, pieceAnimation = true } = useBoardAppearance();
  const showCoordinates = showCoordinatesProp ?? appearanceShowCoordinates;
  const lang = useCurrentLanguage();
  const boardId = useId();
  const [dragPiece, setDragPiece] = useState<Position | null>(null);
  const [dragPos, setDragPos] = useState<{ x: number; y: number } | null>(null);
  const [internalArrows, setInternalArrows] = useState<Arrow[]>([]);
  const [rightClickStart, setRightClickStart] = useState<Position | null>(null);
  const [rightDragPos, setRightDragPos] = useState<{ x: number; y: number } | null>(null);
  const [pieceAnimations, setPieceAnimations] = useState<Map<string, 'lift' | 'settle'>>(new Map());
  const [slide, setSlide] = useState<SlidePlan | null>(null);
  const [slideAtOrigin, setSlideAtOrigin] = useState(true);
  const [announcement, setAnnouncement] = useState('');
  const boardRef = useRef<HTMLDivElement>(null);
  const previousBoardRef = useRef<BoardType | null>(null);
  const skipDragSlideRef = useRef(false);
  const slideTimerRef = useRef<number | null>(null);
  const animationTimersRef = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());

  useEffect(() => () => {
    animationTimersRef.current.forEach((timerId) => clearTimeout(timerId));
    animationTimersRef.current.clear();
  }, []);

  const clearPieceAnimationLater = useCallback((key: string, delayMs: number) => {
    const timerId = setTimeout(() => {
      animationTimersRef.current.delete(timerId);
      setPieceAnimations(prev => {
        const newMap = new Map(prev);
        newMap.delete(key);
        return newMap;
      });
    }, delayMs);
    animationTimersRef.current.add(timerId);
  }, []);
  const lastAnimatedMoveKeyRef = useRef<string | null>(null);

  const arrows = externalArrows ?? internalArrows;
  const draggableColor = draggableColorProp ?? playerColor;
  const setArrows = useCallback((newArrows: Arrow[]) => {
    if (onArrowsChange) {
      onArrowsChange(newArrows);
    } else {
      setInternalArrows(newArrows);
    }
  }, [onArrowsChange]);

  const isFlipped = playerColor === 'black';

  const getBoardRow = (displayRow: number) => isFlipped ? displayRow : 7 - displayRow;
  const getBoardCol = (displayCol: number) => isFlipped ? 7 - displayCol : displayCol;
  const getDisplayRow = (row: number) => isFlipped ? row : 7 - row;
  const getDisplayCol = (col: number) => isFlipped ? 7 - col : col;
  const getSquareId = (row: number, col: number) => `${boardId}-square-${row}-${col}`;

  const [cursor, setCursor] = useState<Position>(() => {
    if (selectedSquare) return { row: selectedSquare.row, col: selectedSquare.col };
    if (lastMove) return { row: lastMove.to.row, col: lastMove.to.col };
    return { row: isFlipped ? 7 : 0, col: 4 };
  });

  const describeSquare = useCallback((row: number, col: number) => {
    const piece = board[row][col];
    const coordinate = `${getBoardFileLabel(col, lang)}${getBoardRankLabel(row)}`;
    if (!piece) return coordinate;
    return `${coordinate}, ${translate(getPieceNameKey(piece.type), undefined, lang)}, ${translate(getPieceColorKey(piece.color), undefined, lang)}`;
  }, [board, lang]);

  const selectedRef = useRef(selectedSquare);
  useEffect(() => {
    if (!interactive) {
      selectedRef.current = selectedSquare;
      return;
    }
    const previous = selectedRef.current;
    selectedRef.current = selectedSquare;
    const same = previous?.row === selectedSquare?.row && previous?.col === selectedSquare?.col;
    if (same) return;
    if (selectedSquare) {
      setAnnouncement(
        `${translate('board.selected', undefined, lang)} ${describeSquare(selectedSquare.row, selectedSquare.col)}`,
      );
    } else if (previous) {
      setAnnouncement(translate('board.deselected', undefined, lang));
    }
  }, [selectedSquare, interactive, describeSquare, lang]);

  const lastMoveKeyRef = useRef<string | null | undefined>(undefined);
  useEffect(() => {
    const nextKey = moveKey(lastMove);
    const previousKey = lastMoveKeyRef.current;
    lastMoveKeyRef.current = nextKey;
    if (previousKey === undefined || previousKey === nextKey) return;
    if (!interactive || !lastMove) return;
    setAnnouncement(translate('board.move', {
      from: `${getBoardFileLabel(lastMove.from.col, lang)}${getBoardRankLabel(lastMove.from.row)}`,
      to: `${getBoardFileLabel(lastMove.to.col, lang)}${getBoardRankLabel(lastMove.to.row)}`,
    }, lang));
  }, [lastMove, interactive, lang]);

  const prevCheckRef = useRef(isCheck);
  useEffect(() => {
    const previous = prevCheckRef.current;
    prevCheckRef.current = isCheck;
    if (!interactive || previous || !isCheck) return;
    setAnnouncement(translate('announce.check', undefined, lang));
  }, [isCheck, interactive, lang]);

  const isLegalMove = useCallback((row: number, col: number) => {
    return legalMoves.some(m => m.row === row && m.col === col);
  }, [legalMoves]);

  const getLastMoveRole = useCallback((row: number, col: number): 'from' | 'to' | null => {
    if (!lastMove) return null;
    if (lastMove.from.row === row && lastMove.from.col === col) return 'from';
    if (lastMove.to.row === row && lastMove.to.col === col) return 'to';
    return null;
  }, [lastMove]);

  const isSelected = useCallback((row: number, col: number) => {
    return selectedSquare?.row === row && selectedSquare?.col === col;
  }, [selectedSquare]);

  const isCheckSquare = useCallback((row: number, col: number) => {
    return isCheck && checkSquare?.row === row && checkSquare?.col === col;
  }, [isCheck, checkSquare]);

  const isPremoveSquare = useCallback((row: number, col: number) => {
    if (!premove) return false;
    return (premove.from.row === row && premove.from.col === col) ||
           (premove.to.row === row && premove.to.col === col);
  }, [premove]);

  const getSquareHighlight = useCallback((row: number, col: number): string | null => {
    if (!squareHighlights) return null;
    const hl = squareHighlights.find(h => h.pos.row === row && h.pos.col === col);
    return hl ? hl.color : null;
  }, [squareHighlights]);

  const getSquareAnnotation = useCallback((row: number, col: number): SquareAnnotation | null => {
    if (!squareAnnotations) return null;
    return squareAnnotations.find(a => a.pos.row === row && a.pos.col === col) || null;
  }, [squareAnnotations]);

  const getSquareFromEvent = (clientX: number, clientY: number): Position | null => {
    if (!boardRef.current) return null;
    const rect = boardRef.current.getBoundingClientRect();
    const squareSize = rect.width / 8;
    const displayCol = Math.floor((clientX - rect.left) / squareSize);
    const displayRow = Math.floor((clientY - rect.top) / squareSize);
    if (displayRow < 0 || displayRow >= 8 || displayCol < 0 || displayCol >= 8) return null;
    return { row: getBoardRow(displayRow), col: getBoardCol(displayCol) };
  };

  const handleMouseDown = useCallback((e: MouseEvent, row: number, col: number) => {
    if (e.button === 2) {
      setRightClickStart({ row, col });
      if (boardRef.current) {
        const rect = boardRef.current.getBoundingClientRect();
        setRightDragPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
      }
      return;
    }

    if (e.button !== 0) return;

    if (arrows.length > 0) {
      setArrows([]);
    }

    if (disabled) return;
    if (clickOnly) return;
    const piece = board[row][col];
    if (piece && (allowAnyPieceDrag || piece.color === draggableColor)) {
      setDragPiece({ row, col });
      setPieceAnimations(prev => new Map(prev).set(`${row}-${col}`, 'lift'));
      clearPieceAnimationLater(`${row}-${col}`, 150);
      onSquareClick({ row, col });
    }
  }, [arrows, setArrows, disabled, board, allowAnyPieceDrag, draggableColor, onSquareClick, clickOnly, clearPieceAnimationLater]);

  const handleMouseMove = (e: MouseEvent) => {
    if (rightClickStart && boardRef.current) {
      const rect = boardRef.current.getBoundingClientRect();
      setRightDragPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
    }

    if (!dragPiece || !boardRef.current) return;
    const rect = boardRef.current.getBoundingClientRect();
    setDragPos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  };

  const handleMouseUp = (e: MouseEvent) => {
    if (e.button === 2 && rightClickStart) {
      const target = getSquareFromEvent(e.clientX, e.clientY);
      if (target) {
        if (target.row === rightClickStart.row && target.col === rightClickStart.col) {
          if (onSquareRightClick) {
            onSquareRightClick(rightClickStart);
          } else {
            setArrows([]);
          }
        } else {
          const arrowColor = e.shiftKey ? '#e84040' : '#15781B';
          const newArrow: Arrow = { from: rightClickStart, to: target, color: arrowColor };
          const exists = arrows.findIndex(
            a => a.from.row === newArrow.from.row && a.from.col === newArrow.from.col &&
                 a.to.row === newArrow.to.row && a.to.col === newArrow.to.col
          );
          if (exists >= 0) {
            setArrows(arrows.filter((_, i) => i !== exists));
          } else {
            setArrows([...arrows, newArrow]);
          }
        }
      }
      setRightClickStart(null);
      setRightDragPos(null);
      return;
    }

    if (!dragPiece || !boardRef.current) {
      setDragPiece(null);
      setDragPos(null);
      return;
    }

    const rect = boardRef.current.getBoundingClientRect();
    const squareSize = rect.width / 8;
    const displayCol = Math.floor((e.clientX - rect.left) / squareSize);
    const displayRow = Math.floor((e.clientY - rect.top) / squareSize);

    if (displayRow >= 0 && displayRow < 8 && displayCol >= 0 && displayCol < 8) {
      const targetRow = getBoardRow(displayRow);
      const targetCol = getBoardCol(displayCol);

      if (targetRow !== dragPiece.row || targetCol !== dragPiece.col) {
        const legalDrop = legalMoves.length === 0 || legalMoves.some((move) => move.row === targetRow && move.col === targetCol);
        if (!legalDrop) {
          playIllegalSound();
        } else {
          skipDragSlideRef.current = true;
        }
        onPieceDrop(dragPiece, { row: targetRow, col: targetCol });
        setPieceAnimations(prev => new Map(prev).set(`${targetRow}-${targetCol}`, 'settle'));
        clearPieceAnimationLater(`${targetRow}-${targetCol}`, 200);
      }
    }

    setDragPiece(null);
    setDragPos(null);
  };

  const handleClick = useCallback((row: number, col: number) => {
    if (disabled) return;
    onSquareClick({ row, col });
  }, [disabled, onSquareClick]);

  const handleBoardKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const deltas: Record<string, [number, number]> = {
      ArrowUp: [-1, 0],
      ArrowDown: [1, 0],
      ArrowLeft: [0, -1],
      ArrowRight: [0, 1],
    };
    const delta = deltas[e.key];
    if (delta) {
      e.preventDefault();
      e.stopPropagation();
      const displayRow = getDisplayRow(cursor.row) + delta[0];
      const displayCol = getDisplayCol(cursor.col) + delta[1];
      if (displayRow < 0 || displayRow > 7 || displayCol < 0 || displayCol > 7) return;
      const next = { row: getBoardRow(displayRow), col: getBoardCol(displayCol) };
      setCursor(next);
      setAnnouncement(describeSquare(next.row, next.col));
      return;
    }
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      e.stopPropagation();
      handleClick(cursor.row, cursor.col);
    }
  };

  const handleTouchStart = useCallback((e: TouchEvent, row: number, col: number) => {
    if (disabled) return;
    if (clickOnly) return;
    const piece = board[row][col];
    if (piece && (allowAnyPieceDrag || piece.color === draggableColor)) {
      e.preventDefault();
      setDragPiece({ row, col });
      onSquareClick({ row, col });
      if (boardRef.current) {
        const rect = boardRef.current.getBoundingClientRect();
        const touch = e.touches[0];
        setDragPos({
          x: touch.clientX - rect.left,
          y: touch.clientY - rect.top,
        });
      }
    }
  }, [disabled, board, allowAnyPieceDrag, draggableColor, onSquareClick, clickOnly]);

  const handleTouchMove = (e: TouchEvent) => {
    if (!dragPiece || !boardRef.current) return;
    e.preventDefault();
    const rect = boardRef.current.getBoundingClientRect();
    const touch = e.touches[0];
    setDragPos({
      x: touch.clientX - rect.left,
      y: touch.clientY - rect.top,
    });
  };

  const handleTouchEnd = (e: TouchEvent) => {
    if (!dragPiece || !boardRef.current) {
      setDragPiece(null);
      setDragPos(null);
      return;
    }

    const rect = boardRef.current.getBoundingClientRect();
    const squareSize = rect.width / 8;
    const touch = e.changedTouches[0];
    const displayCol = Math.floor((touch.clientX - rect.left) / squareSize);
    const displayRow = Math.floor((touch.clientY - rect.top) / squareSize);

    if (displayRow >= 0 && displayRow < 8 && displayCol >= 0 && displayCol < 8) {
      const targetRow = getBoardRow(displayRow);
      const targetCol = getBoardCol(displayCol);
      if (targetRow !== dragPiece.row || targetCol !== dragPiece.col) {
        const legalDrop = legalMoves.length === 0 || legalMoves.some((move) => move.row === targetRow && move.col === targetCol);
        if (!legalDrop) {
          playIllegalSound();
        } else {
          skipDragSlideRef.current = true;
        }
        onPieceDrop(dragPiece, { row: targetRow, col: targetCol });
      }
    }

    setDragPiece(null);
    setDragPos(null);
  };

  const boardSurfaceStyle = {
    '--board-surface-background': boardTheme.surfaceBackground,
    '--board-grid-line': boardTheme.gridColor,
    '--board-coordinate': boardTheme.coordinateColor,
    '--board-frame-background': boardTheme.frameBackground,
    '--board-hover-background': boardTheme.hoverBackground,
    '--board-selected-background': boardTheme.selectedBackground,
    '--board-selected-ring': boardTheme.selectedRing,
    '--board-lastmove-background': boardTheme.lastMoveBackground,
    '--board-premove-background': boardTheme.premoveBackground,
    '--board-premove-ring': boardTheme.premoveRing,
    '--board-legal-dot': boardTheme.legalDot,
    '--board-legal-capture': boardTheme.legalCapture,
    '--board-check-overlay': boardTheme.checkOverlay,
    '--board-coordinates-display': showCoordinates ? 'block' : 'none',
    '--piece-inset': `${(4.5 + (100 - pieceScale) * 0.32).toFixed(2)}%`,
  } as CSSProperties;

  const renderArrowSvg = () => {
    const allArrows = [...arrows];

    if (rightClickStart && rightDragPos && boardRef.current) {
      const rect = boardRef.current.getBoundingClientRect();
      const sqSize = rect.width / 8;
      const displayCol = Math.floor(rightDragPos.x / sqSize);
      const displayRow = Math.floor(rightDragPos.y / sqSize);
      if (displayRow >= 0 && displayRow < 8 && displayCol >= 0 && displayCol < 8) {
        const target = { row: getBoardRow(displayRow), col: getBoardCol(displayCol) };
        if (target.row !== rightClickStart.row || target.col !== rightClickStart.col) {
          allArrows.push({ from: rightClickStart, to: target, color: '#15781B80' });
        }
      }
    }

    if (allArrows.length === 0) return null;

    return (
      <svg
        aria-hidden="true"
        className="absolute inset-0 w-full h-full pointer-events-none"
        viewBox="0 0 800 800"
        style={{ zIndex: 50 }}
      >
        <defs>
          {allArrows.map((arrow, i) => (
            <marker
              key={`head-${i}`}
              id={`arrowhead-${i}`}
              markerWidth="4"
              markerHeight="4"
              refX="2.5"
              refY="2"
              orient="auto"
            >
              <path d="M0,0 L4,2 L0,4 Z" fill={arrow.color} fillOpacity="0.8" />
            </marker>
          ))}
        </defs>
        {allArrows.map((arrow, i) => {
          const fromDR = getDisplayRow(arrow.from.row);
          const fromDC = getDisplayCol(arrow.from.col);
          const toDR = getDisplayRow(arrow.to.row);
          const toDC = getDisplayCol(arrow.to.col);

          const x1 = fromDC * 100 + 50;
          const y1 = fromDR * 100 + 50;
          const x2 = toDC * 100 + 50;
          const y2 = toDR * 100 + 50;

          const dx = x2 - x1;
          const dy = y2 - y1;
          const dist = Math.sqrt(dx * dx + dy * dy);
          const shortenBy = 20;
          const ex = x2 - (dx / dist) * shortenBy;
          const ey = y2 - (dy / dist) * shortenBy;

          return (
            <line
              key={i}
              x1={x1}
              y1={y1}
              x2={ex}
              y2={ey}
              stroke={arrow.color}
              strokeWidth="16"
              strokeOpacity="0.8"
              strokeLinecap="round"
              markerEnd={`url(#arrowhead-${i})`}
            />
          );
        })}
      </svg>
    );
  };

  useEffect(() => {
    const previousBoard = previousBoardRef.current;
    previousBoardRef.current = board;
    const skipBecauseDrag = skipDragSlideRef.current;
    skipDragSlideRef.current = false;
    const nextMoveKey = moveKey(lastMove);

    if (nextMoveKey === lastAnimatedMoveKeyRef.current && !skipBecauseDrag) {
      return;
    }
    lastAnimatedMoveKeyRef.current = nextMoveKey;

    const { plan } = planPieceSlide({
      lastMove,
      previousBoard,
      currentBoard: board,
      isFlipped,
      skipBecauseDrag,
      animationEnabled: pieceAnimation,
      reducedMotion: prefersReducedMotion(),
    });

    if (slideTimerRef.current !== null) {
      window.clearTimeout(slideTimerRef.current);
      slideTimerRef.current = null;
    }

    if (!plan) {
      setSlide(null);
      return;
    }

    setSlide(plan);
    setSlideAtOrigin(true);
    slideTimerRef.current = window.setTimeout(() => {
      setSlide(null);
      slideTimerRef.current = null;
    }, PIECE_SLIDE_MS);
  }, [board, lastMove, isFlipped, pieceAnimation]);

  useLayoutEffect(() => {
    if (!slide) return;
    const frame = window.requestAnimationFrame(() => {
      setSlideAtOrigin(false);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [slide]);

  useEffect(() => {
    return () => {
      if (slideTimerRef.current !== null) {
        window.clearTimeout(slideTimerRef.current);
      }
    };
  }, []);

  const renderSquares = () => {
    const squares = [];
    for (let displayRow = 0; displayRow < 8; displayRow++) {
      for (let displayCol = 0; displayCol < 8; displayCol++) {
        const boardRow = getBoardRow(displayRow);
        const boardCol = getBoardCol(displayCol);
        const slidingHere = Boolean(slide && slide.to.row === boardRow && slide.to.col === boardCol);
        const piece = slidingHere
          ? (slide?.captured ?? null)
          : board[boardRow][boardCol];
        const isDragging = dragPiece?.row === boardRow && dragPiece?.col === boardCol;
        const legal = isLegalMove(boardRow, boardCol);
        const lastMoveRole = getLastMoveRole(boardRow, boardCol);

        squares.push(
          <BoardSquare
            key={`${displayRow}-${displayCol}`}
            displayRow={displayRow}
            displayCol={displayCol}
            boardRow={boardRow}
            boardCol={boardCol}
            piece={piece}
            isDragging={isDragging}
            legal={legal}
            lastMoveRole={lastMoveRole}
            annotation={getSquareAnnotation(boardRow, boardCol)}
            highlightColor={getSquareHighlight(boardRow, boardCol)}
            selected={isSelected(boardRow, boardCol)}
            check={isCheckSquare(boardRow, boardCol)}
            premove={isPremoveSquare(boardRow, boardCol)}
            cursor={interactive && cursor.row === boardRow && cursor.col === boardCol}
            squareId={getSquareId(boardRow, boardCol)}
            animationState={pieceAnimations.get(`${boardRow}-${boardCol}`)}
            lang={lang}
            showEdgeCoordinates={showCoordinates}
            coordinatesOnEverySquare={showCoordinates && coordinatesOnEverySquare}
            onMouseDown={handleMouseDown}
            onTouchStart={handleTouchStart}
            onClick={handleClick}
          />
        );
      }
    }
    return squares;
  };

  return (
    <div
      ref={boardRef}
      role={interactive ? 'application' : undefined}
      aria-label={interactive ? translate('board.aria_label', undefined, lang) : undefined}
      aria-hidden={interactive ? undefined : true}
      aria-activedescendant={interactive ? getSquareId(cursor.row, cursor.col) : undefined}
      className={`relative aspect-square w-full select-none overflow-hidden rounded-board shadow-xl board-no-select transition-[box-shadow,transform] duration-200 ${interactive ? 'board-keyboard-focus' : ''} ${className ?? ''}`}
      data-testid="board"
      style={boardSurfaceStyle}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={(e) => {
        handleMouseUp(e);
        setRightClickStart(null);
        setRightDragPos(null);
      }}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onContextMenu={handleContextMenu}
      onKeyDown={interactive ? handleBoardKeyDown : undefined}
      tabIndex={interactive ? 0 : undefined}
    >
      {renderSquares()}

      {interactive && (
        <div
          role="status"
          aria-live="polite"
          aria-atomic="true"
          data-testid="board-announcer"
          className="sr-only"
        >
          {announcement}
        </div>
      )}

      {slide && (
        <div
          className="piece-slide-overlay"
          data-testid="board-piece-slide"
          style={{
            left: `${getDisplayCol(slide.to.col) * 12.5}%`,
            top: `${getDisplayRow(slide.to.row) * 12.5}%`,
            transform: slideAtOrigin
              ? `translate(${slide.dx * 100}%, ${slide.dy * 100}%)`
              : 'translate(0, 0)',
          }}
        >
          <div className="absolute board-piece z-[2] flex items-center justify-center piece">
            <PieceSVG type={slide.piece.type} color={slide.piece.color} className="w-full h-full" />
          </div>
        </div>
      )}

      {renderArrowSvg()}

      {dragPiece && dragPos && (() => {
        const draggedPiece = board[dragPiece.row][dragPiece.col];
        return draggedPiece ? (
          <div
            className="absolute pointer-events-none piece-dragging"
            style={{
              left: `calc(${dragPos.x}px - 6.25%)`,
              top: `calc(${dragPos.y}px - 6.25%)`,
              width: '12.5%',
              height: '12.5%',
            }}
          >
            <div className="absolute board-piece">
              <PieceSVG
                type={draggedPiece.type}
                color={draggedPiece.color}
                className="w-full h-full"
              />
            </div>
          </div>
        ) : null;
      })()}
    </div>
  );
});
