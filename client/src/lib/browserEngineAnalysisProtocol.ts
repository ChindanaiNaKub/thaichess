import { uciToMove, type PositionAnalysisResult } from '@shared/engineAdapter';
import type { AnalysisProgress, GameAnalysis } from '@shared/analysis';
import type { MakrukRulesProfile, Move } from '@shared/types';

export interface BrowserPositionAnalysisMessage {
  type: 'browser-position-analysis';
  position: string;
  counting?: string | null;
  movetimeMs: number;
}

export interface BrowserGameAnalysisMessage {
  type: 'browser-game-analysis';
  moves: Move[];
  movetimeMs: number;
  rulesProfile?: MakrukRulesProfile;
}

export interface BrowserPositionAnalysisResultMessage {
  type: 'result';
  analysis: PositionAnalysisResult;
}

export interface BrowserGameAnalysisResultMessage {
  type: 'game-result';
  analysis: GameAnalysis;
}

export interface BrowserGameAnalysisProgressMessage {
  type: 'game-progress';
  progress: AnalysisProgress;
}

export interface BrowserPositionAnalysisErrorMessage {
  type: 'error';
  message: string;
}

export interface BrowserEngineWarmupMessage {
  type: 'browser-engine-warmup';
}

export interface BrowserPositionAnalysisCancelMessage {
  type: 'browser-position-analysis-cancel';
}

export type WorkerIncomingMessage =
  | BrowserPositionAnalysisMessage
  | BrowserGameAnalysisMessage
  | BrowserEngineWarmupMessage
  | BrowserPositionAnalysisCancelMessage;
export type WorkerResponse =
  | BrowserPositionAnalysisResultMessage
  | BrowserGameAnalysisResultMessage
  | BrowserGameAnalysisProgressMessage
  | BrowserPositionAnalysisErrorMessage;

function parseNumberAfter(tokens: string[], name: string): number | undefined {
  const index = tokens.indexOf(name);
  if (index < 0) return undefined;

  const value = Number.parseInt(tokens[index + 1] ?? '', 10);
  return Number.isFinite(value) ? value : undefined;
}

function parsePrincipalVariation(tokens: string[]): string[] {
  const index = tokens.indexOf('pv');
  if (index < 0) return [];

  return tokens.slice(index + 1).filter((token) => /^[a-h][1-8][a-h][1-8][a-z]?$/.test(token));
}

export function normalizeBrowserAnalysisPerspective(
  result: PositionAnalysisResult,
  position: string,
): PositionAnalysisResult {
  const turn = position.trim().split(/\s+/)[1];
  if (turn !== 'b') return result;

  return {
    ...result,
    evaluation: -result.evaluation,
    mate: result.mate === null || result.mate === undefined ? result.mate : -result.mate,
  };
}

export function parseBrowserEngineAnalysisLines(lines: string[]): PositionAnalysisResult {
  let evaluation = 0;
  let mate: number | null = null;
  let bestMove = null as PositionAnalysisResult['bestMove'];
  let principalVariation: string[] = [];
  let depth: number | undefined;
  let selDepth: number | undefined;
  let nodes: number | undefined;
  let nps: number | undefined;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    const tokens = line.split(/\s+/);

    if (line.startsWith('info ')) {
      const scoreIndex = tokens.indexOf('score');
      if (scoreIndex >= 0) {
        const scoreType = tokens[scoreIndex + 1];
        const scoreValue = Number.parseInt(tokens[scoreIndex + 2] ?? '', 10);

        if (Number.isFinite(scoreValue)) {
          if (scoreType === 'cp') {
            evaluation = scoreValue;
            mate = null;
          } else if (scoreType === 'mate') {
            mate = scoreValue === 0 ? null : scoreValue;
            evaluation = scoreValue > 0
              ? 100000 - Math.abs(scoreValue)
              : -100000 + Math.abs(scoreValue);
          }
        }
      }

      depth = parseNumberAfter(tokens, 'depth') ?? depth;
      selDepth = parseNumberAfter(tokens, 'seldepth') ?? selDepth;
      nodes = parseNumberAfter(tokens, 'nodes') ?? nodes;
      nps = parseNumberAfter(tokens, 'nps') ?? nps;

      const pv = parsePrincipalVariation(tokens);
      if (pv.length > 0) {
        principalVariation = pv;
      }
    }

    if (line.startsWith('bestmove ')) {
      const move = uciToMove(tokens[1] ?? '');
      bestMove = move;
    }
  }

  return {
    evaluation,
    mate,
    bestMove,
    principalVariation,
    stats: {
      source: 'local',
      depth,
      selDepth,
      nodes,
      nps,
    },
  };
}
