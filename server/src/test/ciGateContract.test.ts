import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const repoRoot = path.resolve(__dirname, '../../..');

type RequiredStatusChecksRule = {
  type: string;
  parameters?: { required_status_checks?: Array<{ context: string }> };
};

function readCiJobNames(): Set<string> {
  const workflow = fs.readFileSync(path.join(repoRoot, '.github/workflows/ci.yml'), 'utf8');

  return new Set(
    [...workflow.matchAll(/^ {4}name: (.+)$/gm)].map((match) => match[1].trim()),
  );
}

function readRequiredStatusChecks(): string[] {
  const rulesetDir = path.join(repoRoot, '.github/rulesets');

  return fs.readdirSync(rulesetDir)
    .filter((file) => file.endsWith('.json'))
    .flatMap((file) => {
      const ruleset = JSON.parse(fs.readFileSync(path.join(rulesetDir, file), 'utf8')) as {
        rules: RequiredStatusChecksRule[];
      };

      return ruleset.rules
        .filter((rule) => rule.type === 'required_status_checks')
        .flatMap((rule) => rule.parameters?.required_status_checks ?? [])
        .map((check) => check.context);
    });
}

describe('CI gate contract', () => {
  it('requires only status checks that ci.yml actually reports', () => {
    const jobNames = readCiJobNames();
    const requiredChecks = readRequiredStatusChecks();

    expect(requiredChecks.length).toBeGreaterThan(0);
    expect([...new Set(requiredChecks)].filter((context) => !jobNames.has(context))).toEqual([]);
  });
});
