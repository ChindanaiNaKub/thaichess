import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CelebrationProvider, useCelebration } from '../lib/celebration';
import { I18nProvider } from '../lib/i18n';
import { preloadDetectedTranslations } from '../lib/i18nRuntime';

function Trigger() {
  const { celebrate } = useCelebration();
  return (
    <button type="button" onClick={() => celebrate('puzzle')}>win-now</button>
  );
}

describe('CelebrationProvider', () => {
  beforeEach(async () => {
    vi.useFakeTimers();
    localStorage.clear();
    localStorage.setItem('thaichess-lang', 'en');
    await preloadDetectedTranslations();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows one toast per celebration and auto-dismisses it', () => {
    render(
      <I18nProvider>
        <CelebrationProvider>
          <Trigger />
        </CelebrationProvider>
      </I18nProvider>,
    );

    expect(screen.queryByTestId('celebration-toast')).toBeNull();
    fireEvent.click(screen.getByText('win-now'));
    const toast = screen.getByTestId('celebration-toast');
    expect(toast).toHaveTextContent('Puzzle solved!');

    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(screen.queryByTestId('celebration-toast')).toBeNull();
  });

  it('does not throw without a provider', () => {
    render(<Trigger />);
    fireEvent.click(screen.getByText('win-now'));
    expect(screen.queryByTestId('celebration-toast')).toBeNull();
  });
});
