import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { CountingState } from '@shared/types';
import CountingMovesLeftBadge from '../components/CountingMovesLeftBadge';
import { I18nProvider } from '../lib/i18n';

function countingState(overrides: Partial<CountingState>): CountingState {
  return {
    type: 'pieces_honor',
    active: true,
    countingColor: 'white',
    strongerColor: 'black',
    currentCount: 12,
    limit: 16,
    finalAttackPending: false,
    ...overrides,
  };
}

function renderBadge(counting: CountingState | null) {
  return render(
    <I18nProvider>
      <CountingMovesLeftBadge counting={counting} />
    </I18nProvider>,
  );
}

describe('CountingMovesLeftBadge', () => {
  it('shows the remaining Sak Mak moves', () => {
    renderBadge(countingState({}));
    const badge = screen.getByTestId('sak-mak-badge');
    expect(badge.textContent).toContain('Sak Mak');
    expect(badge.textContent).toContain('4');
  });

  it('shows the final attack label at the limit', () => {
    renderBadge(countingState({ currentCount: 16, finalAttackPending: true }));
    expect(screen.getByTestId('sak-mak-badge').textContent).toContain('final attack');
  });

  it('renders nothing when counting is not active', () => {
    renderBadge(countingState({ active: false }));
    expect(screen.queryByTestId('sak-mak-badge')).toBeNull();
    renderBadge(null);
    expect(screen.queryByTestId('sak-mak-badge')).toBeNull();
  });
});
