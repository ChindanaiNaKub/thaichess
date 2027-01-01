import type { GameState, Position } from './types';
import { createInitialGameState, createPositionState, getLegalMoves, makeMove, moveToNotation } from './engine';
import { deserializeAnalysisPosition } from './engineAdapter';
import { getMakrukPositionValidationErrors } from './makrukPositionValidation';
import {
  STUDY_NAG_TO_PGN,
  STUDY_PGN_TO_ANNOTATION_COLOR,
  STUDY_PGN_TO_NAG,
  STUDY_ANNOTATION_PGN_CODES,
  createStudyNodeId,
  getInitialStudyPosition,
  serializeStudyBoard,
  type StudyAnnotationColor,
  type StudyChapterSource,
  type StudyMoveNode,
} from './study';

export interface StudyPgnChapter {
  title: string;
  source: StudyChapterSource;
  position: string;
  counting: string | null;
  orientation: 'white' | 'black';
  tags: Record<string, string>;
  tree: StudyMoveNode[];
  hideMoves?: boolean;
}

export interface StudyPgnStudy {
  id?: string;
  name: string;
  site?: string;
}

export interface StudyPgnParseError {
  chapterIndex: number;
  moveIndex: number;
  message: string;
}

export interface StudyPgnParseResult {
  chapters: StudyPgnChapter[];
  errors: StudyPgnParseError[];
}

const RESERVED_TAGS = new Set([
  'Event',
  'Site',
  'Date',
  'White',
  'Black',
  'Result',
  'Variant',
  'Orientation',
  'ChapterTitle',
  'SetUp',
  'FEN',
  'MakrukCounting',
]);

const DEFAULT_SITE = 'https://thaichess.dev';

