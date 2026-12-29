import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { countStudyTreeNodes } from '../../../shared/study';
import { parseStudyPgn } from '../../../shared/studyPgn';

const DOCS_DIR = path.resolve(__dirname, '../../../docs/classic-games');

function loadPgn(file: string): string {
  return readFileSync(path.join(DOCS_DIR, file), 'utf8');
}

describe('classic games PGN', () => {
  it('parses the Kramnik-Gralla fragment into two legal chapters', () => {
    const result = parseStudyPgn(loadPgn('kramnik-gralla-2004.pgn'));

    expect(result.errors).toEqual([]);
    expect(result.chapters).toHaveLength(2);
    expect(result.chapters[0].source).toBe('init');
    expect(countStudyTreeNodes(result.chapters[0].tree)).toBe(6);

    const critical = result.chapters[1];
    expect(critical.source).toBe('fen');
    expect(critical.position.startsWith('5r2/3k4/ps5p/1p1Pp1ps/1P2P3/P2S1P1P/2K5/N4R2 b')).toBe(true);

    const mainLine = critical.tree.find((node) => node.san === 'g4');
    expect(mainLine?.children[0].san).toBe('xg4');
    expect(critical.tree.some((node) => node.san === 'Sh4')).toBe(true);
    expect(countStudyTreeNodes(critical.tree)).toBe(13);
  });

  it('parses the Great Blockade game to the final paralysed position', () => {
    const result = parseStudyPgn(loadPgn('great-blockade-2004.pgn'));

    expect(result.errors).toEqual([]);
    expect(result.chapters).toHaveLength(1);
    const chapter = result.chapters[0];
    expect(chapter.source).toBe('init');
    expect(countStudyTreeNodes(chapter.tree)).toBe(62);

    let cursor = chapter.tree[0];
    while (cursor.children.length > 0) {
      cursor = cursor.children[0];
    }
    expect(cursor.san).toBe('Nf6');
    expect(cursor.comment).toContain('paralysed');
  });
});
