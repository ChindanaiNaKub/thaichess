import { render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import SiteBackdrop from '../components/SiteBackdrop';
import { PieceStyleProvider } from '../lib/pieceStyle';
import { applySiteTheme } from '../themes/siteTheme';

vi.mock('../components/PieceSVG', () => ({
  default: ({ type }: { type: string }) => <span data-testid={`backdrop-piece-${type}`} />,
}));

describe('SiteBackdrop', () => {
  beforeEach(() => {
    localStorage.clear();
    delete document.documentElement.dataset.siteBackdrop;
  });

  afterEach(() => {
    applySiteTheme({ id: 'cloth', customColor: '#ffffff' });
  });

  it('renders drifting pieces and flags the document so page shells turn transparent', async () => {
    localStorage.setItem('thaichess-site-theme', JSON.stringify({ id: 'mint', backdropEffect: 'pieces' }));

    render(
      <PieceStyleProvider>
        <SiteBackdrop />
      </PieceStyleProvider>,
    );

    await waitFor(() => expect(document.documentElement.dataset.siteBackdrop).toBe('true'));
    expect(document.querySelector('.site-backdrop')).not.toBeNull();
    expect(document.querySelectorAll('.site-backdrop-piece').length).toBeGreaterThan(3);
  });

  it('stays out of the page when no backdrop is selected', () => {
    render(
      <PieceStyleProvider>
        <SiteBackdrop />
      </PieceStyleProvider>,
    );

    expect(document.querySelector('.site-backdrop')).toBeNull();
    expect(document.documentElement.dataset.siteBackdrop).toBeUndefined();
  });
});