function formatPgnDate(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}.${month}.${day}`;
}

function escapeTagValue(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/[\r\n]+/g, ' ');
}

function unescapeTagValue(value: string): string {
  return value.replace(/\\"/g, '"').replace(/\\\\/g, '\\');
}

function sanitizeTagKey(key: string): string {
  const cleaned = key.replace(/[^A-Za-z0-9_]/g, '_');
  return /^[A-Za-z_]/.test(cleaned) ? cleaned : `Tag_${cleaned}`;
}

function squareToPgn(pos: Position): string {
  return `${String.fromCharCode(97 + pos.col)}${pos.row + 1}`;
}

function pgnSquareToPosition(square: string): Position {
  return { col: square.charCodeAt(0) - 97, row: Number(square[1]) - 1 };
}

function escapeComment(comment: string): string {
  return comment.replace(/\{/g, '(').replace(/\}/g, ')').replace(/\s+/g, ' ').trim();
}

function buildAnnotationDirectives(node: StudyMoveNode): string {
  const directives: string[] = [];
  if (node.arrows?.length) {
    const tokens = node.arrows.map((arrow) =>
      `${STUDY_ANNOTATION_PGN_CODES[arrow.color]}${squareToPgn(arrow.from)}${squareToPgn(arrow.to)}`,
    );
    directives.push(`[%cal ${tokens.join(',')}]`);
  }
  if (node.circles?.length) {
    const tokens = node.circles.map((circle) =>
      `${STUDY_ANNOTATION_PGN_CODES[circle.color]}${squareToPgn(circle.square)}`,
    );
    directives.push(`[%csl ${tokens.join(',')}]`);
  }
  return directives.join(' ');
}

function buildNodeSuffix(node: StudyMoveNode): string {
  const parts: string[] = [];
  const comment = escapeComment(node.comment ?? '');
  const directives = buildAnnotationDirectives(node);
  const combined = [comment, directives].filter(Boolean).join(' ');
  if (combined) parts.push(`{${combined}}`);
  if (node.nags?.length) {
    const nags = node.nags
      .map((nag) => STUDY_NAG_TO_PGN[nag])
      .filter((value): value is string => Boolean(value));
    if (nags.length) parts.push(nags.join(' '));
  }
  return parts.length > 0 ? ` ${parts.join(' ')}` : '';
}

function renderMoveToken(
  node: StudyMoveNode,
  state: GameState,
  fullMoveNumber: number,
  forceMoveNumber: boolean,
): string {
  const prefix = state.turn === 'white'
    ? `${fullMoveNumber}.`
    : (forceMoveNumber ? `${fullMoveNumber}...` : '');
  const parts: string[] = [];
  if (prefix) parts.push(prefix);
  parts.push(node.san.trim() || '...');
  return `${parts.join(' ')}${buildNodeSuffix(node)}`;
}

function renderSequence(
  nodes: StudyMoveNode[],
  state: GameState,
  fullMoveNumber: number,
  options: { forceFirstNumber: boolean },
): string[] {
  if (nodes.length === 0) return [];
  const out: string[] = [];
  const main = nodes[0];
  out.push(renderMoveToken(main, state, fullMoveNumber, options.forceFirstNumber));

  for (const variation of nodes.slice(1)) {
    const variationTokens: string[] = [];
    variationTokens.push(renderMoveToken(variation, state, fullMoveNumber, true));
    const variationState = makeMove(state, variation.from, variation.to);
    if (variationState) {
      const nextNumber = state.turn === 'black' ? fullMoveNumber + 1 : fullMoveNumber;
      variationTokens.push(...renderSequence(variation.children, variationState, nextNumber, { forceFirstNumber: false }));
    }
    out.push(`(${variationTokens.join(' ')})`);
  }

  const mainState = makeMove(state, main.from, main.to);
  if (mainState && main.children.length > 0) {
    const nextNumber = state.turn === 'black' ? fullMoveNumber + 1 : fullMoveNumber;
    out.push(...renderSequence(main.children, mainState, nextNumber, { forceFirstNumber: false }));
  }

  return out;
}

function resolveChapterStart(position: string, counting: string | null): GameState {
  const snapshot = deserializeAnalysisPosition(position, counting);
  if (!snapshot) return createInitialGameState(0, 0);
  return createPositionState(snapshot.board, snapshot.turn, snapshot.counting);
}

function serializeChapter(study: StudyPgnStudy, chapter: StudyPgnChapter): string {
  const tags = chapter.tags ?? {};
  const result = ['1-0', '0-1', '1/2-1/2'].includes(tags.Result ?? '') ? tags.Result : '*';
  const site = study.site ?? DEFAULT_SITE;
  const siteUrl = study.id ? `${site.replace(/\/$/, '')}/study/${study.id}` : site;

  const headerTags: Array<[string, string]> = [
    ['Event', tags.Event ?? study.name],
    ['Site', siteUrl],
    ['Date', tags.Date ?? formatPgnDate(new Date())],
    ['White', tags.White ?? '?'],
    ['Black', tags.Black ?? '?'],
    ['Result', result],
    ['Variant', 'Makruk'],
    ['Orientation', chapter.orientation],
    ['ChapterTitle', chapter.title],
  ];

  if (chapter.position !== getInitialStudyPosition().position) {
    headerTags.push(['SetUp', '1']);
    headerTags.push(['FEN', chapter.position]);
  }
  if (chapter.counting) {
    headerTags.push(['MakrukCounting', chapter.counting]);
  }

  for (const [key, value] of Object.entries(tags)) {
    if (RESERVED_TAGS.has(key)) continue;
    headerTags.push([sanitizeTagKey(key), value]);
  }

  const tagLines = headerTags.map(([key, value]) => `[${key} "${escapeTagValue(value)}"]`);

  const startState = resolveChapterStart(chapter.position, chapter.counting);
  const tokens = renderSequence(chapter.tree ?? [], startState, 1, { forceFirstNumber: true });
  const body = tokens.length > 0 ? `${tokens.join(' ')} ${result}` : result;

  return `${tagLines.join('\n')}\n\n${body}`;
}

export function serializeStudyPgn(study: StudyPgnStudy, chapters: StudyPgnChapter[]): string {
  return chapters.map((chapter) => serializeChapter(study, chapter)).join('\n\n');
}

export type PgnToken =
  | { type: 'tag'; key: string; value: string }
  | { type: 'comment'; text: string }
  | { type: 'open' }
  | { type: 'close' }
  | { type: 'nag'; value: string }
  | { type: 'moveNumber' }
  | { type: 'move'; value: string }
  | { type: 'result'; value: string };

const RESULT_PATTERN = /^(?:1-0|0-1|1\/2-1\/2|\*)$/;

function classifyWord(word: string): PgnToken {
  if (/^\$\d+$/.test(word)) {
    return { type: 'nag', value: word };
  }
  if (/^\d+\.+$/.test(word) || word === '...') {
    return { type: 'moveNumber' };
  }
  if (RESULT_PATTERN.test(word)) {
    return { type: 'result', value: word };
  }
  return { type: 'move', value: word };
}

export function tokenizePgn(text: string): PgnToken[] {
  const tokens: PgnToken[] = [];
  let index = 0;

  while (index < text.length) {
    const ch = text[index];

    if (/\s/.test(ch)) {
      index += 1;
      continue;
    }

    if (ch === '{') {
      const end = text.indexOf('}', index);
      const content = end === -1 ? text.slice(index + 1) : text.slice(index + 1, end);
      index = end === -1 ? text.length : end + 1;
      tokens.push({ type: 'comment', text: content });
      continue;
    }

    if (ch === ';') {
      const end = text.indexOf('\n', index);
      const content = end === -1 ? text.slice(index + 1) : text.slice(index + 1, end);
      index = end === -1 ? text.length : end;
      tokens.push({ type: 'comment', text: content });
      continue;
    }

    if (ch === '(') {
      tokens.push({ type: 'open' });
      index += 1;
      continue;
    }

    if (ch === ')') {
      tokens.push({ type: 'close' });
      index += 1;
      continue;
    }

    if (ch === '[') {
      const rest = text.slice(index);
      const tagMatch = rest.match(/^\[([A-Za-z0-9_]+)\s+"((?:\\.|[^"\\])*)"\]/);
      if (tagMatch) {
        tokens.push({ type: 'tag', key: tagMatch[1], value: unescapeTagValue(tagMatch[2]) });
        index += tagMatch[0].length;
        continue;
      }
      const end = text.indexOf(']', index);
      index = end === -1 ? text.length : end + 1;
      continue;
    }

    let next = index;
    while (next < text.length && !/[\s{}()]/.test(text[next])) {
      next += 1;
    }
    const word = text.slice(index, next);
    index = next;
    if (!word) {
      index += 1;
      continue;
    }

    const moveNumberPrefix = word.match(/^(\d+\.+)(.*)$/);
    if (moveNumberPrefix) {
      tokens.push({ type: 'moveNumber' });
      if (moveNumberPrefix[2]) {
        tokens.push(classifyWord(moveNumberPrefix[2]));
      }
      continue;
    }

    tokens.push(classifyWord(word));
  }

  return tokens;
}

export interface PgnGame {
  tags: Record<string, string>;
  tokens: PgnToken[];
}

export function groupGames(tokens: PgnToken[]): PgnGame[] {
  const games: PgnGame[] = [];
  let current: PgnGame = { tags: {}, tokens: [] };
  let depth = 0;

  const flush = () => {
    const hasContent = Object.keys(current.tags).length > 0 || current.tokens.some((token) => token.type === 'move');
    if (hasContent) games.push(current);
    current = { tags: {}, tokens: [] };
    depth = 0;
  };

  for (const token of tokens) {
    if (token.type === 'tag') {
      if (current.tokens.length > 0) flush();
      current.tags[token.key] = token.value;
      continue;
    }
    if (token.type === 'open') depth += 1;
    if (token.type === 'close') depth = Math.max(0, depth - 1);
    current.tokens.push(token);
    if (token.type === 'result' && depth === 0) {
      flush();
    }
  }

  flush();
  return games;
}

function normalizeSanText(value: string): string {
  return value
    .trim()
    .replace(/[!?]+$/, '')
    .replace(/[+#]$/, '')
    .replace(/^Q(?=[a-h][1-8])/, 'M');
}

export interface ResolvedSanMove {
  from: Position;
  to: Position;
  state: GameState;
}

const THAI_FILE_MAP: Record<string, string> = {
  ก: 'a', ข: 'b', ค: 'c', ง: 'd', จ: 'e', ฉ: 'f', ช: 'g', ญ: 'h',
};

function normalizeCoordinateNotation(value: string): string {
  return value
    .trim()
    .replace(/[กขคงจฉชญ](?=[1-8])/g, (file) => THAI_FILE_MAP[file] ?? file);
}

export function resolveSanMove(state: GameState, san: string): ResolvedSanMove | null {
  const cleaned = normalizeCoordinateNotation(san.trim().replace(/[!?]+$/, ''));
  const uciMatch = cleaned.match(/^([a-h][1-8])[-–]?([a-h][1-8])$/);
  if (uciMatch) {
    const from = pgnSquareToPosition(uciMatch[1]);
    const to = pgnSquareToPosition(uciMatch[2]);
    const next = makeMove(state, from, to);
    if (next) return { from, to, state: next };
    return null;
  }

  const normalizedSan = normalizeSanText(cleaned);
  for (let row = 0; row < 8; row += 1) {
    for (let col = 0; col < 8; col += 1) {
      const piece = state.board[row][col];
      if (!piece || piece.color !== state.turn) continue;
      const from = { row, col };
      for (const to of getLegalMoves(state.board, from)) {
        const next = makeMove(state, from, to);
        if (!next) continue;
        const move = next.moveHistory[next.moveHistory.length - 1];
        if (!move) continue;
        if (normalizeSanText(moveToNotation(move, piece)) === normalizedSan) {
          return { from, to, state: next };
        }
      }
    }
  }

  return null;
}

function applyPgnComment(node: StudyMoveNode, raw: string): void {
  const arrows = [...(node.arrows ?? [])];
  const circles = [...(node.circles ?? [])];
  const remaining = raw.replace(/\[%(cal|csl)\s+([^\]]*)\]/g, (_match, kind: string, body: string) => {
    for (const token of body.split(/[,\s]+/).filter(Boolean)) {
      const color = STUDY_PGN_TO_ANNOTATION_COLOR[token[0]];
      if (!color) continue;
      const squares = token.slice(1);
      if (kind === 'cal' && /^[a-h][1-8][a-h][1-8]$/.test(squares)) {
        arrows.push({
          from: pgnSquareToPosition(squares.slice(0, 2)),
          to: pgnSquareToPosition(squares.slice(2)),
          color: color as StudyAnnotationColor,
        });
      }
      if (kind === 'csl' && /^[a-h][1-8]$/.test(squares)) {
        circles.push({
          square: pgnSquareToPosition(squares),
          color: color as StudyAnnotationColor,
        });
      }
    }
    return '';
  });

  const cleaned = remaining.replace(/\s+/g, ' ').trim();
  if (cleaned) {
    node.comment = node.comment ? `${node.comment} ${cleaned}` : cleaned;
  }
  if (arrows.length > 0) node.arrows = arrows;
  if (circles.length > 0) node.circles = circles;
}

interface ParseFrame {
  currentList: StudyMoveNode[];
  lastNode: StudyMoveNode | null;
  state: GameState;
  stateBeforeLast: GameState | null;
}

function parseGame(game: PgnGame, chapterIndex: number): { chapter: StudyPgnChapter | null; errors: StudyPgnParseError[] } {
  const errors: StudyPgnParseError[] = [];
  const tags = game.tags;
  const rawCounting = tags.MakrukCounting ?? null;
  let counting: string | null = null;

  if (rawCounting) {
    try {
      const parsed: unknown = JSON.parse(rawCounting);
      if (!parsed || typeof parsed !== 'object') {
        throw new Error('not an object');
      }
      counting = rawCounting;
    } catch {
      errors.push({ chapterIndex, moveIndex: 0, message: 'MakrukCounting tag is not valid JSON.' });
      return { chapter: null, errors };
    }
  }

  let position: string;
  let source: StudyChapterSource;
  let startState: GameState;

  if (tags.FEN) {
    const fenParts = tags.FEN.trim().split(/\s+/);
    if (fenParts.length > 2) {
      errors.push({
        chapterIndex,
        moveIndex: 0,
        message: 'Standard chess FEN fields (castling, en passant) are not supported for Makruk.',
      });
      return { chapter: null, errors };
    }
    const snapshot = deserializeAnalysisPosition(tags.FEN, counting);
    if (!snapshot) {
      errors.push({ chapterIndex, moveIndex: 0, message: 'FEN tag is not a valid Makruk position.' });
      return { chapter: null, errors };
    }
    const boardErrors = getMakrukPositionValidationErrors(snapshot.board);
    if (boardErrors.length > 0) {
      for (const message of boardErrors) {
        errors.push({ chapterIndex, moveIndex: 0, message });
      }
      return { chapter: null, errors };
    }
    position = `${serializeStudyBoard(snapshot.board)} ${snapshot.turn === 'white' ? 'w' : 'b'}`;
    source = 'fen';
    startState = createPositionState(snapshot.board, snapshot.turn, snapshot.counting);
  } else {
    position = getInitialStudyPosition().position;
    source = 'init';
    startState = createInitialGameState(0, 0);
  }

  const root: StudyMoveNode[] = [];
  const stack: ParseFrame[] = [{
    currentList: root,
    lastNode: null,
    state: startState,
    stateBeforeLast: null,
  }];
  let moveCounter = 0;

  for (const token of game.tokens) {
    const frame = stack[stack.length - 1];

    if (token.type === 'moveNumber' || token.type === 'result') {
      continue;
    }

    if (token.type === 'open') {
      if (!frame.lastNode || !frame.stateBeforeLast) {
        continue;
      }
      stack.push({
        currentList: frame.currentList,
        lastNode: null,
        state: frame.stateBeforeLast,
        stateBeforeLast: null,
      });
      continue;
    }

    if (token.type === 'close') {
      if (stack.length > 1) stack.pop();
      continue;
    }

    if (token.type === 'comment') {
      if (frame.lastNode) applyPgnComment(frame.lastNode, token.text);
      continue;
    }

    if (token.type === 'nag') {
      const nag = STUDY_PGN_TO_NAG[token.value];
      if (nag && frame.lastNode) {
        frame.lastNode.nags = [...(frame.lastNode.nags ?? []), nag];
      }
      continue;
    }

    if (token.type === 'move') {
      moveCounter += 1;
      const rawSan = token.value.trim();
      const resolved = resolveSanMove(frame.state, rawSan);
      if (!resolved) {
        errors.push({
          chapterIndex,
          moveIndex: moveCounter,
          message: `Illegal or unreadable move "${rawSan}".`,
        });
        return { chapter: null, errors };
      }

      const movingPiece = frame.state.board[resolved.from.row][resolved.from.col];
      const nextMove = resolved.state.moveHistory[resolved.state.moveHistory.length - 1];
      const baseSan = movingPiece && nextMove ? moveToNotation(nextMove, movingPiece) : rawSan;
      const suffixMatch = rawSan.match(/[!?]+$/);
      const annotation = suffixMatch ? suffixMatch[0] : null;

      const node: StudyMoveNode = {
        id: createStudyNodeId(),
        from: resolved.from,
        to: resolved.to,
        san: baseSan,
        children: [],
      };
      if (annotation && (STUDY_NAG_TO_PGN[annotation] || annotation in STUDY_NAG_TO_PGN)) {
        node.nags = [annotation];
      }

      const insertList = frame.lastNode ? frame.lastNode.children : frame.currentList;
      insertList.push(node);
      frame.currentList = insertList;
      frame.stateBeforeLast = frame.state;
      frame.state = resolved.state;
      frame.lastNode = node;
    }
  }

  const chapterTags: Record<string, string> = {};
  for (const [key, value] of Object.entries(tags)) {
    if (RESERVED_TAGS.has(key)) continue;
    chapterTags[key] = value;
  }
  if (tags.Annotator) chapterTags.Annotator = tags.Annotator;
  if (tags.Event) chapterTags.Event = tags.Event;
  if (tags.Date) chapterTags.Date = tags.Date;
  if (tags.Result) chapterTags.Result = tags.Result;

  return {
    chapter: {
      title: tags.ChapterTitle || tags.Event || `Chapter ${chapterIndex + 1}`,
      source,
      position,
      counting,
      orientation: tags.Orientation === 'black' ? 'black' : 'white',
      tags: chapterTags,
      tree: root,
      hideMoves: false,
    },
    errors,
  };
}

export function parseStudyPgn(pgn: string): StudyPgnParseResult {
  const text = pgn.replace(/^\uFEFF/, '');
  if (!text.trim()) {
    return { chapters: [], errors: [{ chapterIndex: 0, moveIndex: 0, message: 'PGN is empty.' }] };
  }

  const games = groupGames(tokenizePgn(text));
  if (games.length === 0) {
    return { chapters: [], errors: [{ chapterIndex: 0, moveIndex: 0, message: 'PGN contains no games.' }] };
  }

  const chapters: StudyPgnChapter[] = [];
  const errors: StudyPgnParseError[] = [];

  for (let index = 0; index < games.length; index += 1) {
    const parsed = parseGame(games[index], index);
    errors.push(...parsed.errors);
    if (parsed.chapter) chapters.push(parsed.chapter);
  }

  if (errors.length > 0) {
    return { chapters: [], errors };
  }

  return { chapters, errors: [] };
}
