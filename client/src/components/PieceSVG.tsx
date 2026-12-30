import { memo, useId } from 'react';
import type { PieceType, PieceColor } from '@shared/types';
import { useBoardAppearance } from '../lib/pieceStyle';
import type { PieceThemeId, TraditionalPiecePalette } from '../themes/pieces';
import { getPieceThemeById } from '../themes/pieces';
import biaBlackSvg from '../assets/pieces/traditional/Bia_black.svg?raw';
import biangaiBlackSvg from '../assets/pieces/traditional/Biangai_black.svg?raw';
import khonBlackSvg from '../assets/pieces/traditional/Khon_black.svg?raw';
import khunBlackSvg from '../assets/pieces/traditional/Khun_black.svg?raw';
import maBlackSvg from '../assets/pieces/traditional/Ma_black.svg?raw';
import metBlackSvg from '../assets/pieces/traditional/Met_black.svg?raw';
import rueaBlackSvg from '../assets/pieces/traditional/Ruea_black.svg?raw';

interface PieceSVGProps {
  type: PieceType;
  color: PieceColor;
  size?: number;
  className?: string;
  pieceThemeId?: PieceThemeId;
  crop?: boolean;
}

function cropViewBox(viewBox: string, insetRatio = 0.1): string {
  const parts = viewBox.trim().split(/[\s,]+/).map(Number);
  if (parts.length !== 4 || parts.some((value) => Number.isNaN(value))) {
    return viewBox;
  }
  const [x, y, width, height] = parts;
  const dx = width * insetRatio;
  const dy = height * insetRatio;
  return `${x + dx} ${y + dy} ${width - dx * 2} ${height - dy * 2}`;
}

type TraditionalAsset = {
  viewBox: string;
  markup: string;
};

function parseTraditionalAsset(source: string): TraditionalAsset {
  const cleaned = source
    .replace(/<\?xml[\s\S]*?\?>/gi, '')
    .replace(/<!DOCTYPE[\s\S]*?>/gi, '')
    .trim();
  const match = cleaned.match(/<svg\b([^>]*)>([\s\S]*?)<\/svg>/i);

  if (!match) {
    return {
      viewBox: '0 0 360 360',
      markup: cleaned,
    };
  }

  const [, attrs, markup] = match;
  const viewBox = attrs.match(/viewBox="([^"]+)"/i)?.[1] ?? '0 0 360 360';

  return {
    viewBox,
    markup: markup.trim(),
  };
}

const parsedTraditionalAssets: Record<PieceType, TraditionalAsset> = {
  K: parseTraditionalAsset(khunBlackSvg),
  M: parseTraditionalAsset(metBlackSvg),
  S: parseTraditionalAsset(khonBlackSvg),
  R: parseTraditionalAsset(rueaBlackSvg),
  N: parseTraditionalAsset(maBlackSvg),
  P: parseTraditionalAsset(biaBlackSvg),
  PM: parseTraditionalAsset(biangaiBlackSvg),
};

function colorizeTraditionalMarkup(
  markup: string,
  palette: TraditionalPiecePalette,
  fillId: string,
  strokeWidth: number,
) {
  return markup
    .replace(/fill="(#000000|#14110F|black|#F5F1E8|#F7F2E8|#F2EADB)"/gi, `fill="url(#${fillId})"`)
    .replace(
      /stroke="none"/gi,
      `stroke="${palette.stroke}" stroke-width="${strokeWidth}" stroke-linejoin="round" stroke-linecap="round" stroke-opacity="0.96" paint-order="stroke fill"`
    )
    .replace(/stroke="(#000000|#14110F|black|#333333|#2B2B2B|#111111|#5F5245)"/gi, `stroke="${palette.stroke}"`);
}

function buildTraditionalPawnMarkup(palette: TraditionalPiecePalette, fillId: string, ringWidth: number) {
  return `
    <circle cx="180" cy="180" r="112" fill="url(#${fillId})" />
    <circle cx="180" cy="180" r="100" fill="none" stroke="${palette.stroke}" stroke-width="${ringWidth}" stroke-opacity="0.94" />
    <circle cx="180" cy="180" r="60" fill="none" stroke="${palette.stroke}" stroke-width="${ringWidth}" stroke-opacity="0.94" />
    <circle cx="180" cy="180" r="20" fill="${palette.stroke}" />
  `;
}

function getTraditionalAsset(
  type: PieceType,
  palette: TraditionalPiecePalette,
  fillId: string,
  color: PieceColor,
): TraditionalAsset {
  const strokeWidth = color === 'white' ? 8.5 : 6.5;
  const ringWidth = color === 'white' ? 20 : 16;
  if (type === 'P') {
    return {
      viewBox: parsedTraditionalAssets.P.viewBox,
      markup: buildTraditionalPawnMarkup(palette, fillId, ringWidth),
    };
  }

  const asset = parsedTraditionalAssets[type];
  return {
    viewBox: asset.viewBox,
    markup: colorizeTraditionalMarkup(asset.markup, palette, fillId, strokeWidth),
  };
}

