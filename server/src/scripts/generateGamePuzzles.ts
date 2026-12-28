import fs from 'fs';
import path from 'path';

import { getRecentGames, initDatabase, type RecentGamesFilter } from '../database';
import type { Move } from '../../../shared/types';
import { formatDraftAsPrettyJson } from '../../../shared/puzzleGeneration';
import { IMPORTED_PUZZLE_CANDIDATES } from '../../../shared/puzzleImportQueue';
import {
  minePuzzlesFromGames,
  type GamePuzzleMiningOptions,
  type MinedGamePuzzle,
  type MinedGameSource,
} from '../../../shared/puzzleGameMining';

interface ScriptOptions {
  limit: number;
  filter: RecentGamesFilter;
  depth: number;
  maxPerGame: number;
  startingId: number;
  minSourceMoves: number;
  minWinningCp: number;
  blunderSwing: number;
  uniqueGap: number;
  minSolutionPlies: number;
  maxSolutionPlies: number;
  rejectResultReasons: string[];
  inputPath?: string;
  outputPath?: string;
  markdownOutputPath?: string;
}

interface InputFileGame {
  id?: string;
  source?: string;
  moves: Move[];
  result?: string;
  resultReason?: string;
  whiteName?: string;
  blackName?: string;
  whiteRating?: number | null;
  blackRating?: number | null;
  sourceGameUrl?: string | null;
}

function parseOptions(argv: string[]): ScriptOptions {
  const options: ScriptOptions = {
    limit: 25,
    filter: 'rated',
    depth: 2,
    maxPerGame: 2,
    startingId: 20000,
    minSourceMoves: 16,
    minWinningCp: 200,
    blunderSwing: 0.6,
    uniqueGap: 0.3,
    minSolutionPlies: 3,
    maxSolutionPlies: 5,
    rejectResultReasons: ['agreement', 'max_plies', 'stopped'],
  };

  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    const value = argv[index + 1];

    if (token === '--limit' && value) {
      options.limit = Math.max(1, Number.parseInt(value, 10) || options.limit);
      index += 1;
      continue;
    }

    if (token === '--filter' && value && (value === 'all' || value === 'rated' || value === 'casual' || value === 'bot')) {
      options.filter = value;
      index += 1;
      continue;
    }

    if (token === '--depth' && value) {
      options.depth = Math.max(1, Number.parseInt(value, 10) || options.depth);
      index += 1;
      continue;
    }

    if (token === '--max-per-game' && value) {
      options.maxPerGame = Math.max(1, Number.parseInt(value, 10) || options.maxPerGame);
      index += 1;
      continue;
    }

    if (token === '--starting-id' && value) {
      options.startingId = Math.max(1, Number.parseInt(value, 10) || options.startingId);
      index += 1;
      continue;
    }

    if (token === '--min-source-moves' && value) {
      options.minSourceMoves = Math.max(1, Number.parseInt(value, 10) || options.minSourceMoves);
      index += 1;
      continue;
    }

    if (token === '--min-winning-cp' && value) {
      options.minWinningCp = Number.parseInt(value, 10) || options.minWinningCp;
      index += 1;
      continue;
    }

    if (token === '--blunder-swing' && value) {
      options.blunderSwing = Number.parseFloat(value) || options.blunderSwing;
      index += 1;
      continue;
    }

    if (token === '--unique-gap' && value) {
      options.uniqueGap = Number.parseFloat(value) || options.uniqueGap;
      index += 1;
      continue;
    }

    if (token === '--min-solution-plies' && value) {
      options.minSolutionPlies = Math.max(1, Number.parseInt(value, 10) || options.minSolutionPlies);
      index += 1;
      continue;
    }

    if (token === '--max-solution-plies' && value) {
      options.maxSolutionPlies = Math.max(1, Number.parseInt(value, 10) || options.maxSolutionPlies);
      index += 1;
      continue;
    }

    if (token === '--reject-result-reasons' && value) {
      options.rejectResultReasons = value
        .split(',')
        .map(part => part.trim())
        .filter(Boolean);
      index += 1;
      continue;
    }

    if (token === '--input' && value) {
      options.inputPath = value;
      index += 1;
      continue;
    }

    if (token === '--output' && value) {
      options.outputPath = value;
      index += 1;
      continue;
    }

    if (token === '--markdown-output' && value) {
      options.markdownOutputPath = value;
      index += 1;
      continue;
    }
  }

  return options;
}

