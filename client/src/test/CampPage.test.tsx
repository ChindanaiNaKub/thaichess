import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import CampPage from '../components/CampPage';
import { I18nProvider } from '../lib/i18n';
import { preloadDetectedTranslations } from '../lib/i18nRuntime';
import type { CampStateResponse } from '../queries/camp';

const campState = vi.hoisted(() => ({
  current: null as CampStateResponse | null,
}));

vi.mock('../queries/camp', () => ({
  useCampQuery: () => ({ data: campState.current, isLoading: false, isError: false }),
  useSaveCampMutation: () => ({ mutate: vi.fn(), isPending: false, variables: undefined }),
  useCampBoutMutation: () => ({ mutate: vi.fn(), isPending: false, variables: undefined }),
}));

vi.mock('../components/Header', () => ({
  default: () => <header data-testid="header" />,
}));

vi.mock('../components/Board', () => ({
  default: () => <div data-testid="board" />,
}));

function renderPage() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <MemoryRouter>
      <QueryClientProvider client={queryClient}>
        <I18nProvider>
          <CampPage />
        </I18nProvider>
      </QueryClientProvider>
    </MemoryRouter>,
  );
}

const opponents = [
  { botId: 'mae-mali', level: 2, name: 'Mae Mali', rating: 560, label: 'Beginner' },
  { botId: 'phra-suman', level: 4, name: 'Panya Suman', rating: 980, label: 'Casual' },
];

describe('CampPage', () => {
  beforeEach(async () => {
    window.localStorage.setItem('thaichess-lang', 'en');
    await preloadDetectedTranslations();
    campState.current = null;
  });

  it('shows the camp founding form when the player has no camp yet', () => {
    campState.current = { camp: null, opponents, bouts: [] };

    renderPage();

    expect(screen.getByLabelText('Camp name')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Mat/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Found camp/i })).toBeInTheDocument();
  });

  it('shows camp status, sparring partners and the latest match report', () => {
    campState.current = {
      camp: {
        id: 'camp-1',
        name: 'Golden Elephant',
        archetype: 'mat',
        style: { aggression: 1.5, caution: 0.45, trickiness: 0.9 },
        rating: 766,
        level: 3,
        wins: 1,
        losses: 0,
        draws: 0,
        createdAt: 1,
        updatedAt: 1,
      },
      opponents,
      bouts: [{
        id: 'bout-1',
        gameId: 'game-1',
        opponentBotId: 'mae-mali',
        opponentName: 'Mae Mali',
        opponentLevel: 2,
        opponentRating: 560,
        campSide: 'white',
        outcome: 'win',
        ratingBefore: 760,
        ratingAfter: 766,
        report: {
          campSide: 'white',
          outcome: 'win',
          resultReason: 'checkmate',
          moveCount: 42,
          campStats: { captures: 4, checks: 3, maxMaterialLead: 320 },
          opponentStats: { captures: 2, checks: 1, maxMaterialLead: 80 },
          turningPoint: { ply: 34, side: 'camp', capturedType: 'N', move: { from: { row: 0, col: 0 }, to: { row: 0, col: 1 } } },
          moves: [],
        },
        createdAt: 2,
      }],
    };

    renderPage();

    expect(screen.getAllByText('Golden Elephant').length).toBeGreaterThan(0);
    expect(screen.getByText('Match report')).toBeInTheDocument();
    expect(screen.getByText(/Move 34: Golden Elephant landed the decisive capture/)).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Spar' })).toHaveLength(2);
    expect(screen.getAllByText('Mae Mali').length).toBeGreaterThan(0);
  });
});