function sanitizeSvgMarkup(markup: string): string {
  if (typeof DOMParser === 'undefined') {
    return markup
      .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
      .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
      .replace(/javascript:/gi, '');
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(
    `<svg xmlns="http://www.w3.org/2000/svg">${markup}</svg>`,
    'image/svg+xml',
  );
  const root = doc.documentElement;

  for (const el of Array.from(root.querySelectorAll('*'))) {
    if (el.tagName.toLowerCase() === 'script') {
      el.remove();
      continue;
    }

    for (const attr of Array.from(el.attributes)) {
      const name = attr.name.toLowerCase();
      const value = attr.value.trim().toLowerCase();
      if (name.startsWith('on') || value.startsWith('javascript:')) {
        el.removeAttribute(attr.name);
      }
    }
  }

  return root.innerHTML;
}

function renderTraditional(type: PieceType, uid: string, palette: TraditionalPiecePalette, color: PieceColor) {
  const fillId = `traditional-fill-${uid}`;
  const filterId = `traditional-shadow-${uid}`;
  const asset = getTraditionalAsset(type, palette, fillId, color);
  const shadowDy = color === 'white' ? 4.2 : 3.5;
  const shadowBlur = color === 'white' ? 3.4 : 2.8;

  return {
    viewBox: asset.viewBox,
    defs: (
      <defs>
        <linearGradient id={fillId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={palette.fillTop} />
          <stop offset="22%" stopColor={palette.fillTop} />
          <stop offset="56%" stopColor={palette.fillBase} />
          <stop offset="100%" stopColor={palette.fillBottom} />
        </linearGradient>
        <filter id={filterId} x="-8%" y="-8%" width="116%" height="122%">
          <feDropShadow dx="0" dy={shadowDy} stdDeviation={shadowBlur} floodColor={palette.shadow} />
        </filter>
      </defs>
    ),
    content: <g filter={`url(#${filterId})`} dangerouslySetInnerHTML={{ __html: sanitizeSvgMarkup(asset.markup) }} />,
  };
}

function sizeProps(className: string | undefined, size: number | undefined) {
  return className ? { className } : { width: size ?? 80, height: size ?? 80 };
}

function SpritePiece({
  type,
  color,
  src,
  size,
  className,
  crop,
}: {
  type: PieceType;
  color: PieceColor;
  src: string;
  size?: number;
  className?: string;
  crop: boolean;
}) {
  const image = (
    <img
      src={src}
      alt=""
      aria-hidden="true"
      draggable={false}
      data-piece-svg={type}
      data-piece-color={color}
      {...sizeProps(className, size)}
    />
  );

  if (!crop) return image;

  return (
    <span className={`piece-svg-crop${className ? ` ${className}` : ''}`} data-piece-svg={type} data-piece-color={color}>
      {image}
    </span>
  );
}

function TraditionalPiece({
  type,
  color,
  size,
  className,
  crop,
  uid,
  palette,
}: {
  type: PieceType;
  color: PieceColor;
  size?: number;
  className?: string;
  crop: boolean;
  uid: string;
  palette: TraditionalPiecePalette;
}) {
  const asset = renderTraditional(type, uid, palette, color);
  const viewBox = asset.viewBox ?? '0 0 80 80';

  return (
    <svg
      viewBox={crop ? cropViewBox(viewBox) : viewBox}
      data-piece-svg={type}
      data-piece-color={color}
      data-piece-crop={crop ? 'true' : undefined}
      {...sizeProps(className, size)}
      xmlns="http://www.w3.org/2000/svg"
    >
      {asset.defs}
      {asset.content}
    </svg>
  );
}

const PieceSVG = memo(function PieceSVG({ type, color, size, className, pieceThemeId, crop = false }: PieceSVGProps) {
  const { pieceThemeId: activeThemeFromContext, pieceTheme: contextPieceTheme } = useBoardAppearance();
  const traditionalId = useId().replace(/[:]/g, '');
  const activePieceTheme = pieceThemeId ?? activeThemeFromContext;
  const pieceTheme = activePieceTheme === activeThemeFromContext && contextPieceTheme
    ? contextPieceTheme
    : getPieceThemeById(activePieceTheme);

  if (pieceTheme.rendering === 'sprite' && pieceTheme.sprites) {
    return (
      <SpritePiece
        type={type}
        color={color}
        src={pieceTheme.sprites[color][type]}
        size={size}
        className={className}
        crop={crop}
      />
    );
  }

  return (
    <TraditionalPiece
      type={type}
      color={color}
      size={size}
      className={className}
      crop={crop}
      uid={traditionalId}
      palette={pieceTheme.colors![color]}
    />
  );
});

export default PieceSVG;
