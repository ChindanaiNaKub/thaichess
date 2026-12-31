import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ShareLinkButton from '../components/ShareLinkButton';

vi.mock('../lib/i18n', () => ({
  useTranslation: () => ({
    t: (key: string) => (key === 'common.share_link' ? 'Share' : key),
  }),
}));

const originalShare = navigator.share;

describe('ShareLinkButton', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    Object.defineProperty(navigator, 'share', { configurable: true, value: originalShare });
  });

  it('uses the native share sheet when available', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'share', { configurable: true, value: share });
    const open = vi.spyOn(window, 'open').mockImplementation(() => null);

    render(<ShareLinkButton url="/game/abc123" title="ThaiChess" text="Join me" />);
    fireEvent.click(screen.getByRole('button', { name: 'Share' }));

    expect(share).toHaveBeenCalledWith({
      url: 'http://localhost/game/abc123',
      title: 'ThaiChess',
      text: 'Join me',
    });
    expect(open).not.toHaveBeenCalled();
  });

  it('falls back to a LINE share link when native sharing is unavailable', () => {
    Object.defineProperty(navigator, 'share', { configurable: true, value: undefined });
    const open = vi.spyOn(window, 'open').mockImplementation(() => null);

    render(<ShareLinkButton url="/game/abc123" text="Join me" />);
    fireEvent.click(screen.getByRole('button', { name: 'Share' }));

    expect(open).toHaveBeenCalledTimes(1);
    const [target, , features] = open.mock.calls[0];
    expect(String(target)).toBe(
      `https://line.me/R/msg/text/?${encodeURIComponent('Join me http://localhost/game/abc123')}`,
    );
    expect(features).toContain('noopener');
  });
});
