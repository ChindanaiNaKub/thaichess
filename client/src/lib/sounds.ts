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
  move: '/sounds/move.mp3',
  capture: '/sounds/capture.mp3',
  check: '/sounds/check.mp3',
  promote: '/sounds/promote.mp3',
  start: '/sounds/start.mp3',
  end: '/sounds/end.mp3',
  lowtime: '/sounds/lowtime.mp3',
  illegal: '/sounds/illegal.mp3',
};

const POOL_SIZE = 4;

const pools = new Map<SoundName, HTMLAudioElement[]>();
const poolIndex = new Map<SoundName, number>();
const lowTimePlayed = new Map<string, boolean>();
const lastClockMs = new Map<string, number>();

function canUseAudio(): boolean {
  return typeof window !== 'undefined' && typeof Audio !== 'undefined';
}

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

function getPool(name: SoundName): HTMLAudioElement[] | null {
  if (!canUseAudio()) return null;
  const existing = pools.get(name);
  if (existing) return existing;

  const created = Array.from({ length: POOL_SIZE }, () => {
    const audio = new Audio(SOUND_FILES[name]);
    audio.preload = 'auto';
    return audio;
  });
  pools.set(name, created);
  poolIndex.set(name, 0);
  return created;
}

function playNamedSound(name: SoundName): void {
  try {
    if (!readEnabled()) return;
    const pool = getPool(name);
    if (!pool) return;
    const index = poolIndex.get(name) ?? 0;
    const audio = pool[index];
    poolIndex.set(name, (index + 1) % pool.length);
    audio.pause();
    audio.currentTime = 0;
    audio.volume = readVolume();
    void Promise.resolve(audio.play()).catch(() => {
      // Autoplay may be blocked before a user gesture.
    });
  } catch {
    // Audio may be unavailable; ignore playback failures.
  }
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
  (Object.keys(SOUND_FILES) as SoundName[]).forEach((name) => {
    getPool(name);
  });
}
