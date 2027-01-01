import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ShareLinkButton from '../components/ShareLinkButton';
import { ToastProvider } from '../lib/toast';

vi.mock('../lib/i18n', () => ({
  useTranslation: () => ({
    t: (key: string) => (key === 'common.share_link' ? 'Share' : key),
  }),
}));

const originalShare = navigator.share;

function renderButton(ui: React.ReactElement) {
  return render(<ToastProvider>{ui}</ToastProvider>);
}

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
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });

    renderButton(<ShareLinkButton url="/game/abc123" title="ThaiChess" text="Join me" />);
    fireEvent.click(screen.getByRole('button', { name: 'Share' }));

    expect(share).toHaveBeenCalledWith({
      url: 'http://localhost/game/abc123',
      title: 'ThaiChess',
      text: 'Join me',
    });
    expect(writeText).not.toHaveBeenCalled();
  });

  it('copies the link and shows a toast when native sharing is unavailable', async () => {
    Object.defineProperty(navigator, 'share', { configurable: true, value: undefined });
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });

    renderButton(<ShareLinkButton url="/game/abc123" />);
    fireEvent.click(screen.getByRole('button', { name: 'Share' }));

    expect(writeText).toHaveBeenCalledWith('http://localhost/game/abc123');
    expect(await screen.findByText('common.link_copied')).toBeInTheDocument();
  });
});
