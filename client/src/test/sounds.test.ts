import { describe, expect, it } from 'vitest';
import {
  playCaptureSound,
  playCheckSound,
  playGameOverSound,
  playGameStartSound,
  playLowTimeSound,
  playMoveSound,
} from '../lib/sounds';

describe('sound effects', () => {
  it('stays safe when the browser has no AudioContext', () => {
    expect(() => {
      playMoveSound();
      playCaptureSound();
      playCheckSound();
      playGameOverSound();
      playGameStartSound();
      playLowTimeSound();
    }).not.toThrow();
  });
});
