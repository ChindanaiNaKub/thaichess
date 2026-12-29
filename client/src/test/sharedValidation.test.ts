import { describe, expect, it } from 'vitest';
import { validateClientEnv, validateServerEnv } from '@shared/validation/env';
import {
  CreateGamePayloadSchema,
  JoinGamePayloadSchema,
} from '@shared/validation/socketEvents';

describe('environment validation', () => {
  it('applies safe defaults for the server environment', () => {
    const env = validateServerEnv({});
    expect(env.NODE_ENV).toBe('development');
    expect(env.PORT).toBe(3000);
  });

  it('rejects out-of-range ports', () => {
    expect(() => validateServerEnv({ PORT: '70000' })).toThrow();
    expect(() => validateServerEnv({ PORT: '0' })).toThrow();
  });

  it('accepts an empty client environment', () => {
    const env = validateClientEnv({});
    expect(env.VITE_ENV).toBe('development');
  });
});

describe('socket event validation', () => {
  it('accepts valid create_game and join_game payloads', () => {
    expect(CreateGamePayloadSchema.safeParse({
      timeControl: { initial: 300, increment: 0 },
      colorPreference: 'random',
    }).success).toBe(true);
    expect(JoinGamePayloadSchema.safeParse({ gameId: 'game-1234' }).success).toBe(true);
  });

  it('rejects malformed socket payloads', () => {
    expect(CreateGamePayloadSchema.safeParse({
      timeControl: { initial: 5, increment: 0 },
      colorPreference: 'purple',
    }).success).toBe(false);
    expect(JoinGamePayloadSchema.safeParse({ gameId: 'bad id!' }).success).toBe(false);
  });
});
