import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { findWorkspaceRoot } from '../workspaceRoot';

const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'thaichess-root-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('findWorkspaceRoot', () => {
  it('walks up to the package.json declaring client and server workspaces', () => {
    const root = makeTempDir();
    fs.writeFileSync(path.join(root, 'package.json'), JSON.stringify({ workspaces: ['server', 'client'] }));
    const nested = path.join(root, 'server', 'src');
    fs.mkdirSync(nested, { recursive: true });
    expect(findWorkspaceRoot(nested)).toBe(root);
  });

  it('returns the start directory when no workspace root exists', () => {
    const dir = makeTempDir();
    expect(findWorkspaceRoot(dir)).toBe(dir);
  });

  it('ignores malformed package.json files while walking up', () => {
    const root = makeTempDir();
    fs.writeFileSync(path.join(root, 'package.json'), '{');
    expect(findWorkspaceRoot(root)).toBe(root);
  });
});
