import path from 'path';

import { getPuzzleSolveStatistics, initDatabase } from '../database';
import { PUZZLES } from '../../../shared/puzzles';
import {
  CALIBRATION_MIN_ATTEMPTS,
  computePuzzleCalibrations,
  formatCalibrationSnippet,
} from '../../../shared/puzzleCalibration';

async function runCalibratePuzzles(): Promise<void> {
  await initDatabase();

  const statistics = await getPuzzleSolveStatistics();
  const calibrations = computePuzzleCalibrations(PUZZLES, statistics);

  if (calibrations.length === 0) {
    console.log(
      `No live puzzle needs recalibration at ${CALIBRATION_MIN_ATTEMPTS}+ recorded attempts yet.`,
    );
    console.log(`Recorded puzzle progress rows: ${statistics.length}.`);
    return;
  }

  for (const row of calibrations) {
    console.log(
      `#${row.puzzleId} ${row.title} | attempts=${row.attempts} solveRate=${row.solveRatePercent}% ` +
      `${row.baseDifficulty}/${row.baseScore} -> ${row.calibratedDifficulty}/${row.calibratedScore}`,
    );
  }

  console.log('\nPaste into PUZZLE_DIFFICULTY_CALIBRATIONS in shared/puzzleCalibration.ts:');
  console.log(formatCalibrationSnippet(calibrations));
}

const isDirectExecution = (process.argv[1] ? path.parse(process.argv[1]).name : '') === 'calibratePuzzles';

if (isDirectExecution) {
  runCalibratePuzzles().catch(error => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  });
}
