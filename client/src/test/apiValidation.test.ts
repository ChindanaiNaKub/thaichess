import { describe, expect, it } from 'vitest';
import {
  RequestCodeSchema,
  SubmitFeedbackSchema,
  UpdateProfileSchema,
} from '@shared/validation';

describe('auth and feedback schema normalization', () => {
  it('trims and lowercases email before format validation', () => {
    const result = RequestCodeSchema.safeParse({ email: '  Player@Example.COM  ' });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.email).toBe('player@example.com');
    }
  });

  it('rejects blank email values', () => {
    expect(RequestCodeSchema.safeParse({ email: '   ' }).success).toBe(false);
  });

  it('trims usernames before length and character checks', () => {
    const result = UpdateProfileSchema.safeParse({ username: '  makruk_fan  ' });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.username).toBe('makruk_fan');
    }
  });

  it('rejects whitespace-only feedback messages', () => {
    expect(SubmitFeedbackSchema.safeParse({ message: '    ' }).success).toBe(false);
  });

  it('keeps trimmed feedback messages', () => {
    const result = SubmitFeedbackSchema.safeParse({ message: '  Great game!  ' });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.message).toBe('Great game!');
    }
  });
});
