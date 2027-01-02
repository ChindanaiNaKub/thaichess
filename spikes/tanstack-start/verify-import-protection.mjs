// Verifies that Product build import protection fails when a *.server.ts value
// leaks into client-rendered component code, then restores a clean build.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execSync } from 'node:child_process';

const probe = 'src/routes/__import_leak_probe.tsx';
const source = `import { createFileRoute } from '@tanstack/react-router';
import { getGamesFn } from '@/server/functions';
import { listGames } from '@/server/catalog.server';

export const Route = createFileRoute('/__import_leak_probe')({
  loader: () => getGamesFn({ data: { page: 1, filter: 'all' } }),
  component: () => <div>{listGames({ page: 1, filter: 'all' }).games.length}</div>,
});
`;

try {
  fs.writeFileSync(probe, source);
  let output = '';
  let failed = false;
  try {
    output = execSync('npx vite build', { encoding: 'utf8', stdio: 'pipe' });
  } catch (err) {
    failed = true;
    output = `${err.stdout ?? ''}\n${err.stderr ?? ''}`;
  }
  assert.ok(failed, 'vite build unexpectedly succeeded with server-only import leaking into client component');
  const mentionsProtection = /server-only|import protection|denied|cannot import|client environment/i.test(output);
  console.log('Import-protection build failed as expected:', failed);
  console.log('Error excerpt:', output.slice(-1400).trim());
  assert.ok(mentionsProtection, 'expected build error to cite import protection');
} finally {
  fs.rmSync(probe, { force: true });
}
execSync('npx vite build', { stdio: 'inherit' });
console.log('Clean rebuild after removing probe succeeded.');
