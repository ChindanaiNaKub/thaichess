import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import type { Piece, PieceColor, Position } from '@shared/types';
import { useTranslation } from '../lib/i18n';
import { classifyOcrTiles, preloadOcrModel } from '../lib/makrukOcrModel';
import { detectOcrBoardCorners, extractOcrTiles, loadOcrImageCanvas } from '../lib/makrukOcrTiles';
import {
  boardToOcrFen,
  createDefaultBoardCorners,
  cycleOcrPiece,
  flipOcrResult,
  ocrClassesToBoard,
  ocrUncertainToBoardFlags,
  recognizeOcrBoard,
  type OcrBoardCorners,
  type OcrRecognitionResult,
} from '../lib/makrukOcr';
import BoardImageImportCropper from './BoardImageImportCropper';
import BoardImageImportReview from './BoardImageImportReview';

type ImportStatus = 'idle' | 'loading' | 'ready' | 'recognizing' | 'review' | 'error';

interface BoardImageImportModalProps {
  onClose: () => void;
  onApply: (fen: string) => boolean;
}

export default function BoardImageImportModal({ onClose, onApply }: BoardImageImportModalProps) {
  const { t } = useTranslation();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [status, setStatus] = useState<ImportStatus>('idle');
  const [source, setSource] = useState<HTMLCanvasElement | null>(null);
  const [corners, setCorners] = useState<OcrBoardCorners | null>(null);
  const detectedCornersRef = useRef<OcrBoardCorners | null>(null);
  const [result, setResult] = useState<OcrRecognitionResult | null>(null);
  const [turn, setTurn] = useState<PieceColor>('white');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
  }, []);

  useEffect(() => {
    preloadOcrModel().catch(() => {});
  }, []);

  const recognizeWith = async (canvas: HTMLCanvasElement, targetCorners: OcrBoardCorners) => {
    setStatus('recognizing');
    setErrorMessage(null);
    try {
      const tiles = extractOcrTiles(canvas, targetCorners);
      const logits = await classifyOcrTiles(tiles);
      setResult(recognizeOcrBoard(logits));
      setTurn('white');
      setStatus('review');
    } catch {
      setErrorMessage(t('analysis.editor.import_image_failed'));
      setStatus('error');
    }
  };

  const handleChooseImage = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setStatus('loading');
    setErrorMessage(null);
    try {
      const canvas = await loadOcrImageCanvas(file);
      const detected = detectOcrBoardCorners(canvas);
      const initialCorners = detected ?? createDefaultBoardCorners(canvas.width, canvas.height);
      setSource(canvas);
      detectedCornersRef.current = detected;
      setCorners(initialCorners);
      setResult(null);
      if (detected) {
        await recognizeWith(canvas, detected);
      } else {
        setStatus('ready');
      }
    } catch {
      setErrorMessage(t('analysis.editor.import_image_failed'));
      setStatus('error');
    }
  };

  const handleRecognize = async () => {
    if (!source || !corners) return;
    await recognizeWith(source, corners);
  };

  const handleSquareClick = (position: Position) => {
    if (!result) return;
    const tileIndex = (7 - position.row) * 8 + position.col;
    const classes = result.classes.slice();
    classes[tileIndex] = cycleOcrPiece(result.classes[tileIndex] as Piece | null);
    const uncertain = result.uncertain.slice();
    uncertain[tileIndex] = false;
    setResult({ ...result, classes, uncertain });
  };

  const handleFlip = () => {
    if (!result) return;
    setResult({
      ...result,
      classes: flipOcrResult(result.classes),
      uncertain: flipOcrResult(result.uncertain),
    });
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

  const handleResetCorners = () => {
    if (!source) return;
    setCorners(detectedCornersRef.current ?? createDefaultBoardCorners(source.width, source.height));
  };

  const handleErrorBack = () => {
    setStatus(source ? 'ready' : 'idle');
    setErrorMessage(null);
  };

  const renderStage = () => {
    if (status === 'recognizing') {
      return (
        <p className="py-6 text-center text-sm text-text-dim">{t('analysis.editor.import_image_recognizing')}</p>
      );
    }
    if (status === 'ready' && source && corners) {
      return (
        <BoardImageImportCropper
          source={source}
          corners={corners}
          onCornersChange={setCorners}
          onResetCorners={handleResetCorners}
          onRecognize={handleRecognize}
          onChooseImage={handleChooseImage}
        />
      );
    }
    if (status === 'review' && result) {
      return (
        <BoardImageImportReview
          board={ocrClassesToBoard(result.classes)}
          uncertainFlags={ocrUncertainToBoardFlags(result.uncertain)}
          uncertainCount={result.uncertain.filter(Boolean).length}
          turn={turn}
          onTurnChange={setTurn}
          onFlip={handleFlip}
          onSquareClick={handleSquareClick}
          onBack={() => setStatus('ready')}
          onApply={handleApply}
        />
      );
    }
    if (status === 'error') {
      return (
        <div className="space-y-3">
          <p className="rounded-control border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger">
            {errorMessage ?? t('analysis.editor.import_image_failed')}
          </p>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={handleErrorBack} className="ui-btn-secondary px-3 py-2 text-sm">
              {source ? t('analysis.editor.import_image_back') : t('analysis.editor.import_image_choose')}
            </button>
          </div>
        </div>
      );
    }
    return (
      <div className="space-y-4">
        <p className="text-sm text-text-dim">{t('analysis.editor.import_image_description')}</p>
        <label className="ui-btn-primary inline-flex cursor-pointer items-center px-4 py-2 text-sm">
          <span>{status === 'loading' ? t('common.loading') : t('analysis.editor.import_image_choose')}</span>
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            disabled={status === 'loading'}
            onChange={handleChooseImage}
          />
        </label>
      </div>
    );
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="board-image-import-title"
      onCancel={event => {
        event.preventDefault();
        onClose();
      }}
      className="ui-card w-full max-w-2xl rounded-panel p-4 m-auto backdrop:bg-black/60 sm:p-5"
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
      {renderStage()}
    </dialog>
  );
}
