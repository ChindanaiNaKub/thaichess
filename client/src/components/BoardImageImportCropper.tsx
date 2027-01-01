import {
  useEffect,
  useRef,
  type ChangeEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { useTranslation } from '../lib/i18n';
import type { OcrBoardCorners } from '../lib/makrukOcr';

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

interface BoardImageImportCropperProps {
  source: HTMLCanvasElement;
  corners: OcrBoardCorners;
  onCornersChange: (corners: OcrBoardCorners) => void;
  onResetCorners: () => void;
  onRecognize: () => void;
  onChooseImage: (event: ChangeEvent<HTMLInputElement>) => void;
}

export default function BoardImageImportCropper({
  source,
  corners,
  onCornersChange,
  onResetCorners,
  onRecognize,
  onChooseImage,
}: BoardImageImportCropperProps) {
  const { t } = useTranslation();
  const stageRef = useRef<HTMLDivElement | null>(null);
  const previewRef = useRef<HTMLCanvasElement | null>(null);
  const draggingCornerRef = useRef<keyof OcrBoardCorners | null>(null);

  useEffect(() => {
    const preview = previewRef.current;
    if (!preview) return;
    const scale = Math.min(1, PREVIEW_MAX_SIDE / Math.max(source.width, source.height));
    preview.width = Math.max(1, Math.round(source.width * scale));
    preview.height = Math.max(1, Math.round(source.height * scale));
    const context = preview.getContext('2d');
    if (!context) return;
    context.imageSmoothingQuality = 'high';
    context.drawImage(source, 0, 0, preview.width, preview.height);
  }, [source]);

  const updateCorner = (corner: keyof OcrBoardCorners, point: { x: number; y: number }) => {
    onCornersChange({ ...corners, [corner]: point });
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLButtonElement>, corner: keyof OcrBoardCorners) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    draggingCornerRef.current = corner;
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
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

  const handlePointerEnd = (event: ReactPointerEvent<HTMLButtonElement>) => {
    draggingCornerRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>, corner: keyof OcrBoardCorners) => {
    const step = event.shiftKey ? 0.05 : 0.01;
    const deltas: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const delta = deltas[event.key];
    if (!delta) return;
    event.preventDefault();
    updateCorner(corner, {
      x: clampUnit(corners[corner].x + delta[0]),
      y: clampUnit(corners[corner].y + delta[1]),
    });
  };

  return (
    <div className="space-y-3">
      <p className="text-sm text-text-dim">{t('analysis.editor.import_image_corners_hint')}</p>
      <div className="flex justify-center">
        <div ref={stageRef} className="relative inline-block max-w-full" style={{ touchAction: 'none' }}>
          <canvas
            ref={previewRef}
            aria-label={t('analysis.editor.import_image_preview')}
            className="block max-w-full rounded-control border border-border"
          />
          {CORNER_HANDLES.map(({ corner, labelKey }) => (
            <button
              key={corner}
              type="button"
              aria-label={t(labelKey)}
              className="absolute h-6 w-6 -translate-x-1/2 -translate-y-1/2 cursor-grab rounded-full border-2 border-white bg-primary shadow-raised focus-visible:ring-2 focus-visible:ring-primary-light"
              style={{ left: `${corners[corner].x * 100}%`, top: `${corners[corner].y * 100}%` }}
              onPointerDown={event => handlePointerDown(event, corner)}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerEnd}
              onPointerCancel={handlePointerEnd}
              onKeyDown={event => handleKeyDown(event, corner)}
            />
          ))}
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-2">
          <button type="button" onClick={onResetCorners} className="ui-btn-secondary px-3 py-2 text-sm">
            {t('analysis.editor.import_image_reset_corners')}
          </button>
          <label className="ui-btn-secondary inline-flex cursor-pointer items-center px-3 py-2 text-sm">
            <span>{t('analysis.editor.import_image_change')}</span>
            <input type="file" accept="image/*" className="sr-only" onChange={onChooseImage} />
          </label>
        </div>
        <button type="button" onClick={onRecognize} className="ui-btn-primary px-4 py-2 text-sm">
          {t('analysis.editor.import_image_recognize')}
        </button>
      </div>
    </div>
  );
}
