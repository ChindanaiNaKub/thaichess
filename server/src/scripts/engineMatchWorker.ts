import { createInterface } from 'readline';

import { getBotMoveForLevel } from '../../../shared/botEngine';
import { mulberry32 } from '../../../shared/random';
import type { GameState } from '../../../shared/types';

export const ENGINE_MATCH_MARKER = '##ENGINE_MATCH##';

interface WorkerRequest {
  id: number;
  type: 'move' | 'quit';
  state?: GameState;
  level?: number;
  maxMs?: number | null;
  maxDepth?: number;
  maxNodes?: number;
  botId?: string;
  seed?: number;
}

function reply(payload: Record<string, unknown>): void {
  process.stdout.write(`${ENGINE_MATCH_MARKER}${JSON.stringify(payload)}\n`);
}

const input = createInterface({ input: process.stdin });

input.on('line', (line) => {
  if (!line.trim()) return;

  let request: WorkerRequest;
  try {
    request = JSON.parse(line) as WorkerRequest;
  } catch {
    return;
  }

  if (request.type === 'quit') {
    reply({ id: request.id, done: true });
    process.exit(0);
  }

  if (request.type !== 'move' || !request.state) {
    reply({ id: request.id, error: 'unsupported request' });
    return;
  }

  const startedAt = Date.now();
  try {
    const move = getBotMoveForLevel(request.state, request.level ?? 5, {
      maxMs: request.maxMs ?? undefined,
      maxDepth: request.maxDepth,
      maxNodes: request.maxNodes,
      botId: request.botId,
      randomFn: mulberry32(request.seed ?? 1),
    });
    reply({
      id: request.id,
      move: move ? { from: move.from, to: move.to } : null,
      ms: Date.now() - startedAt,
    });
  } catch (error) {
    reply({
      id: request.id,
      error: error instanceof Error ? error.message : String(error),
      ms: Date.now() - startedAt,
    });
  }
});
