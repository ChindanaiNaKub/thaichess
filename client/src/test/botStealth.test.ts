import { describe, expect, it, vi } from 'vitest';

import {
  GUEST_NAMES,
  getRandomGuestName,
  getRandomGuestNameExcluding,
  getBotThinkingDelay,
  shouldShowThinking,
} from '../lib/botStealth';

describe('botStealth', () => {
  describe('GUEST_NAMES', () => {
    it('contains exactly 20 names', () => {
      expect(GUEST_NAMES).toHaveLength(20);
    });

    it('contains only unique names', () => {
      const uniqueNames = new Set(GUEST_NAMES);
      expect(uniqueNames.size).toBe(GUEST_NAMES.length);
    });

    it('all names follow expected patterns', () => {
      const validPatterns = /^((Guest|Player)_\d{4})$/;
      for (const name of GUEST_NAMES) {
        expect(name).toMatch(validPatterns);
      }
    });

    it('contains both Guest and Player prefixes', () => {
      const hasGuest = GUEST_NAMES.some((name) => name.startsWith('Guest_'));
      const hasPlayer = GUEST_NAMES.some((name) => name.startsWith('Player_'));
      expect(hasGuest).toBe(true);
      expect(hasPlayer).toBe(true);
    });
  });

  describe('getRandomGuestName', () => {
    it('returns a name from GUEST_NAMES', () => {
      const name = getRandomGuestName();
      expect(GUEST_NAMES).toContain(name);
    });

    it('returns different names over multiple calls (probabilistic)', () => {
      // Mock random to return different indices
      const mockRandom = vi.spyOn(Math, 'random');
      
      mockRandom.mockReturnValue(0);
      const name1 = getRandomGuestName();
      
      mockRandom.mockReturnValue(0.5);
      const name2 = getRandomGuestName();
      
      mockRandom.mockReturnValue(0.99);
      const name3 = getRandomGuestName();
      
      expect(name1).not.toBe(name2);
      expect(name2).not.toBe(name3);
      
      mockRandom.mockRestore();
    });

    it('returns consistent results with mocked random', () => {
      const mockRandom = vi.spyOn(Math, 'random').mockReturnValue(0);
      
      const name1 = getRandomGuestName();
      const name2 = getRandomGuestName();
      
      expect(name1).toBe(name2);
      expect(name1).toBe(GUEST_NAMES[0]);
      
      mockRandom.mockRestore();
    });
  });

  describe('getRandomGuestNameExcluding', () => {
    it('returns a name not in the exclude list', () => {
      const exclude = [GUEST_NAMES[0], GUEST_NAMES[1], GUEST_NAMES[2]];
      const name = getRandomGuestNameExcluding(exclude);
      
      expect(exclude).not.toContain(name);
      expect(GUEST_NAMES).toContain(name);
    });

    it('returns a name from available options when some are excluded', () => {
      const mockRandom = vi.spyOn(Math, 'random').mockReturnValue(0);
      
      // Exclude first name, should return second name (index 0 of filtered array)
      const exclude = [GUEST_NAMES[0]];
      const name = getRandomGuestNameExcluding(exclude);
      
      expect(name).toBe(GUEST_NAMES[1]);
      
      mockRandom.mockRestore();
    });

    it('returns a random name when all names are excluded (fallback)', () => {
      const mockRandom = vi.spyOn(Math, 'random').mockReturnValue(0.5);
      
      // Exclude all names
      const name = getRandomGuestNameExcluding([...GUEST_NAMES]);
      
      // Should still return a valid name from the list (fallback behavior)
      expect(GUEST_NAMES).toContain(name);
      
      mockRandom.mockRestore();
    });

    it('handles empty exclude list', () => {
      const name = getRandomGuestNameExcluding([]);
      expect(GUEST_NAMES).toContain(name);
    });

    it('handles exclude list with invalid names', () => {
      const name = getRandomGuestNameExcluding(['InvalidName', 'AnotherInvalid']);
      expect(GUEST_NAMES).toContain(name);
    });
  });

  describe('getBotThinkingDelay', () => {
    it('returns a positive delay', () => {
      const delay = getBotThinkingDelay(5, 5);
      expect(delay).toBeGreaterThan(0);
    });

    it('returns different delays with random variance', () => {
      const mockRandom = vi.spyOn(Math, 'random');
      
      mockRandom.mockReturnValue(0);
      const delay1 = getBotThinkingDelay(10, 5);
      
      mockRandom.mockReturnValue(0.5);
      const delay2 = getBotThinkingDelay(10, 5);
      
      mockRandom.mockReturnValue(0.99);
      const delay3 = getBotThinkingDelay(10, 5);
      
      expect(delay1).not.toBe(delay2);
      expect(delay2).not.toBe(delay3);
      
      mockRandom.mockRestore();
    });

    it('calculates base delay correctly: 800 + (difficulty * 250)', () => {
      const mockRandom = vi.spyOn(Math, 'random').mockReturnValue(0);
      
      // Move 10 (no opening or complex position modifier)
      const delayLevel1 = getBotThinkingDelay(10, 1);
      expect(delayLevel1).toBe(1050); // 800 + 250 = 1050
      
      const delayLevel5 = getBotThinkingDelay(10, 5);
      expect(delayLevel5).toBe(2050); // 800 + 1250 = 2050
      
      const delayLevel10 = getBotThinkingDelay(10, 10);
      expect(delayLevel10).toBe(3300); // 800 + 2500 = 3300
      
      mockRandom.mockRestore();
    });

    it('applies 40% faster modifier for opening moves (0-4)', () => {
      const mockRandom = vi.spyOn(Math, 'random').mockReturnValue(0);
      
      // Move 0 (opening)
      const openingDelay = getBotThinkingDelay(0, 5);
      // Base: 800 + 1250 = 2050, 40% faster = 2050 * 0.6 = 1230
      expect(openingDelay).toBe(1230);
      
      // Move 4 (still opening)
      const move4Delay = getBotThinkingDelay(4, 5);
      expect(move4Delay).toBe(1230);
      
      // Move 5 (not opening)
      const move5Delay = getBotThinkingDelay(5, 5);
      expect(move5Delay).toBe(2050);
      
      mockRandom.mockRestore();
    });

    it('applies 50% longer modifier for complex positions (20-40)', () => {
      const mockRandom = vi.spyOn(Math, 'random').mockReturnValue(0);
      
      // Move 19 (not complex)
      const move19Delay = getBotThinkingDelay(19, 5);
      expect(move19Delay).toBe(2050);
      
      // Move 20 (complex position starts)
      const move20Delay = getBotThinkingDelay(20, 5);
      // Base: 2050, 50% longer = 2050 * 1.5 = 3075
      expect(move20Delay).toBe(3075);
      
      // Move 30 (complex)
      const move30Delay = getBotThinkingDelay(30, 5);
      expect(move30Delay).toBe(3075);
      
      // Move 40 (still complex)
      const move40Delay = getBotThinkingDelay(40, 5);
      expect(move40Delay).toBe(3075);
      
      // Move 41 (not complex)
      const move41Delay = getBotThinkingDelay(41, 5);
      expect(move41Delay).toBe(2050);
      
      mockRandom.mockRestore();
    });

    it('combines opening and complex modifiers correctly when applicable', () => {
      const mockRandom = vi.spyOn(Math, 'random').mockReturnValue(0);
      
      // Move 0 with difficulty 5
      // Base: 2050, opening modifier: 2050 * 0.6 = 1230
      const delay = getBotThinkingDelay(0, 5);
      expect(delay).toBe(1230);
      
      mockRandom.mockRestore();
    });

    it('includes random variance up to 1500ms', () => {
      const mockRandom = vi.spyOn(Math, 'random');
      
      // Move 10, difficulty 1: base = 1050
      mockRandom.mockReturnValue(0);
      const minDelay = getBotThinkingDelay(10, 1);
      expect(minDelay).toBe(1050);
      
      mockRandom.mockReturnValue(1 - 1e-10); // Just under 1
      const maxDelay = getBotThinkingDelay(10, 1);
      // 1050 + ~1500 = ~2550
      expect(maxDelay).toBeGreaterThan(2500);
      expect(maxDelay).toBeLessThanOrEqual(2550);
      
      mockRandom.mockRestore();
    });
  });

  describe('shouldShowThinking', () => {
    it('returns boolean value', () => {
      const result = shouldShowThinking(5);
      expect(typeof result).toBe('boolean');
    });

    it('returns true when random is below threshold for early moves', () => {
      const mockRandom = vi.spyOn(Math, 'random').mockReturnValue(0.2);
      
      // Early moves (0-15): 30% chance
      const result = shouldShowThinking(10);
      expect(result).toBe(true);
      
      mockRandom.mockRestore();
    });

    it('returns false when random is above threshold for early moves', () => {
      const mockRandom = vi.spyOn(Math, 'random').mockReturnValue(0.5);
      
      // Early moves (0-15): 30% chance
      const result = shouldShowThinking(10);
      expect(result).toBe(false);
      
      mockRandom.mockRestore();
    });

    it('returns true when random is below threshold for later moves', () => {
      const mockRandom = vi.spyOn(Math, 'random').mockReturnValue(0.5);
      
      // Later moves (16+): 70% chance
      const result = shouldShowThinking(20);
      expect(result).toBe(true);
      
      mockRandom.mockRestore();
    });

    it('returns false when random is above threshold for later moves', () => {
      const mockRandom = vi.spyOn(Math, 'random').mockReturnValue(0.8);
      
      // Later moves (16+): 70% chance
      const result = shouldShowThinking(20);
      expect(result).toBe(false);
      
      mockRandom.mockRestore();
    });

    it('uses 30% threshold for move 15 (boundary)', () => {
      const mockRandom = vi.spyOn(Math, 'random').mockReturnValue(0.35);
      
      const result = shouldShowThinking(15);
      expect(result).toBe(false); // 35% > 30%
      
      mockRandom.mockRestore();
    });

    it('uses 70% threshold for move 16 (boundary)', () => {
      const mockRandom = vi.spyOn(Math, 'random').mockReturnValue(0.35);
      
      const result = shouldShowThinking(16);
      expect(result).toBe(true); // 35% < 70%
      
      mockRandom.mockRestore();
    });

    it('handles move 0 correctly', () => {
      const mockRandom = vi.spyOn(Math, 'random').mockReturnValue(0.25);
      
      const result = shouldShowThinking(0);
      expect(result).toBe(true); // 25% < 30%
      
      mockRandom.mockRestore();
    });

    it('handles very high move numbers correctly', () => {
      const mockRandom = vi.spyOn(Math, 'random').mockReturnValue(0.5);
      
      const result = shouldShowThinking(100);
      expect(result).toBe(true); // 50% < 70%
      
      mockRandom.mockRestore();
    });
  });
});
