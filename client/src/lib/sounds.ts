import { moveGivesCheck, shouldPromotePawn } from '@shared/engine';
import type { Board, Position } from '@shared/types';
import { readLocalStorage, writeLocalStorage } from './safeStorage';

export const SOUND_ENABLED_STORAGE_KEY = 'thaichess-sound-enabled';
export const SOUND_VOLUME_STORAGE_KEY = 'thaichess-sound-volume';
export const LOW_TIME_THRESHOLD_MS = 10_000;

type SoundName =
  | 'move'
  | 'capture'
  | 'check'
  | 'promote'
  | 'start'
  | 'end'
  | 'lowtime'
  | 'illegal';

const SOUND_FILES: Record<SoundName, string> = {
  move: '/sounds/move.wav',
  capture: '/sounds/capture.wav',
  check: '/sounds/check.wav',
  promote: '/sounds/promote.mp3',
  start: '/sounds/start.wav',
  end: '/sounds/end.wav',
  lowtime: '/sounds/lowtime.wav',
  illegal: '/sounds/illegal.mp3',
};

const SOUND_NAMES = Object.keys(SOUND_FILES) as SoundName[];

type AudioContextConstructor = new (options?: AudioContextOptions) => AudioContext;

let audioCtx: AudioContext | null = null;
const decoded = new Map<SoundName, AudioBuffer>();
const pending = new Map<SoundName, Promise<AudioBuffer | null>>();
const lowTimePlayed = new Map<string, boolean>();
const lastClockMs = new Map<string, number>();

function readEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    return readLocalStorage(SOUND_ENABLED_STORAGE_KEY) !== 'false';
  } catch {
    return true;
  }
}

function readVolume(): number {
  if (typeof window === 'undefined') return 1;
  try {
    const raw = readLocalStorage(SOUND_VOLUME_STORAGE_KEY);
    if (!raw) return 1;
    const value = Number(raw);
    if (!Number.isFinite(value)) return 1;
    return Math.min(1, Math.max(0, value));
  } catch {
    return 1;
  }
}

export function isSoundEnabled(): boolean {
  return readEnabled();
}

export function getSoundVolume(): number {
  return readVolume();
}

export function setSoundEnabled(enabled: boolean): void {
  try {
    writeLocalStorage(SOUND_ENABLED_STORAGE_KEY, String(enabled));
  } catch {
    // Ignore storage failures; playback still respects the in-memory toggle if we stored it.
  }
}

export function setSoundVolume(volume: number): void {
  const next = Math.min(1, Math.max(0, volume));
  try {
    writeLocalStorage(SOUND_VOLUME_STORAGE_KEY, String(next));
  } catch {
    // Ignore storage failures.
  }
}

function preferMediaAudioSession(): void {
  try {
    // Safari treats Web Audio as ambient and mutes it under the iOS ring/silent
    // switch; declaring a playback session keeps board sounds audible there.
    const session = (navigator as unknown as { audioSession?: { type?: string } }).audioSession;
    if (session && session.type !== 'playback') session.type = 'playback';
  } catch {
    // The audio session API is optional and Safari-only.
  }
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor: AudioContextConstructor | undefined = window.AudioContext
    ?? (window as unknown as { webkitAudioContext?: AudioContextConstructor }).webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx || audioCtx.state === 'closed') {
    preferMediaAudioSession();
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
  const request = fetch(SOUND_FILES[name])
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

let outputWarmed = false;

function warmOutput(ctx: AudioContext): void {
  if (outputWarmed || ctx.state !== 'running') return;
  if (typeof ctx.createBuffer !== 'function') return;
  outputWarmed = true;
  try {
    // A one-sample silent tick spins up the output device during the first gesture,
    // so the first real knock is not the sound that pays the hardware start-up cost.
    const silent = ctx.createBuffer(1, 1, ctx.sampleRate);
    const source = ctx.createBufferSource();
    source.buffer = silent;
    source.connect(ctx.destination);
    source.start(0);
  } catch {
    // Warming is best-effort.
  }
}

function resumeContext(ctx: AudioContext): void {
  if (ctx.state === 'running') {
    warmOutput(ctx);
    return;
  }
  // Safari parks a context on 'interrupted' after a call, Siri, or another app
  // taking the audio session; only an explicit resume() brings it back, so any
  // state short of running has to be resumed or the board stays silent.
  void Promise.resolve(ctx.resume())
    .then(() => warmOutput(ctx))
    .catch(() => {});
}

const fallbackPlayers = new Map<SoundName, HTMLAudioElement>();

function playFallback(name: SoundName): void {
  if (typeof Audio === 'undefined') return;
  try {
    let audio = fallbackPlayers.get(name);
    if (!audio) {
      audio = new Audio(SOUND_FILES[name]);
      audio.preload = 'auto';
      fallbackPlayers.set(name, audio);
    }
    audio.currentTime = 0;
    audio.volume = readVolume();
    void Promise.resolve(audio.play()).catch(() => {
      // Autoplay may be blocked before a user gesture.
    });
  } catch {
    // Audio may be unavailable; ignore playback failures.
  }
}

function startBuffer(ctx: AudioContext, name: SoundName, buffer: AudioBuffer): void {
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const amp = ctx.createGain();
  amp.gain.value = readVolume();
  source.connect(amp);
  amp.connect(ctx.destination);
  source.start(0);
}

function playNamedSound(name: SoundName): void {
  try {
    if (!readEnabled()) return;
    const ctx = getAudioContext();
    if (!ctx) {
      playFallback(name);
      return;
    }
    resumeContext(ctx);
    const buffer = decoded.get(name);
    if (buffer) {
      startBuffer(ctx, name, buffer);
      return;
    }
    void loadBuffer(ctx, name).then((loaded) => {
      if (loaded) {
        startBuffer(ctx, name, loaded);
        return;
      }
      playFallback(name);
    });
  } catch {
    // Audio may be unavailable; ignore playback failures.
  }
}

function primeAudio(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    resumeContext(ctx);
    SOUND_NAMES.forEach((name) => {
      void loadBuffer(ctx, name);
    });
  } catch {
    // Audio may be unavailable; ignore playback failures.
  }
}

