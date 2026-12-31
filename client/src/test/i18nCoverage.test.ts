import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { BOT_PERSONAS } from '@shared/botPersonas';
import { PUZZLE_THEME_KEYS } from '@shared/puzzleThemes';
import { EN_TRANSLATIONS } from '../lib/i18n.en';
import { TH_TRANSLATIONS } from '../lib/i18n.th';
import { REVIEW_COPY_CATALOGS } from '../lib/reviewCopy';
import { PUZZLES } from '@shared/puzzlesRuntime';
import { translatePuzzleContent } from '../components/PuzzleShared';
import { LESSON_MODULES, MAKRUK_LESSONS } from '../lib/lessons';
import {
  getLocalizedModuleDescription,
  getLocalizedModuleTitle,
  localizeLesson,
} from '../lib/lessonCopy';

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

const thaiPattern = /[\u0E00-\u0E7F]/;

function translateThai(key: string, vars?: Record<string, string | number>): string {
  let value = TH_TRANSLATIONS[key] ?? key;
  if (vars) {
    for (const [name, replacement] of Object.entries(vars)) {
      value = value.replaceAll(`{${name}}`, String(replacement));
    }
  }
  return value;
}

describe('lesson and puzzle content coverage', () => {
  it('translates every visible lesson field into Thai', () => {
    const untranslated: string[] = [];

    const check = (scope: string, value: string | undefined) => {
      if (value && !thaiPattern.test(value)) untranslated.push(`${scope}: ${value}`);
    };

    for (const module of LESSON_MODULES) {
      check(`module.${module.id}.title`, getLocalizedModuleTitle(module, 'th'));
      check(`module.${module.id}.description`, getLocalizedModuleDescription(module, 'th'));
    }

    for (const lesson of MAKRUK_LESSONS) {
      const localized = localizeLesson(lesson, 'th');
      check(`lesson.${localized.id}.title`, localized.title);
      check(`lesson.${localized.id}.shortTitle`, localized.shortTitle);
      check(`lesson.${localized.id}.objective`, localized.objective);
      check(`lesson.${localized.id}.conceptExplanation`, localized.conceptExplanation);
      check(`lesson.${localized.id}.summary`, localized.summary);
      check(`lesson.${localized.id}.ruleImpact`, localized.ruleImpact);

      for (const step of localized.guidedSteps) {
        check(`lesson.${localized.id}.step.${step.id}.title`, step.title);
        check(`lesson.${localized.id}.step.${step.id}.instruction`, step.instruction);
        check(`lesson.${localized.id}.step.${step.id}.coachTip`, step.coachTip);
      }

      for (const task of localized.practiceTasks) {
        check(`lesson.${localized.id}.task.${task.id}.prompt`, task.prompt);
        check(`lesson.${localized.id}.task.${task.id}.coachTip`, task.coachTip);
        check(`lesson.${localized.id}.task.${task.id}.successMessage`, task.successMessage);
        check(`lesson.${localized.id}.task.${task.id}.wrongMoveMessage`, task.wrongMoveMessage);
        check(`lesson.${localized.id}.task.${task.id}.problem`, task.teaching.problem);
        check(`lesson.${localized.id}.task.${task.id}.fix`, task.teaching.fix);
        check(`lesson.${localized.id}.task.${task.id}.threat`, task.teaching.threat);
        task.teaching.visibleOutcomes.forEach((outcome, index) => {
          check(`lesson.${localized.id}.task.${task.id}.outcome.${index}`, outcome);
        });
        task.candidateMoves.forEach((candidate, index) => {
          check(`lesson.${localized.id}.task.${task.id}.candidate.${index}`, candidate.explanation);
        });
      }
    }

    expect(untranslated).toEqual([]);
  });

  it('translates every visible puzzle streak hint and explanation into Thai', () => {
    const fields = [
      'title',
      'description',
      'explanation',
      'objective',
      'whyPositionMatters',
      'hint1',
      'hint2',
      'keyIdea',
      'wrongMoveExplanation',
      'takeaway',
    ] as const;
    const untranslated: string[] = [];

    for (const puzzle of PUZZLES) {
      for (const field of fields) {
        const raw = puzzle[field];
        if (!raw) continue;
        const translated = translatePuzzleContent(raw, translateThai);
        if (!thaiPattern.test(translated)) untranslated.push(`puzzle.${puzzle.id}.${field}: ${raw}`);
      }
    }

    expect(untranslated).toEqual([]);
  });

  it('keeps every localised document title and meta description translated', () => {
    const keys = Object.keys(EN_TRANSLATIONS).filter((key) => key.startsWith('seo.title.') || key.startsWith('seo.description.'));
    expect(keys.length).toBeGreaterThan(0);
    const untranslated = keys
      .filter((key) => !thaiPattern.test(TH_TRANSLATIONS[key] ?? ''))
      .map((key) => `${key}: ${TH_TRANSLATIONS[key] ?? '(missing)'}`);
    expect(untranslated).toEqual([]);
  });
});
