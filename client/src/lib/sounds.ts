type SoundName = 'move' | 'capture' | 'check' | 'checkmate' | 'start' | 'lowTime';

type SoundDefinition = {
  url: string;
  gain: number;
  pitchJitter: number;
};

const SOUND_LIBRARY: Record<SoundName, SoundDefinition> = {
  move: { url: '/sounds/piece-move.wav', gain: 1, pitchJitter: 0.05 },
  capture: { url: '/sounds/piece-capture.wav', gain: 0.9, pitchJitter: 0.04 },
  check: { url: '/sounds/piece-check.wav', gain: 0.85, pitchJitter: 0.04 },
  checkmate: { url: '/sounds/piece-checkmate.wav', gain: 0.9, pitchJitter: 0.03 },
  start: { url: '/sounds/piece-start.wav', gain: 0.7, pitchJitter: 0.04 },
  lowTime: { url: '/sounds/time-low.wav', gain: 0.8, pitchJitter: 0.03 },
};

const SOUND_NAMES = Object.keys(SOUND_LIBRARY) as SoundName[];

type AudioContextConstructor = new (options?: AudioContextOptions) => AudioContext;

let audioCtx: AudioContext | null = null;
const decoded = new Map<SoundName, AudioBuffer>();
const pending = new Map<SoundName, Promise<AudioBuffer | null>>();

function getAudioContext(): AudioContext | null {
  const Ctor: AudioContextConstructor | undefined = window.AudioContext
    ?? (window as unknown as { webkitAudioContext?: AudioContextConstructor }).webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) {
    try {
      audioCtx = new Ctor({ latencyHint: 'interactive' });
    } catch {
      audioCtx = new Ctor();
    }
  }
  return audioCtx;
}

function loadBuffer(ctx: AudioContext, name: SoundName): Promise<AudioBuffer | null> {
  const ready = decoded.get(name);
  if (ready) return Promise.resolve(ready);
  const inFlight = pending.get(name);
  if (inFlight) return inFlight;
  const request = fetch(SOUND_LIBRARY[name].url)
    .then((response) => (response.ok ? response.arrayBuffer() : Promise.reject(new Error(String(response.status)))))
    .then((bytes) => ctx.decodeAudioData(bytes))
    .then((buffer) => {
      decoded.set(name, buffer);
      pending.delete(name);
      return buffer;
    })
    .catch(() => {
      pending.delete(name);
      return null;
    });
  pending.set(name, request);
  return request;
}

function startBuffer(ctx: AudioContext, name: SoundName, buffer: AudioBuffer) {
  const { gain, pitchJitter } = SOUND_LIBRARY[name];
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  // A touch of random pitch and level keeps repeated knocks from sounding machine-stamped.
  source.playbackRate.value = 1 + (Math.random() - 0.5) * pitchJitter;
  const amp = ctx.createGain();
  amp.gain.value = gain * (0.9 + Math.random() * 0.2);
  source.connect(amp);
  amp.connect(ctx.destination);
  source.start();
}

function playPieceSound(name: SoundName) {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') void ctx.resume();
    const buffer = decoded.get(name);
    if (buffer) {
      startBuffer(ctx, name, buffer);
      return;
    }
    void loadBuffer(ctx, name).then((loaded) => {
      if (loaded) startBuffer(ctx, name, loaded);
    });
  } catch {
    // Audio may be blocked before a user gesture; ignore playback failures.
  }
}

function primeAudio() {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') void ctx.resume();
    for (const name of SOUND_NAMES) void loadBuffer(ctx, name);
  } catch {
    // Audio may be unavailable in this environment; playback stays a no-op.
  }
}

if (typeof window !== 'undefined') {
  // Fetch and decode every knock up front, and unlock the audio graph on the first
  // gesture, so a move plays straight from memory instead of waiting on the network,
  // the decoder, or an asynchronous resume.
  primeAudio();
  window.addEventListener('pointerdown', primeAudio, { passive: true });
  window.addEventListener('keydown', primeAudio);
  window.addEventListener('touchstart', primeAudio, { passive: true });
}

export function playMoveSound() {
  playPieceSound('move');
}

export function playCaptureSound() {
  playPieceSound('capture');
}

export function playCheckSound() {
  playPieceSound('check');
}

export function playGameOverSound() {
  playPieceSound('checkmate');
}

export function playGameStartSound() {
  playPieceSound('start');
}

export function playLowTimeSound() {
  playPieceSound('lowTime');
}