if (typeof window !== 'undefined') {
  // Fetch and decode every cue up front, and unlock the audio graph on the first
  // gesture, so a move plays straight from memory instead of waiting on the
  // network, the decoder, or an asynchronous resume.
  primeAudio();
  window.addEventListener('pointerdown', primeAudio, { passive: true });
  window.addEventListener('keydown', primeAudio);
  window.addEventListener('touchstart', primeAudio, { passive: true });
}

export function playMoveSound() {
  playNamedSound('move');
}

export function playCaptureSound() {
  playNamedSound('capture');
}

export function playCheckSound() {
  playNamedSound('check');
}

export function playPromotionSound() {
  playNamedSound('promote');
}

export function playGameOverSound() {
  playNamedSound('end');
}

export function playGameStartSound() {
  playNamedSound('start');
}

export function playLowTimeSound() {
  playNamedSound('lowtime');
}

export function playIllegalSound() {
  playNamedSound('illegal');
}

export function playAfterMoveSound(options: {
  isCheck?: boolean;
  captured?: unknown;
  promoted?: boolean;
}): void {
  if (options.isCheck) {
    playCheckSound();
    return;
  }
  if (options.promoted) {
    playPromotionSound();
    return;
  }
  if (options.captured) {
    playCaptureSound();
    return;
  }
  playMoveSound();
}

export function playMoveOutcomeSound(
  state: { isCheck?: boolean; isCheckmate?: boolean },
  move: { captured?: unknown; promoted?: boolean },
): void {
  if (state.isCheckmate) {
    playGameOverSound();
    return;
  }

  playAfterMoveSound({
    isCheck: state.isCheck,
    captured: move.captured,
    promoted: Boolean(move.promoted),
  });
}

/** Sound for a move the local player has just made, before the server confirms it. */
export function playLocalMoveSound(board: Board, from: Position, to: Position): void {
  const piece = board[from.row]?.[from.col];
  if (!piece) return;
  playAfterMoveSound({
    isCheck: moveGivesCheck(board, from, to),
    captured: board[to.row]?.[to.col] ?? null,
    promoted: shouldPromotePawn(piece, to),
  });
}

export function resetLowTimeWarning(): void {
  lowTimePlayed.clear();
  lastClockMs.clear();
}

export function maybePlayLowTimeSound(
  timeMs: number,
  clockKey = 'default',
  thresholdMs = LOW_TIME_THRESHOLD_MS,
): boolean {
  const previous = lastClockMs.get(clockKey);
  if (previous !== undefined && timeMs > previous + 1500) {
    lowTimePlayed.set(clockKey, false);
  }
  lastClockMs.set(clockKey, timeMs);

  if (lowTimePlayed.get(clockKey)) return false;
  if (timeMs <= 0 || timeMs > thresholdMs) return false;

  lowTimePlayed.set(clockKey, true);
  playLowTimeSound();
  return true;
}

export function preloadBoardSounds(): void {
  primeAudio();
}
