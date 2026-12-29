import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import BoardImageImportModal from '../components/BoardImageImportModal';
import { I18nProvider } from '../lib/i18n';

vi.mock('../components/PieceSVG', () => ({
  default: ({ type, color }: { type: string; color: string }) => (
    <span data-testid={`piece-${type}-${color}`} />
  ),
}));

describe('BoardImageImportModal', () => {
  it('opens on the image chooser and closes with Escape', async () => {
    const onClose = vi.fn();
    render(
      <I18nProvider>
        <BoardImageImportModal onClose={onClose} onApply={vi.fn()} />
      </I18nProvider>,
    );

    expect(await screen.findByRole('dialog', { name: 'Import position from image' })).toBeInTheDocument();
    expect(screen.getByLabelText('Choose image')).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('closes from the header close button', async () => {
    const onClose = vi.fn();
    render(
      <I18nProvider>
        <BoardImageImportModal onClose={onClose} onApply={vi.fn()} />
      </I18nProvider>,
    );

    fireEvent.click(await screen.findByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
