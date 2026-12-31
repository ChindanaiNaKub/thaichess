import type { ReactNode } from 'react';
import {
  Check,
  CircleCheck,
  CircleX,
  EyeOff,
  Gem,
  Skull,
  Sparkles,
  Star,
  TriangleAlert,
  type IconProps,
} from './icons';
import { getClassificationColor, type MoveClassification } from '@shared/analysis';
import type { PieceColor } from '@shared/types';

const CLASSIFICATION_ICONS: Record<MoveClassification, { icon: (props: IconProps) => ReactNode; filled?: boolean }> = {
  brilliant: { icon: Sparkles },
  great: { icon: Gem, filled: true },
  best: { icon: Star, filled: true },
  excellent: { icon: CircleCheck },
  good: { icon: Check },
  inaccuracy: { icon: TriangleAlert },
  miss: { icon: EyeOff },
  mistake: { icon: CircleX },
  blunder: { icon: Skull },
};

export function ClassificationIcon({
  classification,
  className = 'h-4 w-4',
  strokeWidth = 2,
}: {
  classification: MoveClassification;
  className?: string;
  strokeWidth?: number;
}) {
  const { icon: Icon, filled } = CLASSIFICATION_ICONS[classification];
  return (
    <Icon
      aria-hidden="true"
      className={className}
      strokeWidth={strokeWidth}
      fill={filled ? 'currentColor' : 'none'}
    />
  );
}

export function KanokCorner({
  className = '',
  mirrored = false,
}: {
  className?: string;
  mirrored?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 96 96"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none absolute ${className}`}
      style={mirrored ? { transform: 'scaleX(-1)' } : undefined}
    >
      <path
        d="M6 84C5 60 13 39 29 25C25 36 28 45 36 47C46 50 55 42 51 32C48 24 38 25 35 33C40 21 55 16 68 21"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <path
        d="M6 66C10 55 20 51 28 57C35 62 33 72 25 72C17 72 17 63 24 62"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinecap="round"
      />
      <path
        d="M19 84C24 76 33 74 39 78"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinecap="round"
      />
      <path d="M6 84H42" stroke="currentColor" strokeWidth="0.8" strokeOpacity="0.6" />
      <circle cx="6" cy="84" r="2" fill="currentColor" />
      <circle cx="44" cy="84" r="1" fill="currentColor" fillOpacity="0.7" />
    </svg>
  );
}

export function LotusDivider({ className = '' }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`flex items-center gap-2 text-gold/45 ${className}`}>
      <span className="h-px flex-1 bg-gradient-to-r from-transparent via-gold/25 to-gold/45" />
      <svg viewBox="0 0 60 18" className="h-3.5 w-12 shrink-0" fill="none">
        <path d="M30 2C26 6 26 12 30 16C34 12 34 6 30 2Z" stroke="currentColor" strokeWidth="1" />
        <path d="M30 15C22 14 18 9 19 5C24 6 29 10 30 15Z" stroke="currentColor" strokeWidth="0.9" />
        <path d="M30 15C38 14 42 9 41 5C36 6 31 10 30 15Z" stroke="currentColor" strokeWidth="0.9" />
        <path d="M18 9H5M42 9H55" stroke="currentColor" strokeWidth="0.8" strokeLinecap="round" />
      </svg>
      <span className="h-px flex-1 bg-gradient-to-l from-transparent via-gold/25 to-gold/45" />
    </div>
  );
}

export function SectionHeading({
  index,
  children,
  action,
}: {
  index: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="mb-2.5 flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="font-display text-[0.625rem] font-semibold tracking-[0.2em] text-gold/75">
          {index}
        </span>
        <span aria-hidden="true" className="h-px w-5 bg-gold/30" />
        <span className="truncate font-display text-micro font-semibold uppercase tracking-eyebrow text-text-bright">
          {children}
        </span>
      </div>
      {action}
    </div>
  );
}

export function QualitySeal({
  classification,
  size = 'md',
}: {
  classification: MoveClassification;
  size?: 'sm' | 'md' | 'lg';
}) {
  const color = getClassificationColor(classification);
  const isPremium = classification === 'brilliant' || classification === 'great' || classification === 'best';
  const sizeClass = size === 'lg' ? 'h-10 w-10 text-base' : size === 'sm' ? 'h-6 w-6 text-[0.625rem]' : 'h-8 w-8 text-xs';

  return (
    <span
      aria-hidden="true"
      className={`relative inline-flex shrink-0 items-center justify-center rounded-full font-display font-bold ${sizeClass}`}
      style={{
        color,
        backgroundColor: `${color}17`,
        border: `1px solid ${color}5c`,
        boxShadow: isPremium ? `0 0 20px ${color}1f, inset 0 0 10px ${color}12` : `inset 0 0 8px ${color}0f`,
      }}
    >
      <span
        className="absolute inset-[3px] rounded-full border border-dashed opacity-40"
        style={{ borderColor: color }}
      />
      {isPremium ? (
        <span
          className="absolute -right-0.5 -top-0.5 h-1.5 w-1.5 rotate-45"
          style={{ backgroundColor: color }}
        />
      ) : null}
      <ClassificationIcon
        classification={classification}
        className="relative h-[1.3em] w-[1.3em]"
        strokeWidth={1.75}
      />
    </span>
  );
}

function getMonogram(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  if (words.length === 1) return Array.from(words[0]).slice(0, 2).join('');
  return words.slice(0, 2).map((word) => Array.from(word)[0] ?? '').join('');
}

export function PlayerCrest({
  name,
  side,
  isPlayer,
  size = 46,
}: {
  name: string;
  side: PieceColor;
  isPlayer: boolean;
  size?: number;
}) {
  const accent = side === 'white' ? '#e4cf9a' : '#79b69d';
  const monogram = getMonogram(name);

  return (
    <span
      aria-hidden="true"
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 64 64" className="absolute inset-0 h-full w-full">
        {Array.from({ length: 12 }).map((_, index) => (
          <ellipse
            key={index}
            cx="32"
            cy="7.5"
            rx="2.6"
            ry="4.5"
            fill="none"
            stroke={accent}
            strokeWidth="0.8"
            opacity={isPlayer ? 0.8 : 0.45}
            transform={`rotate(${index * 30} 32 32)`}
          />
        ))}
        <circle cx="32" cy="32" r="22" fill="#14120f" stroke={accent} strokeWidth="1.2" />
        <circle
          cx="32"
          cy="32"
          r="18.5"
          fill="none"
          stroke={accent}
          strokeWidth="0.7"
          strokeDasharray="1 3"
          opacity="0.7"
        />
      </svg>
      <span
        className="relative font-display text-sm font-semibold tracking-wide"
        style={{ color: accent }}
      >
        {monogram}
      </span>
    </span>
  );
}
