import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { canEditStudy } from '@shared/study';
import type {
  StudyChapterInput,
  StudyDetails,
  StudyMember,
  StudyMemberRole,
  StudySummary,
} from '@shared/study';
import type { StudyPgnParseError } from '@shared/studyPgn';

export class StudyApiError extends Error {
  status: number;
  revision?: number;
  errors?: StudyPgnParseError[];

  constructor(message: string, status: number, data?: { revision?: unknown; errors?: unknown }) {
    super(message);
    this.name = 'StudyApiError';
    this.status = status;
    if (typeof data?.revision === 'number') {
      this.revision = data.revision;
    }
    if (Array.isArray(data?.errors)) {
      this.errors = data.errors as StudyPgnParseError[];
    }
  }
}

async function parseError(response: Response, fallback: string): Promise<StudyApiError> {
  const data = await response.json().catch(() => ({})) as { error?: unknown; revision?: unknown; errors?: unknown };
  const message = typeof data.error === 'string' && data.error.trim() ? data.error : fallback;
  return new StudyApiError(message, response.status, data);
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    credentials: 'include',
    ...init,
    headers: {
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init?.headers ?? {}),
    },
  });
  if (!response.ok) {
    throw await parseError(response, `Request failed (${response.status})`);
  }
  if (response.status === 204) {
    return undefined as T;
  }
  return await response.json() as T;
}

export interface StudyListParams {
  q?: string;
  hot?: boolean;
  author?: string;
  limit?: number;
  offset?: number;
}

export interface StudyListResponse {
  items: StudySummary[];
  total: number;
}

export async function fetchStudyList(params: StudyListParams): Promise<StudyListResponse> {
  const search = new URLSearchParams();
  if (params.q && params.q.trim()) search.set('q', params.q.trim());
  if (params.hot) search.set('hot', '1');
  if (params.author) search.set('author', params.author);
  if (params.limit) search.set('limit', String(params.limit));
  if (params.offset) search.set('offset', String(params.offset));
  const query = search.toString();
  return requestJson<StudyListResponse>(`/api/studies${query ? `?${query}` : ''}`);
}

export function studyListQueryOptions(params: StudyListParams) {
  return queryOptions({
    queryKey: ['studies', {
      q: params.q ?? '',
      hot: Boolean(params.hot),
      author: params.author ?? '',
      limit: params.limit ?? 20,
      offset: params.offset ?? 0,
    }],
    queryFn: () => fetchStudyList(params),
    staleTime: 1000 * 30,
  });
}

export function editableStudiesQueryOptions() {
  return queryOptions({
    queryKey: ['studies', 'mine', 'editable'],
    queryFn: async () => {
      const list = await fetchStudyList({ author: 'me', limit: 50 });
      const details = await Promise.all(
        list.items.map((item) => fetchStudyDetails(item.id).catch(() => null)),
      );
      return details.filter((item): item is StudyDetails => Boolean(item && canEditStudy(item.callerRole)));
    },
    staleTime: 1000 * 30,
  });
}

export interface StudyGameSearchItem {
  id: string;
  white_name: string;
  black_name: string;
  result: string;
  finished_at: number;
}

export function studyAuthorGamesQueryOptions(args: { userId: string; query: string; enabled: boolean; errorMessage: string }) {
  return queryOptions({
    queryKey: ['study', 'games', args.userId],
    enabled: args.enabled,
    staleTime: 1000 * 60,
    queryFn: async () => {
      const response = await fetch(`/api/games/search?player=${encodeURIComponent(args.query)}&limit=10&page=1`);
      if (!response.ok) throw new Error(args.errorMessage);
      return await response.json() as { games: StudyGameSearchItem[] };
    },
  });
}

export async function fetchStudyDetails(studyId: string): Promise<StudyDetails> {
  return requestJson<StudyDetails>(`/api/studies/${encodeURIComponent(studyId)}`);
}

export function studyDetailsQueryOptions(studyId: string | undefined) {
  return queryOptions({
    queryKey: ['study', studyId ?? ''],
    queryFn: () => fetchStudyDetails(studyId ?? ''),
    staleTime: 1000 * 15,
    enabled: Boolean(studyId),
    retry: (failureCount, error) => (
      !(error instanceof StudyApiError && error.status === 404) && failureCount < 2
    ),
  });
}

export interface CreateStudyPayload {
  name: string;
  description?: string;
  visibility?: 'public' | 'unlisted' | 'private';
  topics?: string[];
  chapter?: {
    title?: string;
    source?: 'init' | 'edit' | 'fen' | 'pgn' | 'game';
    position?: string;
    counting?: string | null;
    orientation?: 'white' | 'black';
    tags?: Record<string, string>;
    tree?: StudyChapterInput['tree'];
    hideMoves?: boolean;
  };
}

