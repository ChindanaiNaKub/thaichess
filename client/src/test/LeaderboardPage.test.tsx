import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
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

function createWrapper() {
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
      <MemoryRouter>
        <QueryClientProvider client={queryClient}>
          <I18nProvider>{children}</I18nProvider>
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
          },
          {
            id: 'bob',
            display_name: 'Bob',
            rating: 1480,
            rated_games: 0,
            wins: 0,
            losses: 0,
            draws: 0,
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
    expect(within(aliceRow).getByText('12 games • 7-3-2 • 58%')).toBeInTheDocument();
  });
});
