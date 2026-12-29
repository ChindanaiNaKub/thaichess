import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { BOT_PERSONAS } from '@shared/botPersonas';
import { PUZZLE_THEME_KEYS } from '@shared/puzzleThemes';
import { EN_TRANSLATIONS } from '../lib/i18n.en';
import { TH_TRANSLATIONS } from '../lib/i18n.th';
import { REVIEW_COPY_CATALOGS } from '../lib/reviewCopy';

const CLIENT_ROOT = fs.existsSync(path.resolve(process.cwd(), 'src'))
  ? process.cwd()
  : path.resolve(process.cwd(), 'client');
const SRC_ROOT = path.resolve(CLIENT_ROOT, 'src');

function collectSourceFiles(dir: string, files: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (entry.name === 'test' || entry.name === 'e2e' || entry.name === 'node_modules') continue;
      collectSourceFiles(path.join(dir, entry.name), files);
      continue;
    }

    if (/\.(ts|tsx)$/.test(entry.name) && !/\.test\./.test(entry.name)) {
      files.push(path.join(dir, entry.name));
    }
  }

  return files;
}

const SOURCE_FILES = collectSourceFiles(SRC_ROOT);

function findLiteralTranslationKeys(): Array<{ key: string; file: string }> {
  const found: Array<{ key: string; file: string }> = [];

  for (const file of SOURCE_FILES) {
    const source = fs.readFileSync(file, 'utf8');
    for (const match of source.matchAll(/(?<![\w$.])t\(\s*(['"])((?:\\.|(?!\1).)*)\1/g)) {
      found.push({ key: match[2], file: path.relative(SRC_ROOT, file) });
    }
  }

  return found;
}

function findDynamicTranslationPrefixes(): string[] {
  const prefixes = new Set<string>();

  for (const file of SOURCE_FILES) {
    const source = fs.readFileSync(file, 'utf8');
    for (const match of source.matchAll(/(?<![\w$.])t\(\s*`([^`]*)`/g)) {
      const template = match[1];
      const expressionIndex = template.indexOf('${');
      const prefix = expressionIndex === -1 ? template : template.slice(0, expressionIndex);
      if (expressionIndex !== -1 && prefix.length > 0) {
        prefixes.add(prefix);
      }
    }
  }

  return [...prefixes].sort();
}

const reviewCopies = {
  en: REVIEW_COPY_CATALOGS.en,
  th: REVIEW_COPY_CATALOGS.th,
};

function isTranslatableKey(key: string): boolean {
  return key in EN_TRANSLATIONS || key in reviewCopies.en;
}

describe('i18n coverage', () => {
  it('resolves every literal t() key in both English and Thai', () => {
    const missing = findLiteralTranslationKeys()
      .filter(({ key }) => !isTranslatableKey(key))
      .map(({ key, file }) => `${key} (${file})`);

    expect(
      [...new Set(missing)].sort(),
      'Add the missing keys to both i18n.en.ts and i18n.th.ts (or to reviewCopy.ts for review.* keys).',
    ).toEqual([]);
  });

  it('keeps every TH value in the main catalog matching its EN placeholders', () => {
    const params = (value: string) => [...value.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort().join(',');
    const mismatched = Object.keys(EN_TRANSLATIONS)
      .filter((key) => params(EN_TRANSLATIONS[key]) !== params(TH_TRANSLATIONS[key]));

    expect(mismatched).toEqual([]);
  });

  it('has a Thai translation for every dynamic key prefix used in code', () => {
    const missingPrefixes = findDynamicTranslationPrefixes().filter((prefix) => {
      const hasEnglish = Object.keys(EN_TRANSLATIONS).some((key) => key.startsWith(prefix) && key.length > prefix.length);
      const hasThai = Object.keys(TH_TRANSLATIONS).some((key) => key.startsWith(prefix) && key.length > prefix.length);
      return !hasEnglish || !hasThai;
    });

    expect(missingPrefixes).toEqual([]);
  });

  it('translates every puzzle theme and bot persona trait key', () => {
    const keys = [
      ...PUZZLE_THEME_KEYS.map((theme) => `theme.${theme}`),
      ...BOT_PERSONAS.flatMap((persona) => persona.personalityTraits.map((trait) => `bot.trait.${trait}`)),
    ];
    const missing = [...new Set(keys)].filter((key) => !(key in EN_TRANSLATIONS) || !(key in TH_TRANSLATIONS));

    expect(missing).toEqual([]);
  });

  it('does not leave untranslated values in the Thai catalog', () => {
    // Values that are intentionally identical in both languages: brand names,
    // literal input formats, and numeric/date placeholders.
    // `lang.switch` is the target language code shown on the toggle button.
    const allowedIdenticalKeys = new Set([
      'footer.github',
      'openings.pagination',
      'auth.email_placeholder',
      'auth.code_placeholder',
      'account.puzzle_last_played_meta',
      'lang.switch',
      'studies.editor_position_placeholder',
    ]);
    const thaiPattern = /[\u0E00-\u0E7F]/;

    const identical = Object.keys(EN_TRANSLATIONS)
      .filter((key) => !allowedIdenticalKeys.has(key) && EN_TRANSLATIONS[key] === TH_TRANSLATIONS[key]);
    const withoutThai = Object.keys(TH_TRANSLATIONS)
      .filter((key) => !allowedIdenticalKeys.has(key) && !thaiPattern.test(TH_TRANSLATIONS[key]));

    expect({ identical, withoutThai }).toEqual({ identical: [], withoutThai: [] });
  });

  it('keeps the review copy catalogs in sync and translated', () => {
    const thaiPattern = /[\u0E00-\u0E7F]/;
    const englishKeys = Object.keys(reviewCopies.en);
    const thaiKeys = Object.keys(reviewCopies.th);

    expect(thaiKeys.sort()).toEqual(englishKeys.sort());
    expect(thaiKeys.filter((key) => !thaiPattern.test(reviewCopies.th[key as keyof typeof reviewCopies.th]))).toEqual([]);
  });
});
