import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CountingState } from '@shared/types';
import BoardActionCaption from '../components/BoardActionCaption';
import { useBoardActionCaption } from '../hooks/useBoardActionCaption';
import { I18nProvider, useTranslation } from '../lib/i18n';
import { preloadDetectedTranslations } from '../lib/i18nRuntime';

const ACTIVE_COUNTING: CountingState = {
  active: true,
  type: 'board_honor',
  countingColor: 'white',
  strongerColor: 'black',
  currentCount: 1,
  limit: 8,
  finalAttackPending: false,
};

function CaptionHarness({
  isCheck,
  counting,
}: {
  isCheck: boolean;
  counting: CountingState | null;
}) {
  const { t } = useTranslation();
  const caption = useBoardActionCaption({ t, isCheck, counting });
  return (
    <div
      data-testid="caption"
      data-tone={caption?.tone ?? ''}
      data-detail={caption?.detail ?? ''}
    >
      {caption ? caption.title : 'none'}
    </div>
  );
}

describe('BoardActionCaption', () => {
  beforeEach(async () => {
    await preloadDetectedTranslations();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows a caption and hides it after the timeout', () => {
    vi.useFakeTimers();
    const { rerender } = render(
      <BoardActionCaption caption={{ id: 1, title: 'Check', tone: 'state' }} />,
    );

    expect(screen.getByTestId('board-action-caption')).toHaveTextContent('Check');
    expect(screen.getByTestId('board-action-caption')).toHaveAttribute('data-tone', 'state');

    act(() => {
      vi.advanceTimersByTime(1700);
    });
    expect(screen.queryByTestId('board-action-caption')).not.toBeInTheDocument();

    rerender(<BoardActionCaption caption={{ id: 2, title: 'Counting', detail: '1/8', tone: 'neutral' }} />);
    expect(screen.getByTestId('board-action-caption')).toHaveTextContent('Counting');
    expect(screen.getByTestId('board-action-caption')).toHaveTextContent('1/8');
  });

  it('captions a new check without firing on the initial render', () => {
    const { rerender } = render(
      <I18nProvider>
        <CaptionHarness isCheck={false} counting={null} />
      </I18nProvider>,
    );
    expect(screen.getByTestId('caption')).toHaveTextContent('none');

    rerender(
      <I18nProvider>
        <CaptionHarness isCheck counting={null} />
      </I18nProvider>,
    );
    expect(screen.getByTestId('caption')).toHaveTextContent('Check');
    expect(screen.getByTestId('caption')).toHaveAttribute('data-tone', 'state');
  });

  it('captions counting start and the final attack', () => {
    const { rerender } = render(
      <I18nProvider>
        <CaptionHarness isCheck={false} counting={null} />
      </I18nProvider>,
    );

    rerender(
      <I18nProvider>
        <CaptionHarness isCheck={false} counting={ACTIVE_COUNTING} />
      </I18nProvider>,
    );
    expect(screen.getByTestId('caption')).toHaveTextContent('Counting');
    expect(screen.getByTestId('caption')).toHaveAttribute('data-tone', 'neutral');
    expect(screen.getByTestId('caption').getAttribute('data-detail')).toContain('1/8');

    rerender(
      <I18nProvider>
        <CaptionHarness
          isCheck={false}
          counting={{ ...ACTIVE_COUNTING, finalAttackPending: true }}
        />
      </I18nProvider>,
    );
    expect(screen.getByTestId('caption')).toHaveTextContent('Final attack');
  });
});
