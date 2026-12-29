import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import type { Piece, PieceColor, Position } from '@shared/types';
import { useTranslation } from '../lib/i18n';
import { getPieceColorKey, getPieceNameKey } from '../lib/pieceLabels';
import PieceSVG from './PieceSVG';
import { classifyOcrTiles } from '../lib/makrukOcrModel';
import { extractOcrTiles, loadOcrImageCanvas } from '../lib/makrukOcrTiles';
import {
  boardToOcrFen,
  createDefaultBoardCorners,
  cycleOcrPiece,
  flipOcrResult,
  getOcrSquareName,
  ocrClassesToBoard,
  ocrUncertainToBoardFlags,
  recognizeOcrBoard,
  type OcrBoardCorners,
  type OcrRecognitionResult,
} from '../lib/makrukOcr';

type ImportStatus = 'idle' | 'loading' | 'ready' | 'recognizing' | 'review' | 'error';

interface BoardImageImportModalProps {
  onClose: () => void;
  onApply: (fen: string) => boolean;
}

const CORNER_HANDLES: Array<{ corner: keyof OcrBoardCorners; labelKey: string }> = [
  { corner: 'topLeft', labelKey: 'analysis.editor.import_image_corner_top_left' },
  { corner: 'topRight', labelKey: 'analysis.editor.import_image_corner_top_right' },
  { corner: 'bottomRight', labelKey: 'analysis.editor.import_image_corner_bottom_right' },
  { corner: 'bottomLeft', labelKey: 'analysis.editor.import_image_corner_bottom_left' },
];

const PREVIEW_MAX_SIDE = 460;

function clampUnit(value: number): number {
  return Math.min(1, Math.max(0, value));
}

