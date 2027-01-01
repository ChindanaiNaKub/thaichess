const ENGINE_WORKER_URL = '/engines/fairy-stockfish.js';
// Loading and compiling the 1.6 MB WASM build can take several seconds on a
// cold cache, so readiness needs a much larger budget than the UCI handshake.
const ENGINE_READY_TIMEOUT_MS = 20_000;

let engineWorker: Worker | null = null;
let engineReady: Promise<void> | null = null;

export function postEngine(command: string): void {
  engineWorker?.postMessage(command);
}

export function getEngineWorker(): Worker | null {
  return engineWorker;
}

export async function ensureEngineWorker(): Promise<void> {
  if (engineReady) return engineReady;

  const promise = new Promise<void>((resolve, reject) => {
    const worker = new Worker(ENGINE_WORKER_URL);
    engineWorker = worker;
    let settled = false;

    const fail = (error: Error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      worker.onmessage = null;
      worker.onerror = null;
      worker.terminate();
      if (engineWorker === worker) engineWorker = null;
      if (engineReady === promise) engineReady = null;
      reject(error);
    };

    const timer = setTimeout(() => {
      fail(new Error('Browser engine did not become ready in time.'));
    }, ENGINE_READY_TIMEOUT_MS);

    worker.onerror = () => {
      fail(new Error('Browser engine asset is unavailable.'));
    };

    worker.onmessage = (event: MessageEvent<string>) => {
      const line = String(event.data);

      if (line.startsWith('error ')) {
        fail(new Error(line.slice(6).trim() || 'Browser engine failed to start.'));
        return;
      }

      if (line.includes('uciok')) {
        worker.postMessage('setoption name UCI_Variant value makruk');
        worker.postMessage('setoption name Hash value 64');
        worker.postMessage('isready');
      }

      if (line.includes('readyok')) {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve();
      }
    };

    worker.postMessage('uci');
  });

  engineReady = promise;
  return promise;
}
