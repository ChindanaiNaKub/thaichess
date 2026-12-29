import { describe, expect, it } from 'vitest';
import { getBotRequestTimeoutMs } from '../lib/botRequestTimeout';

describe('getBotRequestTimeoutMs', () => {
  it('increases timeouts for stronger levels', () => {
    expect(getBotRequestTimeoutMs(1)).toBe(2500);
    expect(getBotRequestTimeoutMs(8)).toBe(5000);
    expect(getBotRequestTimeoutMs(9)).toBe(8000);
    expect(getBotRequestTimeoutMs(10)).toBe(15000);
    expect(getBotRequestTimeoutMs(11)).toBe(18000);
    expect(getBotRequestTimeoutMs(12)).toBe(20000);
    expect(getBotRequestTimeoutMs(30)).toBe(20000);
  });
});
