import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import SaveToStudyDialog, { type SaveToStudyDraft } from '../components/SaveToStudyDialog';
import { I18nProvider } from '../lib/i18n';
import { preloadDetectedTranslations } from '../lib/i18nRuntime';
import { getInitialStudyPosition } from '@shared/study';

const { fetchMock } = vi.hoisted(() => ({ fetchMock: vi.fn() }));

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  });
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <MemoryRouter>
        <QueryClientProvider client={queryClient}>
          <I18nProvider>{children}</I18nProvider>
        </QueryClientProvider>
      </MemoryRouter>
    );
  };
}

const draft: SaveToStudyDraft = {
  source: 'game',
  title: 'My game',
  position: getInitialStudyPosition().position,
  counting: null,
  tags: { Result: 'white' },
  tree: [],
};

function studySummary(id: string, name: string) {
  return {
    id,
    name,
    ownerId: 'user-1',
    ownerUsername: 'player',
    visibility: 'private',
    likesCount: 0,
    viewsCount: 0,
    chapterCount: 1,
    previewChapters: ['Chapter 1'],
    memberPreview: ['player'],
    updatedAt: 1,
    createdAt: 1,
  };
}

function studyDetails(id: string, name: string, callerRole = 'owner') {
  return {
    ...studySummary(id, name),
    description: '',
    topics: [],
    revision: 1,
    chapters: [],
    members: [],
    callerRole,
    liked: false,
  };
}

function jsonResponse(body: unknown, status = 200) {
  return { ok: status >= 200 && status < 300, status, json: async () => body };
}

describe('SaveToStudyDialog', () => {
  beforeEach(async () => {
    await preloadDetectedTranslations();
    window.localStorage.clear();
    window.localStorage.setItem('thaichess-lang', 'en');
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  it('saves a chapter into an existing editable study and shows a link', async () => {
    fetchMock.mockImplementation(async (url: string, init?: RequestInit) => {
      if (url.startsWith('/api/studies?')) {
        return jsonResponse({ items: [studySummary('study-1', 'My Study')], total: 1 });
      }
      if (url === '/api/studies/study-1' && !init?.method) {
        return jsonResponse(studyDetails('study-1', 'My Study'));
      }
      if (url === '/api/studies/study-1/chapters' && init?.method === 'POST') {
        return jsonResponse({ chapter: { id: 'chapter-9' }, revision: 2 }, 201);
      }
      return jsonResponse({ error: 'unexpected' }, 404);
    });

    render(<SaveToStudyDialog open draft={draft} onClose={() => undefined} />, { wrapper: createWrapper() });

    await waitFor(() => {
      expect(screen.getByRole('option', { name: 'My Study' })).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save chapter' }));

    expect(await screen.findByText('Saved to study.')).toBeInTheDocument();
    const link = screen.getByRole('link', { name: 'Open chapter' });
    expect(link.getAttribute('href')).toBe('/study/study-1/chapter-9');
    const post = fetchMock.mock.calls.find(([url, init]) => url === '/api/studies/study-1/chapters' && init?.method === 'POST');
    expect(JSON.parse(String(post?.[1]?.body))).toMatchObject({
      title: 'My game',
      source: 'game',
      tags: { Result: 'white' },
    });
  });

  it('validates the chapter title and new study name', async () => {
    fetchMock.mockImplementation(async (url: string) => {
      if (url.startsWith('/api/studies?')) return jsonResponse({ items: [], total: 0 });
      return jsonResponse({ error: 'unexpected' }, 404);
    });

    render(<SaveToStudyDialog open draft={draft} onClose={() => undefined} />, { wrapper: createWrapper() });

    const titleInput = screen.getByDisplayValue('My game');
    fireEvent.change(titleInput, { target: { value: '   ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save chapter' }));
    expect(await screen.findByText('Enter a chapter title.')).toBeInTheDocument();

    fireEvent.change(titleInput, { target: { value: 'My game' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save chapter' }));
    expect(await screen.findByText('Enter a name for the new study.')).toBeInTheDocument();
  });

  it('creates a new study with its first chapter', async () => {
    fetchMock.mockImplementation(async (url: string, init?: RequestInit) => {
      if (url.startsWith('/api/studies?')) return jsonResponse({ items: [], total: 0 });
      if (url === '/api/studies' && init?.method === 'POST') {
        return jsonResponse({
          ...studyDetails('study-new', 'New Study'),
          chapters: [{ id: 'chapter-new' }],
        }, 201);
      }
      return jsonResponse({ error: 'unexpected' }, 404);
    });

    render(<SaveToStudyDialog open draft={draft} onClose={() => undefined} />, { wrapper: createWrapper() });
    fireEvent.change(screen.getByPlaceholderText('My Makruk study'), { target: { value: 'New Study' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save chapter' }));

    expect(await screen.findByText('Saved to study.')).toBeInTheDocument();
    const link = screen.getByRole('link', { name: 'Open chapter' });
    expect(link.getAttribute('href')).toBe('/study/study-new/chapter-new');
  });
});
