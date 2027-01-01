import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ErrorInfo } from 'react';
import ErrorBoundary from '../components/ErrorBoundary';

const { reportClientErrorMock } = vi.hoisted(() => ({
  reportClientErrorMock: vi.fn(),
}));

vi.mock('../lib/errorReporting', () => ({
  reportClientError: reportClientErrorMock,
}));

vi.mock('../lib/i18nRuntime', () => ({
  translate: (key: string) => {
    const messages: Record<string, string> = {
      'error_page.chunk_title': 'A fresh update just landed!',
      'error_page.chunk_desc': 'Your tab is holding an older version of the app. Reload to grab the latest pieces.',
      'error_page.crash_title': 'Oh no, a piece tipped over!',
      'error_page.crash_desc': 'Something unexpected happened while loading this screen. It has been noted — give it another try.',
      'error_page.detail_label': 'Technical details',
      'error.unknown': 'Unknown error',
      'common.back_home': 'Back to Home',
      'error.reload_page': 'Reload Page',
      'error.report_bug': 'Report this bug on GitHub',
    };

    return messages[key] ?? key;
  },
}));

describe('ErrorBoundary', () => {
  const reloadMock = vi.fn();
  const originalLocation = window.location;
  const errorInfo = { componentStack: '\n    at BotGame' } as ErrorInfo;

  beforeEach(() => {
    reportClientErrorMock.mockReset();
    reloadMock.mockReset();
    window.sessionStorage.clear();
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: {
        ...originalLocation,
        assign: vi.fn(),
        replace: vi.fn(),
        href: 'http://localhost:5173/',
        reload: reloadMock,
      },
    });
  });

  afterEach(() => {
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: originalLocation,
    });
  });

  it('reloads once for recoverable chunk-load errors', async () => {
    const chunkUrl = 'https://thaichess.dev/assets/BotGame-DOAVuS_q.js';
    const boundary = new ErrorBoundary({ children: null });
    boundary.componentDidCatch(
      new Error(`TypeError: error loading dynamically imported module: ${chunkUrl}`),
      errorInfo,
    );

    expect(reloadMock).toHaveBeenCalledTimes(1);
    expect(window.sessionStorage.getItem('thaichess:chunk-reload-attempted')).toBe(chunkUrl);
    expect(reportClientErrorMock).not.toHaveBeenCalled();
  });

  it('does not reload again for a different failing chunk inside the cooldown', () => {
    const boundary = new ErrorBoundary({ children: null });
    boundary.componentDidCatch(
      new Error('Failed to fetch dynamically imported module: https://thaichess.dev/assets/A-1.js'),
      errorInfo,
    );
    expect(reloadMock).toHaveBeenCalledTimes(1);

    boundary.componentDidCatch(
      new Error('Failed to fetch dynamically imported module: https://thaichess.dev/assets/B-2.js'),
      errorInfo,
    );
    expect(reloadMock).toHaveBeenCalledTimes(1);
  });

  it('shows a helpful message after the automatic reload was already attempted', async () => {
    const error = new Error('Failed to fetch dynamically imported module');
    window.sessionStorage.setItem('thaichess:chunk-reload-attempted', error.message);
    window.sessionStorage.setItem('thaichess:chunk-reload-attempted-at', String(Date.now()));
    const boundary = new ErrorBoundary({ children: null });

    boundary.componentDidCatch(error, errorInfo);
    boundary.state = { hasError: true, error };
    render(<>{boundary.render()}</>);

    expect(await screen.findByText(
      'Your tab is holding an older version of the app. Reload to grab the latest pieces.',
    )).toBeInTheDocument();
    expect(reloadMock).not.toHaveBeenCalled();
    expect(reportClientErrorMock).toHaveBeenCalledTimes(1);
  });

  it('retries the automatic reload once the cooldown has passed', () => {
    const error = new Error('Failed to fetch dynamically imported module');
    window.sessionStorage.setItem('thaichess:chunk-reload-attempted', error.message);
    window.sessionStorage.setItem('thaichess:chunk-reload-attempted-at', String(Date.now() - 60_000));
    const boundary = new ErrorBoundary({ children: null });

    boundary.componentDidCatch(error, errorInfo);

    expect(reloadMock).toHaveBeenCalledTimes(1);
  });
});
