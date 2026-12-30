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
      .toBe('พลาดในเกมจริง ดันเบี้ยให้หงาย');
    expect(translateGeneratedPuzzleText('Game-Blunder Mate in 2 (abcd1234)', tTh))
      .toBe('พลาดในเกมจริง จนใน 2 ตา');
    expect(translatePuzzleContent('White to move. Find the checkmate in 1.', tTh))
      .toBe('ฝ่ายขาวเดิน หากทางรุกจนใน 1 ตา');
    expect(translatePuzzleContent('Mined from a real game blunder: forced promotion', tTh))
      .toBe('เก็บจากตาพลาดในเกมจริง บังคับหงายเบี้ย');
  });

  it('translates editorial titles, motifs, and objectives used on the puzzle list', () => {
    expect(translatePuzzleContent('Ruea Drops to the Third Rank', tTh)).toBe('เรือลงมาแถวสาม');
    expect(translatePuzzleContent('Rook cut-off mate', tTh)).toBe('เรือตัดทางจน');
    expect(translatePuzzleContent('Checkmate Black with the rook cut-off.', tTh))
      .toBe('รุกจนฝ่ายดำด้วยเรือตัดทาง');
  });

  it('keeps English copy in English mode', () => {
    expect(translatePuzzleContent('Game-Blunder Promotion (abcd1234)', tEn))
      .toBe('Real-game blunder: promotion');
    expect(translatePuzzleContent('Ruea Drops to the Third Rank', tEn))
      .toBe('Ruea Drops to the Third Rank');
  });

  it('falls back to the original text when no mapping exists', () => {
    expect(translatePuzzleContent('Unmapped custom title', tTh)).toBe('Unmapped custom title');
  });
});
