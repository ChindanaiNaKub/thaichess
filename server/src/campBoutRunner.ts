import { Worker } from 'node:worker_threads';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { simulateCampBout, type CampBoutSimulationOptions } from '../../shared/campBout';
import { logWarn } from './logger';

const WORKER_TIMEOUT_MS = 20_000;

let workerUnavailable = false;

function resolveWorkerModulePath(): string | null {
  try {
    if (typeof __dirname === 'undefined') return null;
    const jsPath = join(__dirname, 'campBoutWorker.js');
    if (existsSync(jsPath)) return jsPath;
    const tsPath = join(__dirname, 'campBoutWorker.ts');
    if (existsSync(tsPath)) return tsPath;
  } catch {
    return null;
  }
  return null;
}

function simulateInWorker(
  modulePath: string,
  options: CampBoutSimulationOptions,
): Promise<ReturnType<typeof simulateCampBout>> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(modulePath);
    worker.unref();
    const timer = setTimeout(() => {
      void worker.terminate().catch(() => undefined);
      reject(new Error('camp bout simulation timed out'));
    }, WORKER_TIMEOUT_MS);

    worker.once('message', (payload: { ok: boolean; result?: ReturnType<typeof simulateCampBout>; error?: string }) => {
      clearTimeout(timer);
      void worker.terminate().catch(() => undefined);
      if (payload.ok && payload.result) {
        resolve(payload.result);
        return;
      }
      reject(new Error(payload.error || 'camp bout worker failed'));
    });
    worker.once('error', (error) => {
      clearTimeout(timer);
      reject(error);
    });

    worker.postMessage(options);
  });
}

export async function runCampBoutSimulation(
  options: CampBoutSimulationOptions,
): Promise<ReturnType<typeof simulateCampBout>> {
  if (!workerUnavailable) {
    const modulePath = resolveWorkerModulePath();
    if (modulePath) {
      try {
        return await simulateInWorker(modulePath, options);
      } catch (error) {
        logWarn('camp_bout_worker_failed', {
          reason: error instanceof Error ? error.message : String(error),
        });
      }
    } else {
      workerUnavailable = true;
    }
  }
  return simulateCampBout(options);
}
