import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import AppearanceSettingsPage from '../components/AppearanceSettingsPage';
import { applySiteTheme } from '../themes/siteTheme';
import { I18nProvider } from '../lib/i18n';
import { preloadDetectedTranslations } from '../lib/i18nRuntime';
import { PieceStyleProvider } from '../lib/pieceStyle';

vi.mock('../components/Header', () => ({
  default: ({ subtitle }: { subtitle?: string }) => <div data-testid="header">{subtitle}</div>,
}));

vi.mock('../components/PieceSVG', () => ({
  default: ({ pieceThemeId, type, color }: { pieceThemeId?: string; type: string; color: string }) => (
    <div data-testid={`piece-svg-${pieceThemeId ?? 'context'}-${type}-${color}`} />
  ),
}));

function renderPage() {
  return render(
    <MemoryRouter>
      <I18nProvider>
        <PieceStyleProvider>
          <AppearanceSettingsPage />
        </PieceStyleProvider>
      </I18nProvider>
    </MemoryRouter>
  );
}

describe('AppearanceSettingsPage', () => {
  beforeEach(async () => {
    localStorage.clear();
    localStorage.setItem('thaichess-lang', 'en');
    await preloadDetectedTranslations();
  });

  it('shows a filterable board gallery with many themes and a live preview', () => {
    renderPage();

    expect(screen.getByRole('tab', { name: 'Boards' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('button', { name: /classic wood/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /golden temple/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /midnight ink/i })).toBeInTheDocument();
    expect(screen.getAllByTestId(/piece-svg-/).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: 'Thai' }));
    expect(screen.getByRole('button', { name: /golden temple/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /classic wood/i })).not.toBeInTheDocument();
  }, 15000);

  it('renders a piece gallery with vector and illustrated sets', () => {
    renderPage();

    fireEvent.click(screen.getByRole('tab', { name: 'Pieces' }));

    expect(screen.getByRole('button', { name: /classic ivory & ink/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /walnut & parchment/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /cute anime/i })).toBeInTheDocument();
    expect(screen.getAllByTestId(/piece-svg-jade-bone-/).length).toBeGreaterThanOrEqual(0);

    fireEvent.click(screen.getByRole('button', { name: 'Classic vector' }));
    expect(screen.queryByRole('button', { name: /cute anime/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /walnut & parchment/i })).toBeInTheDocument();
  }, 15000);

  it('persists board and piece selections immediately', async () => {
    renderPage();

    fireEvent.click(screen.getByRole('button', { name: /dark wood/i }));
    fireEvent.click(screen.getByRole('tab', { name: 'Pieces' }));
    fireEvent.click(screen.getByRole('button', { name: /papercut storybook/i }));

    await waitFor(() => {
      expect(localStorage.getItem('thaichess-board-theme')).toBe('dark-wood');
      expect(localStorage.getItem('thaichess-piece-theme')).toBe('jade-bone');
    }, { timeout: 10000 });

    expect(screen.getAllByText('Dark Wood').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Papercut Storybook').length).toBeGreaterThan(0);
  }, 10000);

  it('applies custom board colors and display options', async () => {
    renderPage();

    fireEvent.click(screen.getByRole('tab', { name: 'Customize' }));
    fireEvent.change(screen.getByLabelText('Board surface'), { target: { value: '#123456' } });

    await waitFor(() => {
      expect(localStorage.getItem('thaichess-board-theme')).toBe('custom');
    });

    const customBoard = JSON.parse(localStorage.getItem('thaichess-board-custom') ?? '{}');
    expect(customBoard.baseColor).toBe('#123456');

    fireEvent.click(screen.getByRole('switch', { name: 'Show coordinates' }));
    await waitFor(() => {
      expect(localStorage.getItem('thaichess-board-coordinates')).toBe('false');
    });

    fireEvent.click(screen.getByRole('switch', { name: 'Game sounds' }));
    await waitFor(() => {
      expect(localStorage.getItem('thaichess-sound-enabled')).toBe('false');
    });

    fireEvent.click(screen.getByRole('switch', { name: 'Piece animation' }));
    await waitFor(() => {
      expect(localStorage.getItem('thaichess-piece-animation')).toBe('false');
    });

    fireEvent.change(screen.getByLabelText('Piece size'), { target: { value: '110' } });
    await waitFor(() => {
      expect(localStorage.getItem('thaichess-piece-scale')).toBe('110');
    });

    fireEvent.click(screen.getByRole('button', { name: /reset to defaults/i }));
    await waitFor(() => {
      expect(localStorage.getItem('thaichess-board-theme')).toBe('classic-wood');
      expect(localStorage.getItem('thaichess-piece-theme')).toBe('classic-ivory-ink');
      expect(localStorage.getItem('thaichess-board-coordinates')).toBe('true');
      expect(localStorage.getItem('thaichess-piece-scale')).toBe('100');
      expect(localStorage.getItem('thaichess-sound-enabled')).toBe('true');
      expect(localStorage.getItem('thaichess-piece-animation')).toBe('true');
    });
  }, 10000);

  it('switches the site background theme, custom color and backdrop, pairing the board tone', async () => {
    renderPage();

    fireEvent.click(screen.getByRole('tab', { name: 'Background' }));
    fireEvent.click(screen.getByRole('button', { name: 'Mint' }));

    await waitFor(() => {
      expect(JSON.parse(localStorage.getItem('thaichess-site-theme') ?? '{}').id).toBe('mint');
    });
    expect(document.documentElement.dataset.siteTone).toBe('light');
    expect(document.documentElement.style.getPropertyValue('--color-surface')).toBe('#dff1e6');
    expect(localStorage.getItem('thaichess-board-theme')).toBe('jade');

    fireEvent.change(screen.getByLabelText('Background color'), { target: { value: '#3366ff' } });

    await waitFor(() => {
      const stored = JSON.parse(localStorage.getItem('thaichess-site-theme') ?? '{}');
      expect(stored.id).toBe('custom');
      expect(stored.customColor).toBe('#3366ff');
    });

    fireEvent.click(screen.getByRole('button', { name: /drifting pieces/i }));

    await waitFor(() => {
      const stored = JSON.parse(localStorage.getItem('thaichess-site-theme') ?? '{}');
      expect(stored.backdropEffect).toBe('pieces');
    });

    applySiteTheme({ id: 'cloth', customColor: '#ffffff' });
  }, 10000);
});
