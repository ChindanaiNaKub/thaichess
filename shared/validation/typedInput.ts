import { z } from 'zod';

/**
 * Typed wrapper preserving z.input<S> at call sites for non-throwing .safeParse.
 * `.default(...)` fields stay optional; required fields and wrong field types fail `tsc` before Vitest runs.
 */
export function safeParseSchemaInput<S extends z.ZodType>(
  schema: S,
  input: z.input<S>,
): ReturnType<S['safeParse']> {
  return schema.safeParse(input) as ReturnType<S['safeParse']>;
}
