import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const assetsDir = path.join(repoRoot, 'client', 'dist', 'assets');
const COMPRESSIBLE_EXTENSIONS = new Set(['.js', '.css', '.json', '.svg']);
const MIN_BYTES = 1024;

function* walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      yield* walk(fullPath);
    } else if (entry.isFile()) {
      yield fullPath;
    }
  }
}

let compressedCount = 0;

if (fs.existsSync(assetsDir)) {
  for (const filePath of walk(assetsDir)) {
    const ext = path.extname(filePath).toLowerCase();
    if (!COMPRESSIBLE_EXTENSIONS.has(ext)) continue;
    if (fs.statSync(filePath).size < MIN_BYTES) continue;

    const source = fs.readFileSync(filePath);
    fs.writeFileSync(`${filePath}.br`, zlib.brotliCompressSync(source, {
      params: {
        [zlib.constants.BROTLI_PARAM_QUALITY]: 9,
      },
    }));
    fs.writeFileSync(`${filePath}.gz`, zlib.gzipSync(source, { level: 9 }));
    compressedCount += 1;
  }
}

console.log(`Precompressed ${compressedCount} asset files (.br + .gz)`);
