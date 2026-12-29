function parseNonNegativeInt(raw: unknown): number | null {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (typeof value !== 'string' || value.trim() === '') return null;

  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed < 0) return null;
  return parsed;
}

export function normalizePageParam(raw: unknown, maxPage = 1000): number {
  const parsed = parseNonNegativeInt(raw);
  if (parsed === null) return 0;
  return Math.min(parsed, maxPage);
}

export function normalizeLimitParam(raw: unknown, defaultLimit = 20, maxLimit = 50): number {
  const parsed = parseNonNegativeInt(raw);
  if (parsed === null || parsed === 0) return defaultLimit;
  return Math.min(parsed, maxLimit);
}
