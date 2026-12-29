import { describe, expect, it } from 'vitest';
import {
  formatTimeAgo,
  formatTimeControl,
  formatWholeMinuteTimeControl,
  getGameModeLabel,
  getPlayerOutcome,
  getPlayerOutcomeLabel,
  getResultReasonLabel,
  getResultScore,
  getSideLabel,
} from '../lib/gamePresentation';

const t = (key: string, params?: Record<string, string | number>) =>
  params ? `${key}:${Object.values(params).join(',')}` : key;

describe('gamePresentation', () => {
  it('formats time controls', () => {
    expect(formatTimeControl(300, 0)).toBe('5+0');
    expect(formatTimeControl(90, 2)).toBe('1.5+2');
    expect(formatWholeMinuteTimeControl(125, 3)).toBe('2+3');
    expect(formatWholeMinuteTimeControl(60, 0)).toBe('1+0');
  });

  it('formats relative timestamps and falls back to dates', () => {
    const nowSeconds = Math.floor(Date.now() / 1000);
    expect(formatTimeAgo(nowSeconds, t, 'en')).toBe('time.just_now');
    expect(formatTimeAgo(nowSeconds - 120, t, 'en')).toBe('time.min_ago:2');
    expect(formatTimeAgo(nowSeconds - 7200, t, 'en')).toBe('time.hour_ago:2');
    expect(formatTimeAgo(nowSeconds - 172800, t, 'en')).toBe('time.day_ago:2');
  });

  it('maps results and outcomes to labels', () => {
    expect(getResultScore('white')).toBe('1-0');
    expect(getResultScore('black')).toBe('0-1');
    expect(getResultScore(null)).toBe('1/2-1/2');
    expect(getPlayerOutcome('white', 'black')).toBe('loss');
    expect(getPlayerOutcomeLabel(null, 'white', t)).toBe('sharecard.result_draw');
    expect(getResultReasonLabel('checkmate', t)).toBe('gameover.by_checkmate');
    expect(getResultReasonLabel('unknown-reason', t)).toBeNull();
    expect(getGameModeLabel('quick_play', true, t)).toContain('quick.title');
    expect(getSideLabel('white', t)).toContain('sharecard.played_as');
  });
});
