import { parentPort } from 'node:worker_threads';
import { simulateCampBout, type CampBoutSimulationOptions } from '../../shared/campBout';

parentPort?.on('message', (options: CampBoutSimulationOptions) => {
  try {
    const result = simulateCampBout(options);
    const { finalState: _finalState, ...serializable } = result;
    parentPort?.postMessage({ ok: true, result: serializable });
  } catch (error) {
    parentPort?.postMessage({
      ok: false,
      error: error instanceof Error ? error.message : String(error),
    });
  }
});
