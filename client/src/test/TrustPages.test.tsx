import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import FeedbackMessagesPage from '../components/FeedbackMessagesPage';
import FairPlayCasesPage from '../components/FairPlayCasesPage';

vi.mock('../lib/auth', () => ({
  useAuth: () => ({ user: null, loading: false }),
}));

vi.mock('../lib/toast', () => ({
  useToast: () => ({ showToast: vi.fn() }),
}));

vi.mock('../components/Header', () => ({
  default: () => <div data-testid="header" />,
}));

vi.mock('../components/Footer', () => ({
  default: () => <div data-testid="footer" />,
}));

vi.mock('../lib/i18n', () => {
  const strings: Record<string, string> = {
    'feedback.title': 'Send Feedback',
    'feedback.bug': 'Something is broken',
    'feedback.feature': 'Feature idea',
    'feedback.other': 'Other',
    'feedback.placeholder_bug': 'What happened? What did you expect?',
    'feedback.placeholder_feature': 'What feature would you like?',
    'feedback.placeholder_other': 'Tell us anything...',
    'feedback.submit': 'Send feedback',
    'feedback.contact': 'Prefer email? Write to contact@thaichess.org.',
    'feedback.thanks': 'Thank you!',
    'feedback.thanks_desc': 'Your feedback helps improve ThaiChess Online.',
    'feedback.error': 'Failed to send. Please try again.',
    'fair_play.public_title': 'Fair Play',
    'fair_play.public_desc': 'Rated games on ThaiChess are meant to be played fairly.',
    'fair_play.public_contact': 'To report suspicious play, email contact@thaichess.org.',
    'feedback_page.loading': 'Loading moderation...',
    'common.loading': 'Loading...',
  };
  return {
    useTranslation: () => ({
      lang: 'en',
      t: (key: string, params?: Record<string, string>) => {
        if (params && Object.keys(params).length > 0) {
          return `${key}:${Object.values(params).join(',')}`;
        }
        return strings[key] ?? key;
      },
    }),
  };
});

function renderPage(page: React.ReactNode) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  });
  return render(
    <MemoryRouter>
      <QueryClientProvider client={queryClient}>{page}</QueryClientProvider>
    </MemoryRouter>,
  );
}

describe('guest trust pages', () => {
  beforeEach(() => {
    vi.unstubAllGlobals();
  });

  it('lets guests send feedback instead of bouncing to login', async () => {
    const fetchMock = vi.fn(async () => ({ ok: true, json: async () => ({ ok: true }) }) as Response);
    vi.stubGlobal('fetch', fetchMock);
    const user = userEvent.setup();

    renderPage(<FeedbackMessagesPage />);

    expect(screen.getByRole('heading', { name: 'Send Feedback' })).toBeInTheDocument();
    expect(screen.getByText('Prefer email? Write to contact@thaichess.org.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Something is broken' }));
    await user.type(screen.getByPlaceholderText('What happened? What did you expect?'), 'Board froze');
    await user.click(screen.getByRole('button', { name: 'Send feedback' }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringMatching(/\/api\/feedback$/),
        expect.objectContaining({ method: 'POST' }),
      );
    });
    expect(await screen.findByRole('heading', { name: 'Thank you!' })).toBeInTheDocument();
  });

  it('shows fair-play guidance and an email path to guests', () => {
    renderPage(<FairPlayCasesPage />);

    expect(screen.getByRole('heading', { name: 'Fair Play' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /email contact@thaichess\.org/i })).toHaveAttribute(
      'href',
      'mailto:contact@thaichess.org',
    );
  });
});
