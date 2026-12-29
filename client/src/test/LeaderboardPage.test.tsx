import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import LeaderboardPage from '../components/LeaderboardPage';
import { I18nProvider } from '../lib/i18n';
import { preloadDetectedTranslations } from '../lib/i18nRuntime';

const { fetchMock } = vi.hoisted(() => ({
  fetchMock: vi.fn(),
}));

vi.mock('../lib/auth', () => ({
  useAuth: () => ({ user: null }),
}));

vi.mock('../components/Header', () => ({
  default: () => <div data-testid="header" />,
}));

function LocationProbe() {
  const location = useLocation();
  return <div data-testid="location">{location.pathname}{location.search}</div>;
}

function createWrapper(initialEntries: string[] = ['/']) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: Infinity,
      },
    },
  });

  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <MemoryRouter initialEntries={initialEntries}>
        <QueryClientProvider client={queryClient}>
          <I18nProvider>{children}<LocationProbe /></I18nProvider>
        </QueryClientProvider>
      </MemoryRouter>
    );
  };
}

describe('LeaderboardPage', () => {
  beforeEach(async () => {
    await preloadDetectedTranslations();
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  it('renders a semantic table with column headers and player rows', async () => {
    const now = Math.floor(Date.now() / 1000);
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({
        players: [
          {
            id: 'alice',
            display_name: 'Alice',
            rating: 1512,
            rated_games: 12,
            wins: 7,
            losses: 3,
            draws: 2,
            provisional: false,
            last_played_at: now - 3600,
            recent_games: 4,
          },
          {
            id: 'bob',
            display_name: 'Bob',
            rating: 1480,
            rated_games: 2,
            wins: 1,
            losses: 1,
            draws: 0,
            provisional: true,
            last_played_at: null,
            recent_games: 0,
          },
        ],
        active_players: [
          {
            id: 'alice',
            display_name: 'Alice',
            rating: 1512,
            rated_games: 12,
            wins: 7,
            losses: 3,
            draws: 2,
            provisional: false,
            last_played_at: now - 3600,
            recent_games: 4,
          },
        ],
        total: 2,
      }),
    });

    const Wrapper = createWrapper();
    render(<LeaderboardPage />, { wrapper: Wrapper });

    expect(await screen.findByRole('table', { name: 'Leaderboard' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Rank' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Player' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Rating' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Games' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Record' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Win Rate' })).toBeInTheDocument();

    const rows = screen.getAllByRole('row');
    expect(rows).toHaveLength(3);

    const aliceRow = rows[1];
    expect(within(aliceRow).getByRole('rowheader', { name: '1' })).toBeInTheDocument();
    expect(within(aliceRow).getByText('Alice')).toBeInTheDocument();
    expect(within(aliceRow).getByText('1512')).toBeInTheDocument();
    expect(within(aliceRow).getByText('12')).toBeInTheDocument();
    expect(within(aliceRow).getByText('7-3-2')).toBeInTheDocument();
    expect(within(aliceRow).getByText('58%')).toBeInTheDocument();
    expect(within(aliceRow).getByRole('link', { name: 'Alice' })).toHaveAttribute('href', '/player/alice');
    expect(within(aliceRow).getByText('12 games • 7-3-2 • 58%')).toBeInTheDocument();
    expect(within(aliceRow).getByText('Last played 1h ago')).toBeInTheDocument();
    expect(within(aliceRow).queryByTitle('Provisional: fewer than 5 rated games')).not.toBeInTheDocument();

    const bobRow = rows[2];
    expect(within(bobRow).getByTitle('Provisional: fewer than 5 rated games')).toHaveTextContent('?');
    expect(within(bobRow).getByRole('img', { name: 'Provisional: fewer than 5 rated games' })).toBeInTheDocument();
    expect(within(bobRow).queryByText(/Last played/)).not.toBeInTheDocument();
    expect(screen.getByText('? marks provisional ratings with fewer than 5 rated games.')).toBeInTheDocument();

    const activeSection = screen.getByRole('region', { name: 'Active players' });
    expect(within(activeSection).getByText('Alice')).toBeInTheDocument();
    expect(within(activeSection).getByText('4 recent games')).toBeInTheDocument();
    expect(within(activeSection).getByText('Last played 1h ago')).toBeInTheDocument();

    expect(fetchMock).toHaveBeenCalledWith('/api/leaderboard?limit=50&page=0');
    expect(screen.queryByRole('button', { name: 'Next page of leaderboard' })).not.toBeInTheDocument();
  });

  it('shows the active players empty state when nobody played recently', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({
        players: [
          {
            id: 'veteran',
            display_name: 'Veteran',
            rating: 1490,
            rated_games: 15,
            wins: 8,
            losses: 5,
            draws: 2,
            provisional: false,
            last_played_at: null,
            recent_games: 0,
          },
        ],
        active_players: [],
        total: 1,
      }),
    });

    const Wrapper = createWrapper();
    render(<LeaderboardPage />, { wrapper: Wrapper });

    expect(await screen.findByText('Veteran')).toBeInTheDocument();
    const activeSection = screen.getByRole('region', { name: 'Active players' });
    expect(within(activeSection).getByText('No rated quick-play games in the last 30 days.')).toBeInTheDocument();
  });

  it('paginates with rank offsets and disabled controls at the ends', async () => {
    fetchMock.mockImplementation(async (url: string) => {
      const page = new URL(url, 'http://localhost').searchParams.get('page');
      if (page === '0') {
        return {
          ok: true,
          json: async () => ({
            players: [
              {
                id: 'player-1',
                display_name: 'First Player',
                rating: 1600,
                rated_games: 20,
                wins: 12,
                losses: 5,
                draws: 3,
                provisional: false,
                last_played_at: null,
                recent_games: 0,
              },
            ],
            active_players: [],
            total: 51,
            page: 0,
            limit: 50,
          }),
        };
      }

      return {
        ok: true,
        json: async () => ({
          players: [
            {
              id: 'player-51',
              display_name: 'Last Player',
              rating: 1400,
              rated_games: 9,
              wins: 4,
              losses: 3,
              draws: 2,
              provisional: false,
              last_played_at: null,
              recent_games: 0,
            },
          ],
          active_players: [],
          total: 51,
          page: 1,
          limit: 50,
        }),
      };
    });

    const Wrapper = createWrapper();
    render(<LeaderboardPage />, { wrapper: Wrapper });

    expect(await screen.findByText('First Player')).toBeInTheDocument();
    expect(screen.getByText('Page 1 of 2')).toBeInTheDocument();
    const prevButton = screen.getByRole('button', { name: 'Previous page of leaderboard' });
    const nextButton = screen.getByRole('button', { name: 'Next page of leaderboard' });
    expect(prevButton).toBeDisabled();
    expect(nextButton).toBeEnabled();

    fireEvent.click(nextButton);

    expect(await screen.findByText('Last Player')).toBeInTheDocument();
    await waitFor(() => {
      expect(fetchMock).toHaveBeenLastCalledWith('/api/leaderboard?limit=50&page=1');
    });
    expect(screen.getByText('Page 2 of 2')).toBeInTheDocument();
    const rows = screen.getAllByRole('row');
    expect(within(rows[1]).getByRole('rowheader', { name: '51' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Previous page of leaderboard' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Next page of leaderboard' })).toBeDisabled();
  });


  it('applies the pace query parameter from the URL', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({ players: [], active_players: [], total: 0 }),
    });

    const Wrapper = createWrapper(['/?pace=blitz']);
    render(<LeaderboardPage />, { wrapper: Wrapper });

    expect(await screen.findByRole('button', { name: 'Blitz' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'false');
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith('/api/leaderboard?limit=50&page=0&pace=blitz');
    });
    expect(screen.getByText('No rated Blitz games yet')).toBeInTheDocument();
  });

  it('updates the pace tab and URL, and resets pagination when switching pace', async () => {
    fetchMock.mockImplementation(async (url: string) => {
      const params = new URL(url, 'http://localhost').searchParams;
      const page = params.get('page');
      return {
        ok: true,
        json: async () => ({
          players: [
            {
              id: `player-${params.get('pace') ?? 'all'}-${page}`,
              display_name: `Player ${params.get('pace') ?? 'all'} ${page}`,
              rating: 1500,
              rated_games: 10,
              wins: 6,
              losses: 2,
              draws: 2,
              provisional: false,
              last_played_at: null,
              recent_games: 0,
            },
          ],
          active_players: [],
          total: 51,
          page: Number(page),
          limit: 50,
        }),
      };
    });

    const Wrapper = createWrapper(['/?pace=blitz']);
    render(<LeaderboardPage />, { wrapper: Wrapper });

    expect(await screen.findByText('Player blitz 0')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Next page of leaderboard' }));
    expect(await screen.findByText('Player blitz 1')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Rapid' }));

    expect(await screen.findByText('Player rapid 0')).toBeInTheDocument();
    expect(screen.getByTestId('location')).toHaveTextContent('/?pace=rapid');
    expect(screen.getByRole('button', { name: 'Rapid' })).toHaveAttribute('aria-pressed', 'true');
    await waitFor(() => {
      expect(fetchMock).toHaveBeenLastCalledWith('/api/leaderboard?limit=50&page=0&pace=rapid');
    });

    fireEvent.click(screen.getByRole('button', { name: 'All' }));

    expect(await screen.findByText('Player all 0')).toBeInTheDocument();
    expect(screen.getByTestId('location')).toHaveTextContent('/');
    expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true');
    await waitFor(() => {
      expect(fetchMock).toHaveBeenLastCalledWith('/api/leaderboard?limit=50&page=0');
    });
  });
});
