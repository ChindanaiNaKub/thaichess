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

type AudioContextConstructor = new () => AudioContext;

let audioCtx: AudioContext | null = null;
const buffers = new Map<SoundName, Promise<AudioBuffer | null>>();

function getAudioContext(): AudioContext | null {
  const Ctor: AudioContextConstructor | undefined = window.AudioContext
    ?? (window as unknown as { webkitAudioContext?: AudioContextConstructor }).webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) audioCtx = new Ctor();
  if (audioCtx.state === 'suspended') void audioCtx.resume();
  return audioCtx;
}

function loadBuffer(ctx: AudioContext, name: SoundName): Promise<AudioBuffer | null> {
  const cached = buffers.get(name);
  if (cached) return cached;
  const pending = fetch(SOUND_LIBRARY[name].url)
    .then((response) => (response.ok ? response.arrayBuffer() : Promise.reject(new Error(String(response.status)))))
    .then((bytes) => ctx.decodeAudioData(bytes))
    .catch(() => null);
  buffers.set(name, pending);
  return pending;
}

function playPieceSound(name: SoundName) {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const { gain, pitchJitter } = SOUND_LIBRARY[name];
    void loadBuffer(ctx, name).then((buffer) => {
      if (!buffer) return;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      // A touch of random pitch and level keeps repeated knocks from sounding machine-stamped.
      source.playbackRate.value = 1 + (Math.random() - 0.5) * pitchJitter;
      const amp = ctx.createGain();
      amp.gain.value = gain * (0.9 + Math.random() * 0.2);
      source.connect(amp);
      amp.connect(ctx.destination);
      source.start();
    });
  } catch {
    // Audio may be blocked before a user gesture; ignore playback failures.
  }
}

export function playMoveSound() {
  playPieceSound('move');
}

export type MoveSoundOutcome = {
  captured?: boolean;
  isCheck?: boolean;
  isCheckmate?: boolean;
};

export function playMoveOutcomeSound({ captured, isCheck, isCheckmate }: MoveSoundOutcome) {
  if (isCheckmate) {
    playGameOverSound();
  } else if (isCheck) {
    playCheckSound();
  } else if (captured) {
    playCaptureSound();
  } else {
    playMoveSound();
  }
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
