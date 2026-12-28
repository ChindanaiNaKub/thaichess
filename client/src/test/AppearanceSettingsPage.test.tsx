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
    await preloadDetectedTranslations();
  });

  it('groups board themes into Makruk-friendly categories with real piece previews', () => {
    renderPage();

    expect(screen.getByRole('heading', { name: 'Classic' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Soft' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Dark Mode' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Elegant' })).toBeInTheDocument();
    expect(screen.getAllByTestId(/piece-svg-/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/contrast checked/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/old vs makruk/i)).toBeInTheDocument();
    expect(screen.getAllByText(/single-surface makruk/i).length).toBeGreaterThan(0);
  });

  it('persists board and piece color theme selections immediately', async () => {
    renderPage();

    fireEvent.click(screen.getByRole('button', { name: /dark wood/i }));
    fireEvent.click(screen.getByRole('button', { name: /pieces/i }));
    fireEvent.click(screen.getByRole('button', { name: /papercut storybook/i }));

    await waitFor(() => {
      expect(localStorage.getItem('thaichess-board-theme')).toBe('dark-wood');
      expect(localStorage.getItem('thaichess-piece-theme')).toBe('jade-bone');
    }, { timeout: 10000 });

    expect(screen.getAllByText('Dark Wood').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Papercut Storybook').length).toBeGreaterThan(0);
  }, 10000);

  it('switches the site background theme, including a custom color, and persists it', async () => {
    renderPage();

    fireEvent.click(screen.getByRole('button', { name: /background/i }));
    fireEvent.click(screen.getByRole('button', { name: /mint/i }));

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
  });
});
