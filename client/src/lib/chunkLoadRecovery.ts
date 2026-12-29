const CHUNK_RELOAD_KEY = 'thaichess:chunk-reload-attempted';
const CHUNK_RELOAD_AT_KEY = 'thaichess:chunk-reload-attempted-at';
const CHUNK_RELOAD_COOLDOWN_MS = 10_000;
const FALLBACK_CHUNK_ERROR_SIGNATURE = 'unknown-chunk-load-error';

export function isChunkLoadError(error: Error): boolean {
  const message = error.message.toLowerCase();
  return (
    message.includes('dynamically imported module')
    || message.includes('failed to fetch dynamically imported module')
    || message.includes('importing a module script failed')
    || message.includes('loading module from')
    || message.includes('chunk')
  );
}

function getChunkLoadErrorSignature(error: Error): string {
  const urlMatch = error.message.match(/https?:\/\/[^\s)]+|\/assets\/[^\s)]+/i);
  const signature = urlMatch?.[0] ?? error.message.trim();
  return signature || FALLBACK_CHUNK_ERROR_SIGNATURE;
}

export function attemptChunkReload(error: Error): boolean {
  const errorSignature = getChunkLoadErrorSignature(error);
  const attemptedAt = Number(window.sessionStorage.getItem(CHUNK_RELOAD_AT_KEY) ?? 0);
  const recentlyRetried = window.sessionStorage.getItem(CHUNK_RELOAD_KEY) === errorSignature
    && Date.now() - attemptedAt < CHUNK_RELOAD_COOLDOWN_MS;
  if (recentlyRetried) return false;

  window.sessionStorage.setItem(CHUNK_RELOAD_KEY, errorSignature);
  window.sessionStorage.setItem(CHUNK_RELOAD_AT_KEY, String(Date.now()));
  window.location.reload();
  return true;
}

export function clearChunkReloadAttempts(): void {
  window.sessionStorage.removeItem(CHUNK_RELOAD_KEY);
  window.sessionStorage.removeItem(CHUNK_RELOAD_AT_KEY);
}
