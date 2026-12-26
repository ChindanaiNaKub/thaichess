const ENGINE_WORKER_URL = '/engines/fairy-stockfish.js';
const ENGINE_READY_TIMEOUT_MS = 1800;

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

  engineReady = new Promise((resolve, reject) => {
    const worker = new Worker(ENGINE_WORKER_URL);
    engineWorker = worker;
    let ready = false;
    const timer = setTimeout(() => {
      if (ready) return;
      worker.terminate();
      engineWorker = null;
      engineReady = null;
      reject(new Error('Browser engine did not become ready in time.'));
    }, ENGINE_READY_TIMEOUT_MS);

    worker.onerror = () => {
      clearTimeout(timer);
      engineWorker = null;
      engineReady = null;
      reject(new Error('Browser engine asset is unavailable.'));
    };

    worker.onmessage = (event: MessageEvent<string>) => {
      const line = String(event.data);
      if (line.includes('uciok')) {
        postEngine('setoption name UCI_Variant value makruk');
        postEngine('isready');
      }
      if (line.includes('readyok')) {
        ready = true;
        clearTimeout(timer);
        resolve();
      }
    };

    postEngine('uci');
  });

  return engineReady;
}
