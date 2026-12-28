import type { Position } from '@shared/types';

export interface Arrow {
  from: Position;
  to: Position;
  color: string;
}

export interface SquareHighlight {
  pos: Position;
  color: string;
}
