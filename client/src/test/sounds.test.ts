import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  SOUND_ENABLED_STORAGE_KEY,
  isSoundEnabled,
  maybePlayLowTimeSound,
  playCaptureSound,
  playCheckSound,
  playGameOverSound,
  playGameStartSound,
  playLowTimeSound,
  playMoveSound,
  resetLowTimeWarning,
  setSoundEnabled,
} from '../lib/sounds';

describe('sound effects', () => {
  beforeEach(() => {
    localStorage.clear();
    resetLowTimeWarning();
  });

  afterEach(() => {
    resetLowTimeWarning();
    vi.restoreAllMocks();
  });

  it('stays safe when the browser cannot play audio files', () => {
    expect(() => {
      playMoveSound();
      playCaptureSound();
      playCheckSound();
      playGameOverSound();
      playGameStartSound();
      playLowTimeSound();
    }).not.toThrow();
  });

  it('persists the sound toggle and defaults to on', () => {
    expect(isSoundEnabled()).toBe(true);
    setSoundEnabled(false);
    expect(localStorage.getItem(SOUND_ENABLED_STORAGE_KEY)).toBe('false');
    expect(isSoundEnabled()).toBe(false);
    setSoundEnabled(true);
    expect(localStorage.getItem(SOUND_ENABLED_STORAGE_KEY)).toBe('true');
    expect(isSoundEnabled()).toBe(true);
  });

  it('plays the low-time sound once per clock until time is restored', () => {
    const playSpy = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);

    expect(maybePlayLowTimeSound(12_000, 'white')).toBe(false);
    expect(maybePlayLowTimeSound(9_500, 'white')).toBe(true);
    expect(maybePlayLowTimeSound(8_000, 'white')).toBe(false);
    expect(playSpy).toHaveBeenCalledTimes(1);

    expect(maybePlayLowTimeSound(9_000, 'black')).toBe(true);
    expect(playSpy).toHaveBeenCalledTimes(2);

    expect(maybePlayLowTimeSound(30_000, 'white')).toBe(false);
    expect(maybePlayLowTimeSound(9_000, 'white')).toBe(true);
    expect(playSpy).toHaveBeenCalledTimes(3);
  });
});