function parseInputFile(filePath: string): MinedGameSource[] {
  const absolutePath = path.resolve(filePath);
  const parsed = JSON.parse(fs.readFileSync(absolutePath, 'utf8')) as unknown;

  if (!Array.isArray(parsed)) {
    throw new Error('Input file must be a JSON array of { id?, source?, moves } objects.');
  }

  return (parsed as InputFileGame[]).map((game, index) => ({
    id: game.id ?? `input-${index + 1}`,
    source: game.source ?? `Imported game ${index + 1}`,
    moves: game.moves,
    result: game.result,
    resultReason: game.resultReason,
    whiteName: game.whiteName,
    blackName: game.blackName,
    whiteRating: game.whiteRating,
    blackRating: game.blackRating,
    sourceGameUrl: game.sourceGameUrl ?? null,
  }));
}

async function loadSources(options: ScriptOptions): Promise<MinedGameSource[]> {
  if (options.inputPath) {
    return parseInputFile(options.inputPath);
  }

  await initDatabase();
  const recentGames = await getRecentGames(options.limit, 0, options.filter);

  return recentGames.map(game => ({
    id: game.id,
    source: `Saved game ${game.id}`,
    moves: JSON.parse(game.moves) as Move[],
    result: game.result,
    resultReason: game.result_reason,
    whiteName: game.white_name,
    blackName: game.black_name,
    whiteRating: game.white_rating_before,
    blackRating: game.black_rating_before,
  }));
}

function resolveMarkdownOutputPath(outputPath: string): string {
  const absoluteOutputPath = path.resolve(outputPath);
  const looksLikeDirectory =
    outputPath === '.' ||
    outputPath === './' ||
    outputPath === '..' ||
    outputPath.endsWith(path.sep) ||
    (fs.existsSync(absoluteOutputPath) && fs.statSync(absoluteOutputPath).isDirectory());

  return looksLikeDirectory
    ? path.join(absoluteOutputPath, 'game-puzzle-review.md')
    : absoluteOutputPath;
}

function writeMarkdownReview(outputPath: string, sources: MinedGameSource[], candidates: MinedGamePuzzle[]) {
  const absoluteOutputPath = resolveMarkdownOutputPath(outputPath);
  fs.mkdirSync(path.dirname(absoluteOutputPath), { recursive: true });

  const themeCounts = new Map<string, number>();
  for (const candidate of candidates) {
    themeCounts.set(candidate.draft.theme, (themeCounts.get(candidate.draft.theme) ?? 0) + 1);
  }
  const themeSummary = [...themeCounts.entries()]
    .sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0]))
    .map(([theme, count]) => `- ${theme}: ${count}`)
    .join('\n');

  const body = candidates.map(candidate => [
    `## #${candidate.draft.id} ${candidate.draft.theme} ${candidate.draft.difficulty}`,
    '',
    `- source game: ${candidate.sourceId}`,
    `- blunder ply: ${candidate.evidence.blunderPly} (${candidate.evidence.blunderColor})`,
    `- eval swing: ${candidate.evidence.evalBeforeCp} -> ${candidate.evidence.evalAfterCp} cp (win chance +${candidate.evidence.winChanceSwing.toFixed(2)})`,
    `- solution: ${candidate.evidence.solutionPlies} plies at depth ${candidate.evidence.searchDepth}`,
    `- motif: ${candidate.draft.motif}`,
    `- warnings: ${candidate.validationWarnings.length > 0 ? candidate.validationWarnings.join(' | ') : 'none'}`,
    '',
    '```json',
    formatDraftAsPrettyJson(candidate.draft),
    '```',
  ].join('\n')).join('\n\n');

  fs.writeFileSync(absoluteOutputPath, [
    '# Game-Mined Puzzle Review',
    '',
    `- source games scanned: ${sources.length}`,
    `- valid puzzle candidates: ${candidates.length}`,
    '',
    '## Theme Summary',
    '',
    themeSummary || '- none',
    '',
    body,
    '',
  ].join('\n'), 'utf8');
  console.log(`Wrote markdown review to ${absoluteOutputPath}`);
}

