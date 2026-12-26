export const BROWSER_ENGINE_ASSET_URL = '/engines/fairy-stockfish.js';

const availabilityCache = {
  checked: false,
  available: false,
};

export async function hasBrowserEngineAsset(): Promise<boolean> {
  if (availabilityCache.checked) return availabilityCache.available;

  availabilityCache.checked = true;
  try {
    const response = await fetch(BROWSER_ENGINE_ASSET_URL, {
      method: 'HEAD',
      cache: 'force-cache',
    });
    const contentType = response.headers.get('content-type') ?? '';
    availabilityCache.available = response.ok
      && (
        contentType.includes('javascript')
        || contentType.includes('application/wasm')
        || contentType.includes('text/plain')
      );
  } catch {
    availabilityCache.available = false;
  }

  return availabilityCache.available;
}
