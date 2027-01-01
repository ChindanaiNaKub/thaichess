const CHUNK_RELOAD_KEY = 'thaichess:chunk-reload-attempted';
const CHUNK_RELOAD_AT_KEY = 'thaichess:chunk-reload-attempted-at';
// One automatic reload per window, not per failing URL: a stale build can fail
// several prefetched chunks at once, and per-URL guards would reload for each.
const CHUNK_RELOAD_COOLDOWN_MS = 30_000;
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
  const attemptedAt = Number(window.sessionStorage.getItem(CHUNK_RELOAD_AT_KEY) ?? 0);
  if (Date.now() - attemptedAt < CHUNK_RELOAD_COOLDOWN_MS) return false;

  window.sessionStorage.setItem(CHUNK_RELOAD_KEY, getChunkLoadErrorSignature(error));
  window.sessionStorage.setItem(CHUNK_RELOAD_AT_KEY, String(Date.now()));
  window.location.reload();
  return true;
}

export function clearChunkReloadAttempts(): void {
  window.sessionStorage.removeItem(CHUNK_RELOAD_KEY);
  window.sessionStorage.removeItem(CHUNK_RELOAD_AT_KEY);
}
