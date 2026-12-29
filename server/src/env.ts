import fs from 'fs';
import path from 'path';
import { validateServerEnv } from '../../shared/validation';

let loaded = false;

function parseEnvFile(contents: string): Record<string, string> {
  const parsed: Record<string, string> = {};

  for (const rawLine of contents.split(/\r?\n/)) {
    let line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    if (line.startsWith('export ')) {
      line = line.slice('export '.length).trimStart();
    }

    const separatorIndex = line.indexOf('=');
    if (separatorIndex <= 0) continue;

    const key = line.slice(0, separatorIndex).trim();
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) continue;
    let value = line.slice(separatorIndex + 1).trim();

    if (
      value.length >= 2 &&
      ((value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'")))
    ) {
      value = value.slice(1, -1);
    } else {
      const commentIndex = value.search(/\s#/);
      if (commentIndex >= 0) {
        value = value.slice(0, commentIndex).trimEnd();
      }
    }

    parsed[key] = value;
  }

  return parsed;
}

function getEnvCandidates(): string[] {
  const cwd = process.cwd();
  return [
    path.resolve(cwd, '.env'),
    path.resolve(cwd, '../.env'),
    path.resolve(cwd, 'server/.env'),
  ];
}

export function loadProjectEnv(): void {
  if (loaded) return;
  loaded = true;

  for (const candidate of getEnvCandidates()) {
    if (!fs.existsSync(candidate)) continue;

    const parsed = parseEnvFile(fs.readFileSync(candidate, 'utf8'));
    for (const [key, value] of Object.entries(parsed)) {
      if (process.env[key] === undefined) {
        process.env[key] = value;
      }
    }

    break;
  }
}

loadProjectEnv();

/**
 * Validate environment variables at startup
 * This ensures all required env vars are present and valid
 * Fails fast with clear error messages if configuration is invalid
 */
const env = validateServerEnv(process.env);

// Export validated environment for use throughout the application
export { env };
