import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createInitialBoard } from '@shared/engine';
import {
  SOUND_ENABLED_STORAGE_KEY,
  isSoundEnabled,
  maybePlayLowTimeSound,
  playCaptureSound,
  playCheckSound,
  playGameOverSound,
  playGameStartSound,
  playLocalMoveSound,
  playLowTimeSound,
  playMoveSound,
  preloadBoardSounds,
  resetLowTimeWarning,
  setSoundEnabled,
} from '../lib/sounds';

class CountingAudioContext {
  static instances: CountingAudioContext[] = [];

  state: AudioContextState = 'running';
  destination = {};
  starts = 0;
  warms = 0;
  decoded = 0;
  resume = vi.fn(async () => {
    this.state = 'running';
  });

  constructor() {
    CountingAudioContext.instances.push(this);
  }

  createBuffer() {
    return { duration: 0 } as AudioBuffer;
  }

  createBufferSource() {
    const source = {
      buffer: null as AudioBuffer | null,
      connect: vi.fn(),
      start: vi.fn(() => {
        if ((source.buffer?.duration ?? 0) > 0) this.starts += 1;
        else this.warms += 1;
      }),
    };
    return source;
  }

  createGain() {
    return { gain: { value: 1 }, connect: vi.fn() };
  }

  decodeAudioData() {
    this.decoded += 1;
    return Promise.resolve({ duration: 0.1 } as AudioBuffer);
  }
}

const flush = async () => {
  for (let i = 0; i < 8; i += 1) await Promise.resolve();
};

function stubWebAudio() {
  vi.stubGlobal('AudioContext', CountingAudioContext);
  vi.stubGlobal('fetch', vi.fn(async () => ({
    ok: true,
    status: 200,
    arrayBuffer: async () => new ArrayBuffer(8),
  })));
  return CountingAudioContext;
}

describe('sound effects', () => {
  beforeEach(() => {
    localStorage.clear();
    resetLowTimeWarning();
  });

  afterEach(() => {
    resetLowTimeWarning();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('stays safe when the browser cannot play audio files', () => {
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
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

  it('plays the low-time sound once per clock until time is restored', async () => {
    const FakeAudio = stubWebAudio();
    preloadBoardSounds();
    await flush();
    const ctx = FakeAudio.instances[0];

    expect(maybePlayLowTimeSound(12_000, 'white')).toBe(false);
    expect(maybePlayLowTimeSound(9_500, 'white')).toBe(true);
    expect(maybePlayLowTimeSound(8_000, 'white')).toBe(false);
    expect(ctx.starts).toBe(1);

    expect(maybePlayLowTimeSound(9_000, 'black')).toBe(true);
    expect(ctx.starts).toBe(2);

    expect(maybePlayLowTimeSound(30_000, 'white')).toBe(false);
    expect(maybePlayLowTimeSound(9_000, 'white')).toBe(true);
    expect(ctx.starts).toBe(3);
  });

  it('decodes every cue before the first move so playback starts from memory', async () => {
    const FakeAudio = stubWebAudio();

    preloadBoardSounds();
    await flush();
    const ctx = FakeAudio.instances[0];
    expect(ctx.decoded).toBe(8);

    const startedBefore = ctx.starts;
    playMoveSound();
    expect(ctx.starts).toBe(startedBefore + 1);
  });

  it('warms the output device once with a silent tick when audio is unlocked', async () => {
    const FakeAudio = stubWebAudio();
    vi.resetModules();
    const fresh = await import('../lib/sounds');

    fresh.preloadBoardSounds();
    await flush();
    fresh.preloadBoardSounds();
    await flush();
    const ctx = FakeAudio.instances.at(-1)!;

    expect(ctx.warms).toBe(1);
    expect(ctx.starts).toBe(0);
  });

  it('asks Safari for a playback audio session so board sounds survive the silent switch', async () => {
    const FakeAudio = stubWebAudio();
    const session = { type: 'auto' };
    Object.defineProperty(navigator, 'audioSession', { value: session, configurable: true });
    try {
      vi.resetModules();
      const fresh = await import('../lib/sounds');
      fresh.preloadBoardSounds();
      await flush();

      expect(session.type).toBe('playback');
      expect(FakeAudio.instances.length).toBeGreaterThan(0);
    } finally {
      Reflect.deleteProperty(navigator, 'audioSession');
    }
  });

  it('falls back to an audio element when Web Audio is unavailable', async () => {
    vi.stubGlobal('AudioContext', undefined);
    vi.stubGlobal('webkitAudioContext', undefined);
    const playSpy = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
    vi.resetModules();
    const fresh = await import('../lib/sounds');

    fresh.playMoveSound();

    expect(playSpy).toHaveBeenCalledTimes?.(1);
    expect(playSpy).toHaveBeenCalled();
  });

  it('sounds a local move as soon as it is played, before the server confirms it', async () => {
    const FakeAudio = stubWebAudio();
    preloadBoardSounds();
    await flush();
    const ctx = FakeAudio.instances[0];
    const board = createInitialBoard();
    const startedBefore = ctx.starts;

    playLocalMoveSound(board, { row: 2, col: 4 }, { row: 3, col: 4 });
    expect(ctx.starts).toBe(startedBefore + 1);

    playLocalMoveSound(board, { row: 4, col: 0 }, { row: 3, col: 0 });
    expect(ctx.starts).toBe(startedBefore + 1);
  });

  it('resumes a context Safari parked on interrupted after another app took the audio session', async () => {
    const FakeAudio = stubWebAudio();
    vi.resetModules();
    const fresh = await import('../lib/sounds');
    fresh.preloadBoardSounds();
    await flush();
    const ctx = FakeAudio.instances.at(-1)!;

    ctx.state = 'interrupted';
    ctx.resume.mockClear();

    fresh.playMoveSound();
    await flush();

    expect(ctx.resume).toHaveBeenCalled();
    expect(ctx.state).toBe('running');
  });

  it('builds a fresh context when the browser closed the old one', async () => {
    const FakeAudio = stubWebAudio();
    vi.resetModules();
    const fresh = await import('../lib/sounds');
    fresh.preloadBoardSounds();
    await flush();
    const first = FakeAudio.instances.at(-1)!;

    first.state = 'closed';

    fresh.playMoveSound();
    await flush();

    const second = FakeAudio.instances.at(-1)!;
    expect(second).not.toBe(first);
    expect(second.starts).toBe(1);
  });

  it('falls back to an audio element when a cue cannot be fetched', async () => {
    vi.stubGlobal('AudioContext', CountingAudioContext);
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 503 })));
    const playSpy = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
    vi.resetModules();
    const fresh = await import('../lib/sounds');

    fresh.playMoveSound();
    await flush();

    expect(playSpy).toHaveBeenCalled();
  });
});
