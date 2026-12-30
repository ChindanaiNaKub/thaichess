import { describe, expect, it } from 'vitest';
import { translatePuzzleContent } from '../components/PuzzleShared';
import { translateGeneratedPuzzleText } from '../lib/puzzleCopy';
import { TH_TRANSLATIONS } from '../lib/i18n.th';
import { EN_TRANSLATIONS } from '../lib/i18n.en';

function translateWith(catalog: Record<string, string>) {
  return (key: string, vars?: Record<string, string | number>) => {
    const template = catalog[key] ?? key;
    if (!vars) return template;
    return template.replace(/\{(\w+)\}/g, (_, name: string) => String(vars[name] ?? `{${name}}`));
  };
}

describe('puzzle title localization', () => {
  const tTh = translateWith(TH_TRANSLATIONS);
  const tEn = translateWith(EN_TRANSLATIONS);

  it('translates generated blunder titles and descriptions in Thai', () => {
    expect(translatePuzzleContent('Game-Blunder Promotion (a1b2c3d4-e5f6-7890-abcd-ef1234567890)', tTh))
      .toBe('ใช้จังหวะที่คู่แข่งเดินพลาด เพื่อหงายเบี้ย');
    expect(translateGeneratedPuzzleText('Game-Blunder Mate in 2 (abcd1234)', tTh))
      .toBe('จากเกมจริง: คู่แข่งเดินพลาด รุกจนได้ใน 2 ตา');
    expect(translatePuzzleContent('White to move. Find the checkmate in 1.', tTh))
      .toBe('ตาของฝ่ายขาว จงหารุกจนใน 1 ตา');
    expect(translatePuzzleContent('Mined from a real game blunder: forced promotion', tTh))
      .toBe('จากเกมจริง: คู่แข่งเดินพลาด จึงหงายเบี้ยได้');
  });

  it('translates daily puzzle objectives generated from mined games', () => {
    expect(translatePuzzleContent('White to move. Force checkmate in 2 with the only winning line.', tTh))
      .toBe('ตาของฝ่ายขาว จงรุกจนใน 2 ตา ด้วยแนวเดินทางเดียวที่ชนะ');
    expect(translatePuzzleContent('Black to move. Promote the bia with the only winning continuation.', tTh))
      .toBe('ตาของฝ่ายดำ จงหงายเบี้ยด้วยแนวเดินทางเดียวที่ชนะ');
    expect(translatePuzzleContent('White to move. Win a full piece with the only winning tactic in the position.', tTh))
      .toBe('ตาของฝ่ายขาว จงหาแท็กติกทางเดียวที่จะกินหมากคู่แข่งได้เปรียบ');
  });

  it('translates editorial titles, motifs, and objectives used on the puzzle list', () => {
    expect(translatePuzzleContent('Ruea Drops to the Third Rank', tTh)).toBe('เลื่อนเรือลงมาคุมแถวสาม');
    expect(translatePuzzleContent('Rook cut-off mate', tTh)).toBe('ใช้เรือตัดทางหนีของขุนเพื่อรุกจน');
    expect(translatePuzzleContent('Checkmate Black with the rook cut-off.', tTh))
      .toBe('ใช้เรือตัดทางหนีของขุน เพื่อรุกจนฝ่ายดำ');
  });

  it('keeps English copy in English mode', () => {
    expect(translatePuzzleContent('Game-Blunder Promotion (abcd1234)', tEn))
      .toBe('Game-Blunder Promotion (abcd1234)');
    expect(translatePuzzleContent('White to move. Force checkmate in 1 with the only winning line.', tEn))
      .toBe('White to move. Force checkmate in 1 with the only winning line.');
    expect(translatePuzzleContent('Ruea Drops to the Third Rank', tEn))
      .toBe('Ruea Drops to the Third Rank');
  });

  it('falls back to the original text when no mapping exists', () => {
    expect(translatePuzzleContent('Unmapped custom title', tTh)).toBe('Unmapped custom title');
  });
});