export default function BoardImageImportModal({ onClose, onApply }: BoardImageImportModalProps) {
  const { t } = useTranslation();
  const [status, setStatus] = useState<ImportStatus>('idle');
  const [source, setSource] = useState<HTMLCanvasElement | null>(null);
  const [corners, setCorners] = useState<OcrBoardCorners | null>(null);
  const [result, setResult] = useState<OcrRecognitionResult | null>(null);
  const [turn, setTurn] = useState<PieceColor>('white');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const previewRef = useRef<HTMLCanvasElement | null>(null);
  const draggingCornerRef = useRef<keyof OcrBoardCorners | null>(null);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  useEffect(() => {
    const preview = previewRef.current;
    if (!preview || !source || status !== 'ready') return;
    const scale = Math.min(1, PREVIEW_MAX_SIDE / Math.max(source.width, source.height));
    preview.width = Math.max(1, Math.round(source.width * scale));
    preview.height = Math.max(1, Math.round(source.height * scale));
    const context = preview.getContext('2d');
    if (!context) return;
    context.imageSmoothingQuality = 'high';
    context.drawImage(source, 0, 0, preview.width, preview.height);
  }, [source, status]);

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setStatus('loading');
    setErrorMessage(null);
    try {
      const canvas = await loadOcrImageCanvas(file);
      setSource(canvas);
      setCorners(createDefaultBoardCorners(canvas.width, canvas.height));
      setResult(null);
      setStatus('ready');
    } catch {
      setErrorMessage(t('analysis.editor.import_image_failed'));
      setStatus('error');
    }
  };

  const updateCorner = (corner: keyof OcrBoardCorners, point: { x: number; y: number }) => {
    setCorners(prev => (prev ? { ...prev, [corner]: point } : prev));
  };

  const handleHandlePointerDown = (event: ReactPointerEvent<HTMLButtonElement>, corner: keyof OcrBoardCorners) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    draggingCornerRef.current = corner;
  };

  const handleHandlePointerMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const corner = draggingCornerRef.current;
    const stage = stageRef.current;
    if (!corner || !stage) return;
    const rect = stage.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    updateCorner(corner, {
      x: clampUnit((event.clientX - rect.left) / rect.width),
      y: clampUnit((event.clientY - rect.top) / rect.height),
    });
  };

  const handleHandlePointerEnd = (event: ReactPointerEvent<HTMLButtonElement>) => {
    draggingCornerRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const handleHandleKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>, corner: keyof OcrBoardCorners) => {
    const step = event.shiftKey ? 0.05 : 0.01;
    const deltas: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const delta = deltas[event.key];
    if (!delta || !corners) return;
    event.preventDefault();
    updateCorner(corner, {
      x: clampUnit(corners[corner].x + delta[0]),
      y: clampUnit(corners[corner].y + delta[1]),
    });
  };

  const handleResetCorners = () => {
    if (!source) return;
    setCorners(createDefaultBoardCorners(source.width, source.height));
  };

  const handleRecognize = async () => {
    if (!source || !corners) return;
    setStatus('recognizing');
    setErrorMessage(null);
    try {
      const tiles = extractOcrTiles(source, corners);
      const logits = await classifyOcrTiles(tiles);
      setResult(recognizeOcrBoard(logits));
      setTurn('white');
      setStatus('review');
    } catch {
      setErrorMessage(t('analysis.editor.import_image_failed'));
      setStatus('error');
    }
  };

  const handleSquareClick = (position: Position) => {
    setResult(prev => {
      if (!prev) return prev;
      const tileIndex = (7 - position.row) * 8 + position.col;
      const classes = prev.classes.slice();
      classes[tileIndex] = cycleOcrPiece(prev.classes[tileIndex] as Piece | null);
      const uncertain = prev.uncertain.slice();
      uncertain[tileIndex] = false;
      return { ...prev, classes, uncertain };
    });
  };

  const handleFlip = () => {
    setResult(prev => (
      prev
        ? { ...prev, classes: flipOcrResult(prev.classes), uncertain: flipOcrResult(prev.uncertain) }
        : prev
    ));
  };

  const handleApply = () => {
    if (!result) return;
    const fen = boardToOcrFen(ocrClassesToBoard(result.classes), turn);
    if (!onApply(fen)) {
      setErrorMessage(t('analysis.editor.import_image_failed'));
      setStatus('error');
      return;
    }
    onClose();
  };

  const board = result ? ocrClassesToBoard(result.classes) : null;
  const uncertainFlags = result ? ocrUncertainToBoardFlags(result.uncertain) : null;
  const uncertainCount = result ? result.uncertain.filter(Boolean).length : 0;

  return (
    <div className="fixed inset-0 ui-scrim z-50 flex items-center justify-center p-4 animate-fadeIn">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="board-image-import-title"
        className="ui-card rounded-panel w-full max-w-2xl max-h-[90vh] overflow-y-auto p-4 sm:p-5 animate-slideUp"
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <h2 id="board-image-import-title" className="text-lg font-bold text-text-bright">
            {t('analysis.editor.import_image_title')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close')}
            className="text-2xl leading-none text-text-dim hover:text-text-bright"
          >
            &times;
          </button>
        </div>

        {(status === 'idle' || status === 'loading') && (
          <div className="space-y-4">
            <p className="text-sm text-text-dim">{t('analysis.editor.import_image_description')}</p>
            <label className="ui-btn-primary inline-flex cursor-pointer items-center px-4 py-2 text-sm">
              <span>{status === 'loading' ? t('common.loading') : t('analysis.editor.import_image_choose')}</span>
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                disabled={status === 'loading'}
                onChange={handleFileChange}
              />
            </label>
          </div>
        )}

        {status === 'ready' && source && corners && (
          <div className="space-y-3">
            <p className="text-sm text-text-dim">{t('analysis.editor.import_image_corners_hint')}</p>
            <div className="flex justify-center">
              <div ref={stageRef} className="relative inline-block max-w-full" style={{ touchAction: 'none' }}>
                <canvas
                  ref={previewRef}
                  aria-label={t('analysis.editor.import_image_preview')}
                  className="block max-w-full rounded-lg border border-border"
                />
                {CORNER_HANDLES.map(({ corner, labelKey }) => (
                  <button
                    key={corner}
                    type="button"
                    aria-label={t(labelKey)}
                    className="absolute h-6 w-6 -translate-x-1/2 -translate-y-1/2 cursor-grab rounded-full border-2 border-white bg-primary shadow-raised focus-visible:ring-2 focus-visible:ring-primary-light"
                    style={{ left: `${corners[corner].x * 100}%`, top: `${corners[corner].y * 100}%` }}
                    onPointerDown={event => handleHandlePointerDown(event, corner)}
                    onPointerMove={handleHandlePointerMove}
                    onPointerUp={handleHandlePointerEnd}
                    onPointerCancel={handleHandlePointerEnd}
                    onKeyDown={event => handleHandleKeyDown(event, corner)}
                  />
                ))}
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleResetCorners}
                  className="ui-btn-secondary px-3 py-2 text-sm"
                >
                  {t('analysis.editor.import_image_reset_corners')}
                </button>
                <label className="ui-btn-secondary inline-flex cursor-pointer items-center px-3 py-2 text-sm">
                  <span>{t('analysis.editor.import_image_change')}</span>
                  <input type="file" accept="image/*" className="sr-only" onChange={handleFileChange} />
                </label>
              </div>
              <button
                type="button"
                onClick={handleRecognize}
                className="ui-btn-primary px-4 py-2 text-sm"
              >
                {t('analysis.editor.import_image_recognize')}
              </button>
            </div>
          </div>
        )}

        {status === 'recognizing' && (
          <p className="py-6 text-center text-sm text-text-dim">{t('analysis.editor.import_image_recognizing')}</p>
        )}

        {status === 'review' && result && board && uncertainFlags && (
          <div className="space-y-3">
            <p className="text-sm text-text-dim">
              {uncertainCount > 0
                ? t('analysis.editor.import_image_uncertain', { count: uncertainCount })
                : t('analysis.editor.import_image_clear')}
            </p>
            <p className="text-xs text-text-dim">{t('analysis.editor.import_image_cycle_hint')}</p>
            <div className="mx-auto grid w-full max-w-[420px] grid-cols-8 overflow-hidden rounded-lg border border-border">
              {Array.from({ length: 8 }, (_, rowFromTop) => 7 - rowFromTop).flatMap(row => (
                Array.from({ length: 8 }, (_, col) => {
                  const piece = board[row][col];
                  const square = getOcrSquareName(row, col);
                  const pieceLabel = piece
                    ? `${t(getPieceColorKey(piece.color))} ${t(getPieceNameKey(piece.type))}`
                    : t('analysis.editor.import_image_empty');
                  const isLightSquare = (row + col) % 2 === 0;
                  return (
                    <button
                      key={square}
                      type="button"
                      aria-label={t('analysis.editor.import_image_square', { square, piece: pieceLabel })}
                      onClick={() => handleSquareClick({ row, col })}
                      style={{ backgroundColor: isLightSquare ? '#e9d7b5' : '#b58863' }}
                      className={`flex aspect-square items-center justify-center ${
                        uncertainFlags[row][col] ? 'ring-2 ring-inset ring-[#f59e0b]' : ''
                      }`}
                    >
                      {piece && <PieceSVG type={piece.type} color={piece.color} size={30} />}
                    </button>
                  );
                })
              ))}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-2">
                <button type="button" onClick={handleFlip} className="ui-btn-secondary px-3 py-2 text-sm">
                  {t('analysis.editor.flip_board')}
                </button>
                <button
                  type="button"
                  onClick={() => setTurn('white')}
                  className={`px-3 py-2 rounded text-sm ${turn === 'white' ? 'bg-primary text-white' : 'bg-surface-hover text-text'}`}
                >
                  {t('analysis.editor.turn_to_move', { color: t('common.white') })}
                </button>
                <button
                  type="button"
                  onClick={() => setTurn('black')}
                  className={`px-3 py-2 rounded text-sm ${turn === 'black' ? 'bg-primary text-white' : 'bg-surface-hover text-text'}`}
                >
                  {t('analysis.editor.turn_to_move', { color: t('common.black') })}
                </button>
              </div>
            </div>
            <div className="rounded-lg border border-border bg-surface-alt px-3 py-2 font-mono text-xs text-text-dim break-all">
              {boardToOcrFen(board, turn)}
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setStatus('ready')}
                className="ui-btn-secondary px-3 py-2 text-sm"
              >
                {t('analysis.editor.import_image_back')}
              </button>
              <button type="button" onClick={handleApply} className="ui-btn-primary px-4 py-2 text-sm">
                {t('analysis.editor.import_image_apply')}
              </button>
            </div>
          </div>
        )}

        {status === 'error' && (
          <div className="space-y-3">
            <p className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger">
              {errorMessage ?? t('analysis.editor.import_image_failed')}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setStatus(source ? 'ready' : 'idle');
                  setErrorMessage(null);
                }}
                className="ui-btn-secondary px-3 py-2 text-sm"
              >
                {source ? t('analysis.editor.import_image_back') : t('analysis.editor.import_image_choose')}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
