import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import GameScreenLayout from '../components/GameScreenLayout';
import { I18nProvider } from '../lib/i18n';
import { preloadDetectedTranslations } from '../lib/i18nRuntime';

describe('GameScreenLayout status row', () => {
  beforeEach(async () => {
    await preloadDetectedTranslations();
  });

  it('keeps status, check, and move count on one non-wrapping lane without pill chips', () => {
    render(
      <I18nProvider>
        <GameScreenLayout
          topPanel={<div>top</div>}
          board={<div>board</div>}
          bottomPanel={<div>bottom</div>}
          sidePanel={<div>side</div>}
          statusText="White to move"
          moveCount={12}
          showCheckBadge
          toolbar={<button type="button">Cancel premove</button>}
        />
      </I18nProvider>,
    );

    const row = screen.getByTestId('game-status-row');
    expect(row).toContainElement(screen.getByText('White to move'));
    expect(row).toContainElement(screen.getByText('Check on board'));
    expect(row).toContainElement(screen.getByTestId('game-move-count'));
    expect(screen.getByTestId('game-move-count')).toHaveTextContent(/Moves\s+12/);
    expect(screen.getByRole('button', { name: 'Cancel premove' })).toBeInTheDocument();
  });

  it('surfaces Piece Guide in the status lane when statusHelp is provided', () => {
    render(
      <I18nProvider>
        <GameScreenLayout
          topPanel={<div>top</div>}
          board={<div>board</div>}
          bottomPanel={<div>bottom</div>}
          sidePanel={<div>side</div>}
          statusText="White to move"
          moveCount={2}
          showCheckBadge
          statusHelp={<button type="button" data-testid="piece-guide-status-help">Piece Guide</button>}
        />
      </I18nProvider>,
    );

    const row = screen.getByTestId('game-status-row');
    expect(row).toContainElement(screen.getByTestId('piece-guide-status-help'));
    expect(screen.getByText('Check on board')).toBeInTheDocument();
  });
});
