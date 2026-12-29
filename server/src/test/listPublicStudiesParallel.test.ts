import { beforeEach, describe, expect, it, vi } from 'vitest';

const executeMock = vi.hoisted(() => vi.fn());

vi.mock('../database/connection', () => ({
  db: { execute: executeMock },
  withDatabaseWriteLock: async (fn: () => Promise<unknown>) => fn(),
}));

describe('listPublicStudies', () => {
  beforeEach(() => {
    executeMock.mockReset();
  });

  it('runs the COUNT and paginated SELECT queries in parallel', async () => {
    let inFlight = 0;
    let maxInFlight = 0;

    executeMock.mockImplementation(async (statement: { sql: string }) => {
      inFlight += 1;
      maxInFlight = Math.max(maxInFlight, inFlight);
      await new Promise((resolve) => setTimeout(resolve, 30));
      inFlight -= 1;

      if (statement.sql.includes('COUNT(*)')) {
        return { rows: [{ total: 0 }] };
      }
      return { rows: [] };
    });

    const { listPublicStudies } = await import('../database/studies');
    const result = await listPublicStudies({ limit: 12, offset: 0 });

    expect(result).toEqual({ items: [], total: 0 });
    expect(executeMock).toHaveBeenCalledTimes(2);
    expect(maxInFlight).toBe(2);
  });
});
