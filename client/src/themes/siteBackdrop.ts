import type { PieceType } from '@shared/types';

export type BackdropEffectId = 'none' | 'pieces' | 'grid' | 'glow';

export type BackdropEffectConfig = {
  id: BackdropEffectId;
  labelKey: string;
};

export const DEFAULT_BACKDROP_EFFECT: BackdropEffectId = 'none';
export const DEFAULT_BACKDROP_IMAGE_OPACITY = 25;
export const MIN_BACKDROP_IMAGE_OPACITY = 5;
export const MAX_BACKDROP_IMAGE_OPACITY = 80;

export const BACKDROP_EFFECTS: readonly BackdropEffectConfig[] = [
  { id: 'none', labelKey: 'appearance.backdrop_none' },
  { id: 'pieces', labelKey: 'appearance.backdrop_pieces' },
  { id: 'grid', labelKey: 'appearance.backdrop_grid' },
  { id: 'glow', labelKey: 'appearance.backdrop_glow' },
];

export type BackdropFloater = {
  type: PieceType;
  left: string;
  top: string;
  size: number;
  duration: number;
  delay: number;
  tilt: string;
};

/**
 * Five watermarks pinned to the page margins. Fewer, larger pieces read as a
 * deliberate motif instead of scattered confetti, and the CSS mask fades the
 * centre out so they never sit behind hero copy, cards or the board.
 */
export const BACKDROP_FLOATERS: readonly BackdropFloater[] = [
  { type: 'K', left: '2%', top: '14%', size: 148, duration: 42, delay: 0, tilt: '-6deg' },
  { type: 'S', left: '89%', top: '8%', size: 116, duration: 36, delay: 6, tilt: '6deg' },
  { type: 'M', left: '88%', top: '62%', size: 132, duration: 46, delay: 11, tilt: '4deg' },
  { type: 'R', left: '3%', top: '68%', size: 124, duration: 40, delay: 3, tilt: '-7deg' },
  { type: 'N', left: '6%', top: '40%', size: 96, duration: 34, delay: 14, tilt: '5deg' },
];

export function normalizeBackdropEffect(value: unknown): BackdropEffectId {
  return BACKDROP_EFFECTS.some((effect) => effect.id === value) ? (value as BackdropEffectId) : DEFAULT_BACKDROP_EFFECT;
}

export function normalizeBackdropImageOpacity(value: unknown): number {
  if (typeof value !== 'number' || Number.isNaN(value)) return DEFAULT_BACKDROP_IMAGE_OPACITY;
  return Math.min(MAX_BACKDROP_IMAGE_OPACITY, Math.max(MIN_BACKDROP_IMAGE_OPACITY, Math.round(value)));
}
