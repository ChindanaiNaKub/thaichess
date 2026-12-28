import { parentPort } from 'node:worker_threads';
import {
  simulateCampBout,
  simulateCampVsCampBout,
  type CampBoutSimulationOptions,
  type CampVsCampSimulationOptions,
} from '../../shared/campBout';

export type CampSimulationWorkerJob =
  | { kind: 'house'; options: CampBoutSimulationOptions }
  | { kind: 'camp'; options: CampVsCampSimulationOptions };

parentPort?.on('message', (job: CampSimulationWorkerJob) => {
  try {
    const result = job.kind === 'camp'
      ? simulateCampVsCampBout(job.options)
      : simulateCampBout(job.options);
    parentPort?.postMessage({ ok: true, result });
  } catch (error) {
    parentPort?.postMessage({
      ok: false,
      error: error instanceof Error ? error.message : String(error),
    });
  }
});
