import fs from 'fs';
import path from 'path';

export function findWorkspaceRoot(startDir: string): string {
  let currentDir = path.resolve(startDir);

  while (true) {
    const packageJsonPath = path.join(currentDir, 'package.json');
    if (fs.existsSync(packageJsonPath)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8')) as { workspaces?: unknown };
        if (
          Array.isArray(parsed.workspaces)
          && parsed.workspaces.includes('server')
          && parsed.workspaces.includes('client')
        ) {
          return currentDir;
        }
      } catch {
        // Ignore malformed package.json candidates and keep walking upward.
      }
    }

    const parentDir = path.dirname(currentDir);
    if (parentDir === currentDir) {
      return startDir;
    }
    currentDir = parentDir;
  }
}