async function main() {
  const options = parseOptions(process.argv.slice(2));
  const sources = await loadSources(options);

  if (sources.length === 0) {
    console.log('No completed games available to mine.');
    console.log('Run with --input <file.json> to mine from exported move lists instead.');
    console.log('Expected JSON shape: [{ "id": "game-1", "source": "Rated game", "moves": [...] }]');
    return;
  }

  const miningOptions: GamePuzzleMiningOptions = {
    startingId: options.startingId,
    depth: options.depth,
    minSourceMoves: options.minSourceMoves,
    minWinningCp: options.minWinningCp,
    blunderWinChanceSwing: options.blunderSwing,
    uniqueMoveWinChanceGap: options.uniqueGap,
    minSolutionPlies: options.minSolutionPlies,
    maxSolutionPlies: options.maxSolutionPlies,
    maxCandidatesPerGame: options.maxPerGame,
    rejectResultReasons: options.rejectResultReasons,
  };

  const existingKeys = new Set(IMPORTED_PUZZLE_CANDIDATES.map(puzzle => puzzle.positionKey));
  const mined = minePuzzlesFromGames(sources, miningOptions)
    .filter(candidate => !existingKeys.has(candidate.fingerprint));
  const candidates = mined.map((candidate, index) => ({
    ...candidate,
    draft: { ...candidate.draft, id: options.startingId + index },
    puzzle: { ...candidate.puzzle, id: options.startingId + index },
  }));

  if (candidates.length === 0) {
    console.log(`Scanned ${sources.length} source game(s) but found no valid puzzle candidates.`);
    console.log('Try a larger --limit, stronger games, or a lower --min-winning-cp / --blunder-swing.');
    return;
  }

  console.log(`Mined ${candidates.length} validated puzzle candidate(s) from ${sources.length} source game(s).\n`);

  if (options.outputPath) {
    const absoluteOutputPath = path.resolve(options.outputPath);
    fs.mkdirSync(path.dirname(absoluteOutputPath), { recursive: true });
    fs.writeFileSync(absoluteOutputPath, `${JSON.stringify(candidates.map(candidate => candidate.draft), null, 2)}\n`, 'utf8');
    console.log(`Wrote candidate drafts to ${absoluteOutputPath}`);
  }

  if (options.markdownOutputPath) {
    writeMarkdownReview(options.markdownOutputPath, sources, candidates);
  }

  for (const candidate of candidates) {
    console.log(`#${candidate.draft.id} from ${candidate.sourceId} at ply ${candidate.evidence.blunderPly}`);
    console.log(`theme=${candidate.draft.theme} difficulty=${candidate.draft.difficulty} solutionPlies=${candidate.evidence.solutionPlies} score=${candidate.score}`);
    console.log(`evidence: eval ${candidate.evidence.evalBeforeCp} -> ${candidate.evidence.evalAfterCp} cp, win chance swing +${candidate.evidence.winChanceSwing.toFixed(2)}`);
    if (candidate.validationWarnings.length > 0) {
      console.log(`warnings=${candidate.validationWarnings.join(' | ')}`);
    }
    console.log(formatDraftAsPrettyJson(candidate.draft));
    console.log('');
  }
}

main().catch(error => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
