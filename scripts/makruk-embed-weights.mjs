#!/usr/bin/env node
// Embed a tuned piece-square table (768 integers written by `--tune`) as the
// shipped weight table in makruk-core.
//
//   node scripts/makruk-embed-weights.mjs data/pst.txt

import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const input = process.argv[2] ?? 'data/pst.txt';
const output = process.argv[3] ?? 'blood/makruk-core/src/weights.blood';

const values = readFileSync(input, 'utf8')
  .split(/\s+/)
  .filter(Boolean)
  .map(Number);

if (values.length !== 768 || values.some((v) => !Number.isFinite(v))) {
  console.error(`expected 768 finite integers in ${input}, found ${values.length}`);
  process.exit(1);
}

const rows = [];
for (let i = 0; i < 768; i += 16) {
  rows.push(`        ${values.slice(i, i + 16).join(', ')},`);
}

const source = `namespace makruk.core

// Piece-square weight table. Regenerate with:
//   ./makruk --tune data/selfplay.txt <epochs> <lr> data/pst.txt
//   node scripts/makruk-embed-weights.mjs data/pst.txt
pub const PST: [i32; 768] = [
${rows.join('\n')}
]
`;

writeFileSync(output, source);
console.log(`wrote ${output} (${values.length} weights from ${path.basename(input)})`);
