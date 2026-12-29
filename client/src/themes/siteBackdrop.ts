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
 * Scattered along the edges so the drifting pieces never sit behind body copy.
 */
export const BACKDROP_FLOATERS: readonly BackdropFloater[] = [
  { type: 'K', left: '3%', top: '16%', size: 112, duration: 34, delay: 0, tilt: '-9deg' },
  { type: 'S', left: '88%', top: '9%', size: 88, duration: 28, delay: 6, tilt: '12deg' },
  { type: 'M', left: '76%', top: '66%', size: 104, duration: 38, delay: 11, tilt: '6deg' },
  { type: 'R', left: '7%', top: '74%', size: 92, duration: 30, delay: 3, tilt: '-14deg' },
  { type: 'N', left: '93%', top: '42%', size: 76, duration: 26, delay: 14, tilt: '9deg' },
  { type: 'P', left: '42%', top: '88%', size: 72, duration: 32, delay: 8, tilt: '-5deg' },
  { type: 'P', left: '18%', top: '46%', size: 62, duration: 24, delay: 18, tilt: '16deg' },
];

export function normalizeBackdropEffect(value: unknown): BackdropEffectId {
  return BACKDROP_EFFECTS.some((effect) => effect.id === value) ? (value as BackdropEffectId) : DEFAULT_BACKDROP_EFFECT;
}

export function normalizeBackdropImageOpacity(value: unknown): number {
  if (typeof value !== 'number' || Number.isNaN(value)) return DEFAULT_BACKDROP_IMAGE_OPACITY;
  return Math.min(MAX_BACKDROP_IMAGE_OPACITY, Math.max(MIN_BACKDROP_IMAGE_OPACITY, Math.round(value)));
}
