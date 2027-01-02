import { z } from 'zod';
import { describe, expect, it } from 'vitest';
import { safeParseSchemaInput, SubmitFeedbackSchema } from '@shared/validation';

const ContractSchema = z.object({
  requiredProofText: z.string().trim().min(10),
  mode: z.enum(['open', 'closed']).default('open'),
});

// Never invoked at runtime: TypeScript's @ts-expect-error markers are the assertion that tsc checks on every run.
export function typeContractAssertionsForCompilerOnly(): void {
  // @ts-expect-error requiredProofText is required at schema input (omission must fail at compile time).
  safeParseSchemaInput(ContractSchema, { mode: 'open' });
  // @ts-expect-error mode only accepts enum values; wrong string union must fail at compile time.
  safeParseSchemaInput(ContractSchema, { requiredProofText: 'long enough', mode: 'maybe' });
  // Defaulted field stays optional at input (`mode` omitted still valid at TypeScript level).
  safeParseSchemaInput(ContractSchema, { requiredProofText: 'long enough text' });
}

describe('typed schema input boundary (failure mode from ablation: stale untyped safeParse callers)', () => {
  it('validates or rejects runtime payloads consistently while returning inferred outputs', () => {
    const good = safeParseSchemaInput(ContractSchema, { requiredProofText: '  hello world  ' });
    expect(good.success).toBe(true);
    if (good.success) {
      expect(good.data.requiredProofText).toBe('hello world');
      expect(good.data.mode).toBe('open');
    }
    expect(safeParseSchemaInput(ContractSchema, { requiredProofText: 'short', mode: 'open' }).success).toBe(false);
    expect(typeof typeContractAssertionsForCompilerOnly).toBe('function');
  });

  it('keeps explicit typed inputs compatible with real shared feedback schema contracts', () => {
    const ok = safeParseSchemaInput(SubmitFeedbackSchema, { type: 'bug', message: '  board moved square  ' });
    expect(ok.success).toBe(true);
    if (ok.success) {
      expect(ok.data.message).toBe('board moved square');
      expect(ok.data.type).toBe('bug');
    }
  });
});
