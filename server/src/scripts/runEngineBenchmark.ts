import fs from 'fs';
import path from 'path';

import { runEngineBenchmark } from './engineBenchmark';
import { generateMateFixtures, type BenchmarkPosition } from './engineBenchmarkFixtures';

const FIXTURE_PATH = path.resolve(__dirname, 'fixtures/engine-benchmark-positions.json');

interface CliOptions {
  generate: boolean;
  level: number;
  mate1Ms: number;
  mate2Ms: number;
  mate3Ms: number;
  json: boolean;
  fixturePath: string;
}

function parseArgs(argv: string[]): CliOptions {
  const options: CliOptions = {
    generate: false,
    level: 12,
    mate1Ms: 150,
    mate2Ms: 400,
    mate3Ms: 900,
    json: false,
    fixturePath: FIXTURE_PATH,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--generate') options.generate = true;
    else if (arg === '--json') options.json = true;
    else if (arg === '--level') options.level = Number(argv[(index += 1)]);
    else if (arg === '--mate1-ms') options.mate1Ms = Number(argv[(index += 1)]);
    else if (arg === '--mate2-ms') options.mate2Ms = Number(argv[(index += 1)]);
    else if (arg === '--mate3-ms') options.mate3Ms = Number(argv[(index += 1)]);
  }

  return options;
}

function loadFixtures(fixturePath: string): BenchmarkPosition[] {
  return JSON.parse(fs.readFileSync(fixturePath, 'utf8')) as BenchmarkPosition[];
}

function writeFixtures(fixturePath: string, fixtures: BenchmarkPosition[]): void {
  fs.mkdirSync(path.dirname(fixturePath), { recursive: true });
  fs.writeFileSync(fixturePath, `${JSON.stringify(fixtures, null, 2)}\n`);
}

const options = parseArgs(process.argv.slice(2));

if (options.generate) {
  const fixtures = generateMateFixtures({ countPerSuite: { 1: 12, 3: 12, 5: 8 } });
  writeFixtures(options.fixturePath, fixtures);
  const counts = fixtures.reduce<Record<number, number>>((acc, fixture) => {
    acc[fixture.mateInPlies] = (acc[fixture.mateInPlies] ?? 0) + 1;
    return acc;
  }, {});
  console.log(`Wrote ${fixtures.length} benchmark positions to ${options.fixturePath}`);
  console.log('Distances:', counts);
  process.exit(0);
}

const fixtures = loadFixtures(options.fixturePath);
const result = runEngineBenchmark({
  fixtures,
  level: options.level,
  budgetsMs: { 1: options.mate1Ms, 3: options.mate2Ms, 5: options.mate3Ms },
});

if (options.json) {
  console.log(JSON.stringify(result, null, 2));
} else {
  console.log(`Engine benchmark — level ${options.level}`);
  for (const suite of result.suites) {
    console.log(
      `  ${suite.suite.padEnd(10)} ${String(suite.solved).padStart(2)}/${suite.total} solved` +
      `  budget ${suite.budgetMs}ms  avg move ${suite.avgMoveMs.toFixed(0)}ms` +
      (suite.failed.length ? `  missed: ${suite.failed.join(', ')}` : ''),
    );
  }
  console.log(`  TOTAL      ${result.solved}/${result.total} solved in ${(result.totalMs / 1000).toFixed(1)}s`);
}
