import { render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import PlayerProfilePage from '../components/PlayerProfilePage';
import { I18nProvider } from '../lib/i18n';
import { preloadDetectedTranslations } from '../lib/i18nRuntime';

const { fetchMock } = vi.hoisted(() => ({
  fetchMock: vi.fn(),
}));

vi.mock('../components/Header', () => ({
  default: () => <div data-testid="header" />,
}));

vi.mock('../components/Footer', () => ({
  default: () => <div data-testid="footer" />,
}));

function createWrapper(path = '/player/alice') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  });

  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <MemoryRouter initialEntries={[path]}>
        <QueryClientProvider client={queryClient}>
          <I18nProvider>
            <Routes>
              <Route path="/player/:id" element={children} />
            </Routes>
          </I18nProvider>
        </QueryClientProvider>
      </MemoryRouter>
    );
  };
}

describe('PlayerProfilePage', () => {
  beforeEach(async () => {
    await preloadDetectedTranslations();
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  it('renders public stats and links recent games to analysis', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        id: 'alice',
        display_name: 'Alice',
        rating: 1512,
        rated_games: 12,
        wins: 7,
        losses: 3,
        draws: 2,
        created_at: 1767225600,
        recent_games: [
          {
            id: 'game-123',
            white_name: 'Alice',
            black_name: 'Bob',
            white_user_id: 'alice',
            black_user_id: 'bob',
            result: 'white',
            result_reason: 'checkmate',
            rated: 1,
            game_mode: 'quick_play',
            time_control_initial: 300,
            time_control_increment: 0,
            move_count: 22,
            finished_at: 1767225600,
          },
        ],
      }),
    });

    const Wrapper = createWrapper();
    render(<PlayerProfilePage />, { wrapper: Wrapper });

    expect(await screen.findByRole('heading', { name: 'Alice' })).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith('/api/players/alice');
    expect(screen.getByText('12')).toBeInTheDocument();
    expect(screen.getByText('7-3-2')).toBeInTheDocument();
    expect(screen.getByText('58%')).toBeInTheDocument();
    const recentSection = screen.getByRole('region', { name: 'Recent games' });
    expect(within(recentSection).getByRole('link', { name: 'Analyze' })).toHaveAttribute('href', '/analysis/game-123');
  });

  it('shows a localized 404 state for an unknown player', async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 404,
      json: async () => ({ error: 'Player not found' }),
    });

    const Wrapper = createWrapper('/player/missing');
    render(<PlayerProfilePage />, { wrapper: Wrapper });

    expect(await screen.findByRole('heading', { name: 'Player not found' })).toBeInTheDocument();
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith('/api/players/missing');
    });
    expect(screen.getByRole('link', { name: 'Back to leaderboard' })).toHaveAttribute('href', '/leaderboard');
  });
});
