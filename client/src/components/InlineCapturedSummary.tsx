import { useEffect, useId, useRef, useState } from 'react';
import type { CapturedPieceSummary } from '../lib/capturedSummary';
import {
  CAPTURE_PIECE_NAME_KEYS,
  formatMaterialPoints,
} from '../lib/capturedSummary';
import { useTranslation } from '../lib/i18n';
import PieceSVG from './PieceSVG';

interface InlineCapturedSummaryProps {
  capturedPieces: CapturedPieceSummary[];
  advantage?: number | null;
  playerName: string;
}

function CapturedIcon({
  type,
  color,
}: {
  type: CapturedPieceSummary['type'];
  color: CapturedPieceSummary['capturedColor'];
}) {
  return (
    <span
      className={`captured-piece-icon${color === 'black' ? ' captured-piece-icon-black' : ''}`}
      data-piece-color={color}
    >
      <PieceSVG type={type} color={color} crop className="captured-piece-svg" />
    </span>
  );
}

export default function InlineCapturedSummary({
  capturedPieces,
  advantage = null,
  playerName,
}: InlineCapturedSummaryProps) {
  const { t } = useTranslation();
  const popoverId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const hasCaptures = capturedPieces.length > 0;
  const showAdvantage = typeof advantage === 'number' && advantage > 0;
  const title = t('captured.captured_by', { name: playerName });

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };

    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const detailParts = capturedPieces.map((piece) => (
    t('captured.type_count', {
      piece: t(CAPTURE_PIECE_NAME_KEYS[piece.type as Exclude<typeof piece.type, 'K'>]),
      count: piece.count,
    })
  ));
  if (showAdvantage) {
    detailParts.push(t('captured.ahead', { n: formatMaterialPoints(advantage) }));
  }
  const ariaLabel = hasCaptures || showAdvantage
    ? [title, ...detailParts].filter(Boolean).join('. ')
    : title;

  return (
    <div
      ref={rootRef}
      className="captured-summary"
      data-testid="inline-captured-summary"
      onMouseEnter={() => {
        if (hasCaptures || showAdvantage) setOpen(true);
      }}
      onMouseLeave={() => setOpen(false)}
    >
      {hasCaptures || showAdvantage ? (
        <button
          type="button"
          className="captured-summary-button"
          aria-label={ariaLabel}
          aria-expanded={open}
          aria-controls={popoverId}
          onClick={() => setOpen((current) => !current)}
          onFocus={() => setOpen(true)}
          onBlur={(event) => {
            if (!rootRef.current?.contains(event.relatedTarget as Node)) {
              setOpen(false);
            }
          }}
        >
          <span className="captured-summary-desktop" aria-hidden="true">
            {capturedPieces.map((piece) => (
              <span key={piece.type} className="captured-summary-group">
                {Array.from({ length: piece.count }, (_, index) => (
                  <CapturedIcon
                    key={`${piece.type}-${index}`}
                    type={piece.type}
                    color={piece.capturedColor}
                  />
                ))}
              </span>
            ))}
          </span>
          <span className="captured-summary-mobile" aria-hidden="true">
            {capturedPieces.map((piece) => (
              <span key={piece.type} className="captured-summary-mobile-group">
                <CapturedIcon type={piece.type} color={piece.capturedColor} />
                <span className="captured-summary-count">×{piece.count}</span>
              </span>
            ))}
          </span>
          {showAdvantage && (
            <>
              <span className="captured-summary-divider" aria-hidden="true" />
              <span className="captured-summary-advantage" data-testid="inline-material-advantage">
                {t('captured.advantage', { n: formatMaterialPoints(advantage) })}
              </span>
            </>
          )}
        </button>
      ) : (
        <div className="captured-summary-placeholder" aria-hidden="true" />
      )}

      {open && (hasCaptures || showAdvantage) && (
        <div
          id={popoverId}
          className="captured-summary-popover"
          role="tooltip"
          data-testid="captured-summary-popover"
        >
          <div className="captured-summary-popover-title">{title}</div>
          {capturedPieces.length > 0 && (
            <ul className="captured-summary-popover-list">
              {capturedPieces.map((piece) => (
                <li key={piece.type}>
                  {t('captured.type_count', {
                    piece: t(CAPTURE_PIECE_NAME_KEYS[piece.type as Exclude<typeof piece.type, 'K'>]),
                    count: piece.count,
                  })}
                </li>
              ))}
            </ul>
          )}
          {showAdvantage && (
            <div className="captured-summary-popover-ahead">
              {t('captured.ahead', { n: formatMaterialPoints(advantage) })}
            </div>
          )}
          <div className="captured-summary-popover-values">{t('captured.values')}</div>
        </div>
      )}
    </div>
  );
}
