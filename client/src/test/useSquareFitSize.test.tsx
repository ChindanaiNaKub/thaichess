import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, waitFor } from '@testing-library/react';
import { useSquareFitSize } from '../hooks/useSquareFitSize';

function Harness() {
  const { ref, size } = useSquareFitSize<HTMLDivElement>();
  return <div ref={ref} data-testid="square" data-size={size === null ? 'null' : String(size)} />;
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('useSquareFitSize', () => {
  it('measures the square side from the container bounds', async () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
      width: 240,
      height: 180,
      top: 0,
      left: 0,
      right: 240,
      bottom: 180,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    } as DOMRect);
    vi.stubGlobal('ResizeObserver', class {
      observe() {}
      disconnect() {}
    });
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      callback(0);
      return 1;
    });
    vi.stubGlobal('cancelAnimationFrame', vi.fn());

    const { getByTestId } = render(<Harness />);
    await waitFor(() => expect(getByTestId('square').getAttribute('data-size')).toBe('180'));
  });
});
