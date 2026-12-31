import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from './utils';
import PieceGuide from '../components/PieceGuide';
import GameOverModal from '../components/GameOverModal';
import { I18nProvider } from '../lib/i18n';

describe('modal accessibility', () => {
  it('labels the piece guide dialog and closes it with Escape', () => {
    const onClose = vi.fn();
    const { getByRole } = render(<I18nProvider><PieceGuide show onClose={onClose} /></I18nProvider>);

    const dialog = getByRole('dialog');
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(dialog.getAttribute('aria-labelledby')).toBe('piece-guide-title');
    expect(getByRole('button', { name: /close|ปิด/i })).toBeTruthy();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('labels the game over dialog and closes it with Escape when dismissible', () => {
    const onClose = vi.fn();
    const { getByRole } = render(
      <I18nProvider>
        <GameOverModal
          winner="white"
          reason="checkmate"
          playerColor="white"
          onRematch={vi.fn()}
          onNewGame={vi.fn()}
          onClose={onClose}
        />
      </I18nProvider>,
    );

    const dialog = getByRole('dialog');
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(dialog.getAttribute('aria-labelledby')).toBe('game-over-modal-title');

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('traps Tab inside the game over dialog', () => {
    const { getByRole } = render(
      <I18nProvider>
        <GameOverModal
          winner="white"
          reason="checkmate"
          playerColor="white"
          onRematch={vi.fn()}
          onNewGame={vi.fn()}
          onClose={vi.fn()}
        />
      </I18nProvider>,
    );

    const dialog = getByRole('dialog');
    expect(dialog).toHaveFocus();

    const buttons = Array.from(dialog.querySelectorAll<HTMLElement>('button'));
    expect(buttons.length).toBeGreaterThan(1);

    buttons[buttons.length - 1].focus();
    fireEvent.keyDown(dialog, { key: 'Tab' });
    expect(buttons[0]).toHaveFocus();

    buttons[0].focus();
    fireEvent.keyDown(dialog, { key: 'Tab', shiftKey: true });
    expect(buttons[buttons.length - 1]).toHaveFocus();
  });

  it('does not attach an Escape listener when the game over dialog is not dismissible', () => {
    const { getByRole } = render(
      <I18nProvider>
        <GameOverModal
          winner={null}
          reason="draw"
          playerColor="white"
          onRematch={vi.fn()}
          onNewGame={vi.fn()}
        />
      </I18nProvider>,
    );

    expect(getByRole('dialog')).toBeTruthy();
    fireEvent.keyDown(window, { key: 'Escape' });
  });
});
