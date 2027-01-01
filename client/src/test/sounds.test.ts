import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const SOUND_URLS = [
  '/sounds/piece-move.wav',
  '/sounds/piece-capture.wav',
  '/sounds/piece-check.wav',
  '/sounds/piece-checkmate.wav',
  '/sounds/piece-start.wav',
  '/sounds/time-low.wav',
];

class FakeAudioContext {
  static instances: FakeAudioContext[] = [];

  state: AudioContextState = 'suspended';
  destination = {};
  decoded: ArrayBuffer[] = [];
  started: Array<{ playbackRate: number }> = [];
  resume = vi.fn(async () => {
    this.state = 'running';
  });

  constructor() {
    FakeAudioContext.instances.push(this);
  }

  createBufferSource() {
    const record = { playbackRate: 1 };
    const source = {
      buffer: null as unknown,
      playbackRate: { get value() { return record.playbackRate; }, set value(next: number) { record.playbackRate = next; } },
      connect: vi.fn(),
      start: vi.fn(() => this.started.push(record)),
    };
    return source;
  }

  createGain() {
    return { gain: { value: 1 }, connect: vi.fn() };
  }

  decodeAudioData(bytes: ArrayBuffer) {
    this.decoded.push(bytes);
    return Promise.resolve({ duration: 0.1 } as AudioBuffer);
  }
}

let fetchMock: ReturnType<typeof vi.fn>;

const flush = async () => {
  for (let i = 0; i < 6; i += 1) await Promise.resolve();
};

async function loadSoundsModule() {
  vi.resetModules();
  return import('../lib/sounds');
}

beforeEach(() => {
  FakeAudioContext.instances = [];
  vi.stubGlobal('AudioContext', FakeAudioContext);
  fetchMock = vi.fn(async (url: string) => ({
    ok: true,
    status: 200,
    arrayBuffer: async () => new TextEncoder().encode(url).buffer,
  }));
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('chess sounds', () => {
  it('fetches and decodes every sound as soon as the module loads', async () => {
    await loadSoundsModule();
    await flush();

    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual(SOUND_URLS);
    const ctx = FakeAudioContext.instances[0];
    expect(ctx.decoded).toHaveLength(SOUND_URLS.length);
  });

  it('starts a move sound synchronously from the preloaded buffer', async () => {
    const sounds = await loadSoundsModule();
    await flush();
    const ctx = FakeAudioContext.instances[0];

    sounds.playMoveSound();

    expect(ctx.started).toHaveLength(1);
    expect(fetchMock).toHaveBeenCalledTimes(SOUND_URLS.length);
  });

  it('resumes a suspended context before playing so the first knock is not held back', async () => {
    const sounds = await loadSoundsModule();
    await flush();
    const ctx = FakeAudioContext.instances[0];

    sounds.playMoveSound();

    expect(ctx.resume).toHaveBeenCalled();
  });

  it('re-unlocks the audio graph on a user gesture after the browser suspends it', async () => {
    await loadSoundsModule();
    await flush();
    const ctx = FakeAudioContext.instances[0];
    ctx.state = 'suspended';
    ctx.resume.mockClear();

    window.dispatchEvent(new Event('pointerdown'));
    await flush();

    expect(ctx.resume).toHaveBeenCalled();
    expect(ctx.state).toBe('running');
  });
});
