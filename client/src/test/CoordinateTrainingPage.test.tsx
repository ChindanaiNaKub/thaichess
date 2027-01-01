import { act, fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import CoordinateTrainingPage from '../components/CoordinateTrainingPage';
import { I18nProvider } from '../lib/i18n';
import { ensureTranslations } from '../lib/i18nRuntime';
import { render } from './utils';

vi.mock('../components/PieceSVG', () => ({
  default: () => <div data-testid="piece-svg" />,
}));

vi.mock('../components/Header', () => ({
  default: () => <div data-testid="header" />,
}));

vi.mock('../lib/auth', () => ({
  useAuth: () => ({ user: null, loading: false }),
}));

function renderPage() {
  return render(
    <I18nProvider>
      <CoordinateTrainingPage />
    </I18nProvider>,
  );
}

async function startFindRound() {
  fireEvent.click(screen.getByTestId('coordinate-start'));
  await act(async () => {
    vi.advanceTimersByTime(1100);
  });
}

describe('CoordinateTrainingPage', () => {
  beforeEach(async () => {
    window.localStorage.setItem('thaichess-lang', 'en');
    window.location.hash = '';
    await ensureTranslations('en');
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-29T00:00:00Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders idle preferences and a Makruk board', () => {
    renderPage();
    expect(screen.getByTestId('coordinate-start')).toBeInTheDocument();
    expect(screen.getByTestId('board')).toBeInTheDocument();
    expect(screen.getByTestId('coordinate-score')).toHaveTextContent('0');
  });

  it('scores a correct find-square click and keeps the same target after a miss', async () => {
    renderPage();
    await startFindRound();

    const current = screen.getByTestId('coordinate-current').textContent ?? '';
    const file = current[0] ?? 'a';
    const rank = Number(current[1] ?? '1');
    const col = file.charCodeAt(0) - 97;
    const row = rank - 1;
    const missRow = row === 0 ? 1 : 0;

    fireEvent.click(screen.getByTestId(`board-square-${missRow}-${col === 0 ? 1 : 0}`));
    expect(screen.getByTestId('coordinate-score')).toHaveTextContent('0');
    expect(screen.getByTestId('coordinate-current')).toHaveTextContent(current);

    fireEvent.click(screen.getByTestId(`board-square-${row}-${col}`));
    expect(screen.getByTestId('coordinate-score')).toHaveTextContent('1');
    expect(screen.getByTestId('coordinate-current').textContent).not.toBe(current);
  });

  it('accepts a typed name-square answer', async () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: /name square/i }));
    fireEvent.click(screen.getByTestId('coordinate-start'));
    await act(async () => {
      vi.advanceTimersByTime(1100);
    });

    const currentSquare = [...document.querySelectorAll('[data-testid^="board-square-"]')]
      .find((node) => (node as HTMLElement).style.backgroundColor.includes('98, 153, 36'));
    expect(currentSquare).toBeTruthy();
    const [, , row, col] = (currentSquare?.getAttribute('data-testid') ?? '').split('-');
    const label = `${String.fromCharCode(97 + Number(col))}${Number(row) + 1}`;

    fireEvent.change(screen.getByTestId('coordinate-name-input'), { target: { value: label } });
    expect(screen.getByTestId('coordinate-score')).toHaveTextContent('1');
  });

  it('ends a timed round and keeps the last score', async () => {
    renderPage();
    await startFindRound();
    expect(screen.getByTestId('coordinate-stop')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /find square/i })).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('board-square-0-0'));
    await act(async () => {
      vi.advanceTimersByTime(30_000);
    });
    expect(screen.getByTestId('coordinate-start')).toBeInTheDocument();
    expect(screen.getByTestId('coordinate-result')).toBeInTheDocument();
    expect(screen.getByTestId('coordinate-score').textContent).toMatch(/^[0-9]+$/);
  });
});
