import { afterEach, describe, expect, it, vi } from 'vitest';
import { readLocalStorage, removeLocalStorage, writeLocalStorage } from '../lib/safeStorage';

afterEach(() => {
  vi.restoreAllMocks();
  window.localStorage.clear();
});

describe('safeStorage', () => {
  it('reads and writes values normally', () => {
    writeLocalStorage('test-key', 'value');
    expect(readLocalStorage('test-key')).toBe('value');
    removeLocalStorage('test-key');
    expect(readLocalStorage('test-key')).toBeNull();
  });

  it('swallows storage exceptions', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied');
    });
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('denied');
    });

    expect(() => writeLocalStorage('x', 'y')).not.toThrow();
    expect(readLocalStorage('x')).toBeNull();
    expect(() => removeLocalStorage('x')).not.toThrow();
  });
});
