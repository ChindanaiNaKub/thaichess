import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import KramnikMakrukPage from '../components/KramnikMakrukPage';
import { I18nProvider } from '../lib/i18n';

vi.mock('../components/Header', () => ({
  default: ({ subtitle }: { subtitle?: string }) => <div data-testid="header">{subtitle}</div>,
}));

vi.mock('../components/Footer', () => ({
  default: () => <div data-testid="footer" />,
}));

vi.mock('../components/PieceSVG', () => ({
  default: ({ type }: { type: string }) => <span data-testid={`piece-${type}`} />,
}));

function wrapper({ children }: { children: ReactNode }) {
  return (
    <MemoryRouter initialEntries={['/kramnik-plays-makruk']}>
      <I18nProvider>{children}</I18nProvider>
    </MemoryRouter>
  );
}

describe('KramnikMakrukPage', () => {
  beforeEach(() => {
    localStorage.setItem('thaichess-lang', 'en');
  });

  it('renders the story, diagrams, and study links', () => {
    render(<KramnikMakrukPage />, { wrapper });

    expect(screen.getByRole('heading', { level: 1, name: 'Kramnik plays Makruk' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'The “wrong movie” moment' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'A board full of pieces and no moves' })).toBeInTheDocument();
    expect(screen.getAllByText(/Dr\. René Gralla/).length).toBeGreaterThan(0);

    const gameLinks = screen.getAllByRole('link', { name: /Open the .* study/ });
    expect(gameLinks).toHaveLength(2);
    gameLinks.forEach((link) => {
      expect(link.getAttribute('href')).toMatch(/^\/study\/c8c48927-fda8-40cf-a5f7-028965bfd780\//);
    });

    expect(screen.getAllByTestId(/^piece-/).length).toBeGreaterThan(20);
  });

  it('serves Thai copy when the language is Thai', () => {
    localStorage.setItem('thaichess-lang', 'th');
    render(<KramnikMakrukPage />, { wrapper });

    expect(screen.getByRole('heading', { level: 1, name: 'ครามนิกเล่นหมากรุกไทย' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'ช่วง “หนังผิดเรื่อง”' })).toBeInTheDocument();
  });
});
