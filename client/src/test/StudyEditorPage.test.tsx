import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { getInitialStudyPosition } from '@shared/study';
import StudyEditorPage from '../components/StudyEditorPage';
import { I18nProvider } from '../lib/i18n';
import { preloadDetectedTranslations } from '../lib/i18nRuntime';

const { fetchMock } = vi.hoisted(() => ({ fetchMock: vi.fn() }));

vi.mock('../components/Header', () => ({ default: () => <div data-testid="header" /> }));
vi.mock('../components/Board', () => ({
  default: () => <div data-testid="board" />,
}));
vi.mock('../hooks/useStudyRoom', () => ({
  useStudyRoom: () => ({
    online: [],
    chat: [],
    connected: true,
    revision: null,
    sendChat: vi.fn(),
  }),
}));
vi.mock('../lib/auth', () => ({
  useAuth: () => ({
    user: { id: 'owner-1', username: 'owner', email: 'owner@example.com' },
    loading: false,
  }),
}));

function createWrapper(initialPath = '/study/study-1/edit/chapter-1') {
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

function studyDetails(revision = 1) {
  return {
    id: 'study-1',
    name: 'Editor Study',
    ownerId: 'owner-1',
    ownerUsername: 'owner',
    visibility: 'private',
    likesCount: 0,
    viewsCount: 0,
    chapterCount: 1,
    previewChapters: ['Chapter 1'],
    memberPreview: ['owner'],
    updatedAt: 1,
    createdAt: 1,
    description: '',
    topics: [],
    revision,
    chapters: [
      {
        id: 'chapter-1',
        studyId: 'study-1',
        title: 'Chapter 1',
        source: 'init',
        position: getInitialStudyPosition().position,
        counting: null,
        orientation: 'white',
        tags: {},
        tree: [],
        hideMoves: false,
        orderIndex: 0,
      },
    ],
    members: [{ userId: 'owner-1', username: 'owner', role: 'owner', joinedAt: 1 }],
    callerRole: 'owner',
    liked: false,
  };
}

function jsonResponse(body: unknown, status = 200) {
  return { ok: status >= 200 && status < 300, status, json: async () => body };
}

function renderEditor() {
  return render(
    <Routes>
      <Route path="/study/:studyId/edit/:chapterId" element={<StudyEditorPage />} />
      <Route path="/study/:studyId/edit" element={<StudyEditorPage />} />
    </Routes>,
    { wrapper: createWrapper() },
  );
}

describe('StudyEditorPage', () => {
  beforeEach(async () => {
    await preloadDetectedTranslations();
    window.localStorage.clear();
    window.localStorage.setItem('thaichess-lang', 'en');
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  it('autosaves edits and reports save status', async () => {
    fetchMock.mockImplementation(async (url: string, init?: RequestInit) => {
      if (url === '/api/studies/study-1' && (!init?.method || init.method === 'GET')) {
        return jsonResponse(studyDetails(1));
      }
      if (url === '/api/studies/study-1/chapters/chapter-1' && init?.method === 'PATCH') {
        return jsonResponse({ chapter: studyDetails(2).chapters[0], revision: 2 });
      }
      return jsonResponse({ error: 'unexpected' }, 404);
    });

    renderEditor();
    const titleInput = await screen.findByLabelText('Chapter title');
    fireEvent.change(titleInput, { target: { value: 'Renamed Chapter' } });

    expect(await screen.findByText('Saved', {}, { timeout: 2500 })).toBeInTheDocument();
    const patchCall = fetchMock.mock.calls.find(([, init]) => init?.method === 'PATCH');
    expect(patchCall).toBeTruthy();
    expect(JSON.parse(String(patchCall?.[1]?.body))).toMatchObject({
      title: 'Renamed Chapter',
      expectedRevision: 1,
    });
  });

  it('shows a conflict banner when the revision is stale', async () => {
    fetchMock.mockImplementation(async (url: string, init?: RequestInit) => {
      if (url === '/api/studies/study-1' && (!init?.method || init.method === 'GET')) {
        return jsonResponse(studyDetails(1));
      }
      if (url === '/api/studies/study-1/chapters/chapter-1' && init?.method === 'PATCH') {
        return jsonResponse({ error: 'Study was updated by someone else.', revision: 2 }, 409);
      }
      return jsonResponse({ error: 'unexpected' }, 404);
    });

    renderEditor();
    const titleInput = await screen.findByLabelText('Chapter title');
    fireEvent.change(titleInput, { target: { value: 'Conflicting edit' } });

    expect(await screen.findByText('Someone else saved this study', {}, { timeout: 2500 })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reload latest' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Keep my draft as a copy' })).toBeInTheDocument();
  });

  it('validates FEN chapter creation before submitting', async () => {
    fetchMock.mockImplementation(async (url: string, init?: RequestInit) => {
      if (url === '/api/studies/study-1' && (!init?.method || init.method === 'GET')) {
        return jsonResponse(studyDetails(1));
      }
      return jsonResponse({ error: 'unexpected' }, 404);
    });

    renderEditor();
    await screen.findByLabelText('Chapter title');
    fireEvent.click(screen.getByRole('button', { name: /Add chapter/ }));

    const dialog = await screen.findByRole('dialog');
    const sourceSelect = screen.getByLabelText('Starting position source');
    fireEvent.change(sourceSelect, { target: { value: 'fen' } });
    const positionInput = screen.getByLabelText('Makruk position');
    fireEvent.change(positionInput, { target: { value: '8/8/8/8/8/8/8/8 w' } });

    const submit = Array.from(dialog.querySelectorAll('button')).find((button) => button.textContent?.includes('Create chapter'));
    fireEvent.click(submit!);

    expect(await screen.findByText(/white must have exactly one king/i)).toBeInTheDocument();
    expect(fetchMock.mock.calls.some(([url, init]) => url === '/api/studies/study-1/chapters' && init?.method === 'POST')).toBe(false);
  });
});
