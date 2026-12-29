import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import StudyListPage from '../components/StudyListPage';
import { I18nProvider } from '../lib/i18n';
import { preloadDetectedTranslations } from '../lib/i18nRuntime';
import type { AuthUser } from '../lib/auth';

const { navigateMock, fetchMock, authState } = vi.hoisted(() => ({
  navigateMock: vi.fn(),
  fetchMock: vi.fn(),
  authState: { user: null as AuthUser | null, loading: false },
}));

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return {
    ...actual,
    useNavigate: () => navigateMock,
  };
});

vi.mock('../components/Header', () => ({
  default: () => <div data-testid="header" />,
}));

vi.mock('../lib/auth', () => ({
  useAuth: () => authState,
}));

function createWrapper(initialPath = '/studies') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  });
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <MemoryRouter initialEntries={[initialPath]}>
        <QueryClientProvider client={queryClient}>
          <I18nProvider>{children}</I18nProvider>
        </QueryClientProvider>
      </MemoryRouter>
    );
  };
}

function summary(overrides: Record<string, unknown> = {}) {
  return {
    id: 'study-1',
    name: 'Opening Ideas',
    ownerId: 'user-1',
    ownerUsername: 'player_one',
    visibility: 'public',
    likesCount: 3,
    viewsCount: 10,
    chapterCount: 2,
    previewChapters: ['Chapter 1', 'Chapter 2'],
    memberPreview: ['player_one', 'friend'],
    updatedAt: Math.floor(Date.now() / 1000) - 3600,
    createdAt: Math.floor(Date.now() / 1000) - 7200,
    ...overrides,
  };
}

function jsonResponse(body: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  };
}

describe('StudyListPage', () => {
  beforeEach(async () => {
    await preloadDetectedTranslations();
    window.localStorage.clear();
    window.localStorage.setItem('thaichess-lang', 'en');
    navigateMock.mockReset();
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
    authState.user = null;
  });

  it('renders study cards with chapter previews and member initials', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ items: [summary()], total: 1 }));
    render(<StudyListPage />, { wrapper: createWrapper() });

    expect(await screen.findByText('Opening Ideas')).toBeInTheDocument();
    expect(screen.getByText('1. Chapter 1')).toBeInTheDocument();
    expect(screen.getByText('player_one')).toBeInTheDocument();
    expect(screen.getByTestId('study-list')).toBeInTheDocument();
  });

  it('shows the empty state when no studies exist', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ items: [], total: 0 }));
    render(<StudyListPage />, { wrapper: createWrapper() });

    expect(await screen.findByTestId('study-list-empty')).toBeInTheDocument();
    expect(screen.getByText('No studies yet')).toBeInTheDocument();
  });

  it('debounces search input into the API query', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ items: [], total: 0 }));
    render(<StudyListPage />, { wrapper: createWrapper() });

    const search = screen.getByPlaceholderText('Search studies');
    fireEvent.change(search, { target: { value: 'tactics' } });

    await waitFor(() => {
      const called = fetchMock.mock.calls.some(([url]) => typeof url === 'string' && url.includes('q=tactics'));
      expect(called).toBe(true);
    }, { timeout: 1500 });
  });

  it('toggles the Hot filter into the query string', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ items: [], total: 0 }));
    render(<StudyListPage />, { wrapper: createWrapper() });

    fireEvent.click(screen.getByRole('button', { name: 'Hot' }));

    await waitFor(() => {
      const called = fetchMock.mock.calls.some(([url]) => typeof url === 'string' && url.includes('hot=1'));
      expect(called).toBe(true);
    }, { timeout: 1500 });
  });

  it('validates and submits the create dialog when signed in', async () => {
    authState.user = { id: 'user-1', email: 'player@example.com', username: 'player_one', role: 'user' } as AuthUser;
    fetchMock.mockImplementation(async (url: string, init?: RequestInit) => {
      if (url.startsWith('/api/studies') && init?.method === 'POST') {
        return jsonResponse({
          id: 'new-id',
          name: 'My Study',
          ownerId: 'user-1',
          ownerUsername: 'player_one',
          visibility: 'private',
          likesCount: 0,
          viewsCount: 0,
          chapterCount: 1,
          previewChapters: ['Chapter 1'],
          memberPreview: ['player_one'],
          updatedAt: 1,
          createdAt: 1,
          description: '',
          topics: [],
          revision: 1,
          chapters: [],
          members: [],
          callerRole: 'owner',
          liked: false,
        }, 201);
      }
      return jsonResponse({ items: [], total: 0 });
    });

    render(<StudyListPage />, { wrapper: createWrapper() });
    fireEvent.click(screen.getByRole('button', { name: 'Create study' }));

    const dialog = await screen.findByRole('dialog');
    const form = dialog.querySelector('form') as HTMLFormElement;
    fireEvent.submit(form);
    expect(await screen.findByText('Enter a study name.')).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText('My Makruk study'), { target: { value: 'My Study' } });
    fireEvent.submit(form);

    await waitFor(() => {
      expect(navigateMock).toHaveBeenCalledWith('/study/new-id');
    });
    const postCall = fetchMock.mock.calls.find(([, init]) => init?.method === 'POST');
    expect(postCall).toBeTruthy();
    expect(JSON.parse(String(postCall?.[1]?.body))).toMatchObject({
      name: 'My Study',
      visibility: 'private',
    });
  });
});
