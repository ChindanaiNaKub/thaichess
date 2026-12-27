import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import MakrukStrategyGuidePage from '../components/MakrukStrategyGuidePage';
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
    <MemoryRouter initialEntries={['/makruk-strategy']}>
      <I18nProvider>{children}</I18nProvider>
    </MemoryRouter>
  );
}

describe('MakrukStrategyGuidePage', () => {
  beforeEach(() => {
    localStorage.setItem('thaichess-lang', 'en');
  });

  it('renders every strategy section with diagrams and the counting table', () => {
    render(<MakrukStrategyGuidePage />, { wrapper });

    expect(screen.getByRole('heading', { level: 1, name: /Makruk strategy/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Opening: build a formation' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Middlegame: cramp and convert' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Endgame: the counting clock' })).toBeInTheDocument();

    expect(screen.getByText('Ma yong khwa — ม้าโยงขวา')).toBeInTheDocument();
    expect(screen.getByText('Ma thiam — ม้าเทียม')).toBeInTheDocument();
    expect(screen.getByText('Ma sai — ม้าซ้าย')).toBeInTheDocument();
    expect(screen.getByText('Ma mangkorn — ม้ามังกร')).toBeInTheDocument();

    const limits = screen.getAllByRole('table')[0];
    expect(within(limits).getByText('One rook')).toBeInTheDocument();
    expect(within(limits).getAllByText('64')).toHaveLength(2);

    expect(screen.getByRole('link', { name: 'Play vs bot' })).toHaveAttribute('href', '/bot');
    expect(screen.getByRole('link', { name: 'Solve puzzles' })).toHaveAttribute('href', '/puzzles');
  });

  it('serves Thai copy when the language is Thai', () => {
    localStorage.setItem('thaichess-lang', 'th');
    render(<MakrukStrategyGuidePage />, { wrapper });

    expect(screen.getByRole('heading', { level: 1, name: /กลยุทธ์หมากรุกไทย/ })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'เปิดเกม: สร้างรูปหมาก' })).toBeInTheDocument();
    expect(screen.getByText('ม้าโยงขวา')).toBeInTheDocument();
  });
});
