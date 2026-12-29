import { describe, expect, it, vi } from 'vitest';
import { asyncRoute } from '../routes/asyncRoute';

describe('asyncRoute', () => {
  it('forwards rejected promises to next', async () => {
    const error = new Error('boom');
    const handler = asyncRoute(async () => {
      throw error;
    });
    const next = vi.fn();

    handler({} as never, {} as never, next);
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(next).toHaveBeenCalledWith(error);
  });

  it('does not call next when the handler resolves', async () => {
    const handler = asyncRoute(async () => undefined);
    const next = vi.fn();

    handler({} as never, {} as never, next);
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(next).not.toHaveBeenCalled();
  });
});