export function useCreateStudyMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateStudyPayload) => requestJson<StudyDetails>('/api/studies', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
    onSuccess: (study) => {
      void queryClient.invalidateQueries({ queryKey: ['studies'] });
      queryClient.setQueryData(['study', study.id], study);
    },
  });
}

export interface UpdateStudyMetaPayload {
  name?: string;
  description?: string;
  visibility?: 'public' | 'unlisted' | 'private';
  topics?: string[];
  orientation?: 'white' | 'black';
  expectedRevision: number;
}

export function useUpdateStudyMetaMutation(studyId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateStudyMetaPayload) => requestJson<StudyDetails>(
      `/api/studies/${encodeURIComponent(studyId)}`,
      { method: 'PATCH', body: JSON.stringify(payload) },
    ),
    onSuccess: (details) => {
      queryClient.setQueryData(['study', studyId], details);
      void queryClient.invalidateQueries({ queryKey: ['studies'] });
    },
  });
}

export interface CreateChapterPayload extends Partial<StudyChapterInput> {
  title: string;
  source?: StudyChapterInput['source'];
  afterChapterId?: string;
}

export function useCreateChapterMutation(studyId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateChapterPayload) => requestJson<{ chapter: StudyDetails['chapters'][number]; revision: number }>(
      `/api/studies/${encodeURIComponent(studyId)}/chapters`,
      { method: 'POST', body: JSON.stringify(payload) },
    ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['study', studyId] });
    },
  });
}

export interface UpdateChapterPayload {
  title?: string;
  position?: string;
  counting?: string | null;
  orientation?: 'white' | 'black';
  tags?: Record<string, string>;
  tree?: StudyChapterInput['tree'];
  hideMoves?: boolean;
  expectedRevision?: number;
}

export function updateStudyChapterRequest(
  studyId: string,
  chapterId: string,
  payload: UpdateChapterPayload,
) {
  return requestJson<{ chapter: StudyDetails['chapters'][number]; revision: number }>(
    `/api/studies/${encodeURIComponent(studyId)}/chapters/${encodeURIComponent(chapterId)}`,
    { method: 'PATCH', body: JSON.stringify(payload) },
  );
}

export function useDeleteChapterMutation(studyId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (chapterId: string) => requestJson<{ revision: number }>(
      `/api/studies/${encodeURIComponent(studyId)}/chapters/${encodeURIComponent(chapterId)}`,
      { method: 'DELETE' },
    ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['study', studyId] });
    },
  });
}

export function useReorderChaptersMutation(studyId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (chapterIds: string[]) => requestJson<{ revision: number }>(
      `/api/studies/${encodeURIComponent(studyId)}/chapters/reorder`,
      { method: 'POST', body: JSON.stringify({ chapterIds }) },
    ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['study', studyId] });
    },
  });
}

export function useImportPgnMutation(studyId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: { pgn: string; replace?: boolean }) => requestJson<{
      revision: number;
      chapters: StudyDetails['chapters'];
    }>(
      `/api/studies/${encodeURIComponent(studyId)}/pgn`,
      { method: 'POST', body: JSON.stringify(payload) },
    ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['study', studyId] });
    },
  });
}

export function useLikeStudyMutation(studyId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (liked: boolean) => requestJson<{ liked: boolean; likesCount: number }>(
      `/api/studies/${encodeURIComponent(studyId)}/like`,
      { method: liked ? 'DELETE' : 'POST' },
    ),
    onSuccess: (result) => {
      queryClient.setQueryData<StudyDetails>(['study', studyId], (old) => (
        old ? { ...old, liked: result.liked, likesCount: result.likesCount } : old
      ));
      void queryClient.invalidateQueries({ queryKey: ['studies'] });
    },
  });
}

export function useAddMemberMutation(studyId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: { usernameOrUserId: string; role: Exclude<StudyMemberRole, 'owner'> }) =>
      requestJson<{ members: StudyMember[]; revision: number }>(
        `/api/studies/${encodeURIComponent(studyId)}/members`,
        { method: 'POST', body: JSON.stringify(payload) },
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['study', studyId] });
    },
  });
}

export function useRemoveMemberMutation(studyId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (userId: string) => requestJson<{ members: StudyMember[]; revision: number }>(
      `/api/studies/${encodeURIComponent(studyId)}/members/${encodeURIComponent(userId)}`,
      { method: 'DELETE' },
    ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['study', studyId] });
    },
  });
}

export function buildStudyPgnDownloadUrl(studyId: string, chapterId?: string): string {
  const params = new URLSearchParams();
  if (chapterId) params.set('chapterId', chapterId);
  const query = params.toString();
  return `/api/studies/${encodeURIComponent(studyId)}/pgn${query ? `?${query}` : ''}`;
}
