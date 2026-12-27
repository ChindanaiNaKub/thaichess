import type { PieceColor, PieceType } from '@shared/types';

const PIECE_NAME_KEYS: Record<PieceType, string> = {
  K: 'guide.king',
  M: 'guide.queen',
  S: 'guide.bishop',
  R: 'guide.rook',
  N: 'guide.knight',
  P: 'guide.pawn',
  PM: 'guide.promoted',
};

export function getPieceNameKey(type: PieceType): string {
  return PIECE_NAME_KEYS[type];
}

export function getPieceColorKey(color: PieceColor): string {
  return color === 'white' ? 'common.white' : 'common.black';
}
