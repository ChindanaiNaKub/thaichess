import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import type { StudySummary, StudyVisibility } from '@shared/study';
import Header from './Header';
import { useAuth } from '../lib/auth';
import { useTranslation } from '../lib/i18n';
import { routes, studyEditRoute, studyRoute } from '../lib/routes';
import { useCreateStudyMutation, studyListQueryOptions } from '../queries/studies';
import { useQuery } from '@tanstack/react-query';
import { StudyApiError } from '../queries/studies';

const PAGE_SIZE = 12;
const VIEW_MODE_KEY = 'thaichess-study-view-mode';
const SEARCH_DEBOUNCE_MS = 300;

function readStoredViewMode(): 'grid' | 'list' {
  if (typeof window === 'undefined') return 'grid';
  try {
    const stored = window.localStorage.getItem(VIEW_MODE_KEY);
    return stored === 'list' ? 'list' : 'grid';
  } catch {
    return 'grid';
  }
}

function formatRelativeTime(timestampSeconds: number, lang: 'en' | 'th'): string {
  const diffSeconds = Math.round(timestampSeconds - Date.now() / 1000);
  const abs = Math.abs(diffSeconds);
  const formatter = new Intl.RelativeTimeFormat(lang === 'th' ? 'th' : 'en', { numeric: 'auto' });
  if (abs < 60) return formatter.format(diffSeconds, 'second');
  if (abs < 3600) return formatter.format(Math.round(diffSeconds / 60), 'minute');
  if (abs < 86400) return formatter.format(Math.round(diffSeconds / 3600), 'hour');
  if (abs < 86400 * 30) return formatter.format(Math.round(diffSeconds / 86400), 'day');
  if (abs < 86400 * 365) return formatter.format(Math.round(diffSeconds / (86400 * 30)), 'month');
  return formatter.format(Math.round(diffSeconds / (86400 * 365)), 'year');
}

function StudyCard({
  study,
  viewMode,
  onAuthorClick,
}: {
  study: StudySummary;
  viewMode: 'grid' | 'list';
  onAuthorClick: (ownerId: string) => void;
}) {
  const { t, lang } = useTranslation();
  const memberInitials = study.memberPreview.slice(0, 4).map((name) => name.slice(0, 1).toUpperCase());

  return (
    <article
      className={`ui-card ${viewMode === 'list' ? 'flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between' : 'flex h-full flex-col gap-3'}`}
      data-testid="study-card"
    >
      <div className="min-w-0 flex-1">
        <h2 className="truncate text-base font-semibold text-text-bright">
          <Link
            to={studyRoute(study.id)}
            className="hover:text-primary-light focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            {study.name}
          </Link>
        </h2>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-dim">
          <button
            type="button"
            onClick={() => onAuthorClick(study.ownerId)}
            className="font-medium text-text-bright hover:text-primary-light"
          >
            {study.ownerUsername}
          </button>
          <span>♥ {study.likesCount}</span>
          <span>{t('studies.chapters_count', { count: study.chapterCount })}</span>
          <span>{t('studies.updated', { time: formatRelativeTime(study.updatedAt, lang) })}</span>
        </div>
        {study.previewChapters.length > 0 && (
          <ul className="mt-2 space-y-0.5 text-sm text-text-dim">
            {study.previewChapters.map((title, index) => (
              <li key={`${study.id}-chapter-${index}`} className="truncate">
                {index + 1}. {title}
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="flex items-center gap-2">
        {study.memberPreview.length > 0 && (
          <span className="flex items-center -space-x-1.5" aria-label={study.memberPreview.join(', ')}>
            {memberInitials.map((initial, index) => (
              <span
                key={`${study.id}-member-${index}`}
                className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-border bg-surface-alt text-[10px] font-semibold text-text-bright"
                title={study.memberPreview[index]}
              >
                {initial}
              </span>
            ))}
          </span>
        )}
        <span className="rounded-full border border-border px-2 py-0.5 text-[10px] uppercase tracking-wide text-text-dim">
          {study.visibility}
        </span>
      </div>
    </article>
  );
}

export default function StudyListPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const qParam = searchParams.get('q') ?? '';
  const hot = searchParams.get('hot') === '1';
  const authorParam = searchParams.get('author') ?? '';
  const isMyStudies = authorParam === 'me';

  const [searchInput, setSearchInput] = useState(qParam);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>(() => readStoredViewMode());
  const [page, setPage] = useState(0);
  const [items, setItems] = useState<StudySummary[]>([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [visibility, setVisibility] = useState<StudyVisibility>('private');
  const [chapterTitle, setChapterTitle] = useState('Chapter 1');
  const [formError, setFormError] = useState('');
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSearchInput(qParam);
  }, [qParam]);

  useEffect(() => {
    if (searchInput.trim() === qParam) return;
    const timeout = setTimeout(() => {
      const next = new URLSearchParams(searchParams);
      const value = searchInput.trim();
      if (value) next.set('q', value);
      else next.delete('q');
      setSearchParams(next, { replace: true });
      setPage(0);
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timeout);
  }, [searchInput, qParam, searchParams, setSearchParams]);

  useEffect(() => {
    setPage(0);
    setItems([]);
  }, [qParam, hot, authorParam]);

  const listParams = useMemo(() => ({
    q: qParam || undefined,
    hot,
    author: authorParam || undefined,
    limit: PAGE_SIZE,
    offset: page * PAGE_SIZE,
  }), [qParam, hot, authorParam, page]);

  const query = useQuery(studyListQueryOptions(listParams));
  const createStudy = useCreateStudyMutation();

  useEffect(() => {
    if (!query.data) return;
    const incoming = query.data.items;
    setItems((previous) => {
      if (page === 0) return incoming;
      const seen = new Set(previous.map((study) => study.id));
      return [...previous, ...incoming.filter((study) => !seen.has(study.id))];
    });
  }, [query.data, page]);

  const total = query.data?.total ?? 0;
  const hasMore = items.length < total;

  useEffect(() => {
    try {
      window.localStorage.setItem(VIEW_MODE_KEY, viewMode);
    } catch {
      // Storage can be unavailable in restricted browsing modes.
    }
  }, [viewMode]);

  useEffect(() => {
    if (!createOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setCreateOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [createOpen]);

  const updateParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next, { replace: true });
  };

  const handleCreateClick = () => {
    if (!user) {
      void navigate(routes.login);
      return;
    }
    setFormError('');
    setCreateOpen(true);
  };

  const handleAuthorClick = (ownerId: string) => {
    updateParam('author', ownerId);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setFormError(t('studies.name_required'));
      return;
    }
    setFormError('');
    try {
      const created = await createStudy.mutateAsync({
        name: trimmedName.slice(0, 120),
        description: description.trim().slice(0, 4000),
        visibility,
        chapter: {
          title: chapterTitle.trim().slice(0, 200) || t('studies.chapter_title_default'),
          source: 'init',
        },
      });
      setCreateOpen(false);
      setName('');
      setDescription('');
      setVisibility('private');
      setChapterTitle('Chapter 1');
      void navigate(studyRoute(created.id));
    } catch (error) {
      if (error instanceof StudyApiError) {
        setFormError(error.message);
      } else {
        setFormError(t('studies.error'));
      }
    }
  };

  const heading = isMyStudies
    ? t('studies.my_studies')
    : authorParam
      ? t('studies.author_studies', { username: items[0]?.ownerUsername ?? authorParam })
      : t('studies.all_studies');

  return (
    <div className="min-h-screen bg-surface">
      <Header active="studies" />
      <main id="main-content" className="ui-page py-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold text-text-bright">{t('studies.title')}</h1>
            <p className="mt-1 max-w-2xl text-sm text-text-dim">{t('studies.subtitle')}</p>
          </div>
          <button
            type="button"
            onClick={handleCreateClick}
            className="button-accent-contrast min-h-10 self-start px-4 py-2 text-sm font-semibold"
          >
            {t('studies.create_study')}
          </button>
        </div>

        <div className="mt-5 flex flex-col gap-3 rounded-xl border border-border bg-surface-alt p-3 sm:flex-row sm:items-center">
          <label className="flex-1">
            <span className="sr-only">{t('studies.search_placeholder')}</span>
            <input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder={t('studies.search_placeholder')}
              className="ui-input w-full"
            />
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => updateParam('hot', hot ? null : '1')}
              aria-pressed={hot}
              className={`ui-btn-secondary px-3 py-2 text-sm ${hot ? 'border-primary/50 text-primary-light' : ''}`}
            >
              {t('studies.hot')}
            </button>
            {user && (
              <button
                type="button"
                onClick={() => updateParam('author', isMyStudies ? null : 'me')}
                aria-pressed={isMyStudies}
                className={`ui-btn-secondary px-3 py-2 text-sm ${isMyStudies ? 'border-primary/50 text-primary-light' : ''}`}
              >
                {t('studies.my_studies')}
              </button>
            )}
            <div className="flex items-center gap-1" role="group" aria-label={t('studies.title')}>
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                aria-pressed={viewMode === 'grid'}
                aria-label={t('studies.grid_view')}
                className={`ui-btn-secondary px-2.5 py-2 text-xs ${viewMode === 'grid' ? 'border-primary/50 text-primary-light' : ''}`}
              >
                ▦
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                aria-pressed={viewMode === 'list'}
                aria-label={t('studies.list_view')}
                className={`ui-btn-secondary px-2.5 py-2 text-xs ${viewMode === 'list' ? 'border-primary/50 text-primary-light' : ''}`}
              >
                ☰
              </button>
            </div>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-text-bright">{heading}</h2>
          {authorParam && authorParam !== 'me' && (
            <button
              type="button"
              onClick={() => updateParam('author', null)}
              className="text-xs text-text-dim underline hover:text-text-bright"
            >
              {t('studies.all_studies')}
            </button>
          )}
        </div>

        <div aria-live="polite" className="mt-3">
          {query.isPending && items.length === 0 && (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" data-testid="study-list-loading">
              {Array.from({ length: 6 }).map((_, index) => (
                <div key={index} className="ui-card h-32 animate-pulse bg-surface-alt" />
              ))}
              <span className="sr-only">{t('studies.loading')}</span>
            </div>
          )}

          {query.isError && items.length === 0 && (
            <div className="ui-card flex flex-col items-start gap-3" role="alert">
              <p className="text-sm text-text-bright">{t('studies.error')}</p>
              <button type="button" onClick={() => void query.refetch()} className="ui-btn-secondary px-3 py-1.5 text-sm">
                {t('studies.retry')}
              </button>
            </div>
          )}

          {!query.isPending && !query.isError && items.length === 0 && (
            <div className="ui-card flex flex-col items-start gap-2" data-testid="study-list-empty">
              <h3 className="text-base font-semibold text-text-bright">
                {isMyStudies ? t('studies.empty_mine_title') : t('studies.empty_title')}
              </h3>
              <p className="text-sm text-text-dim">
                {isMyStudies ? t('studies.empty_mine_desc') : t('studies.empty_desc')}
              </p>
            </div>
          )}

          {items.length > 0 && (
            <div
              className={viewMode === 'grid' ? 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3' : 'flex flex-col gap-3'}
              data-testid="study-list"
            >
              {items.map((study) => (
                <StudyCard key={study.id} study={study} viewMode={viewMode} onAuthorClick={handleAuthorClick} />
              ))}
            </div>
          )}

          {hasMore && (
            <div className="mt-4 flex justify-center">
              <button
                type="button"
                onClick={() => setPage((current) => current + 1)}
                disabled={query.isFetching}
                className="ui-btn-secondary px-4 py-2 text-sm"
              >
                {query.isFetching ? t('studies.loading') : t('studies.load_more')}
              </button>
            </div>
          )}
        </div>
      </main>

      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="presentation">
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-study-title"
            className="w-full max-w-lg rounded-xl border border-border bg-surface p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 id="create-study-title" className="text-lg font-semibold text-text-bright">
                {t('studies.create_dialog_title')}
              </h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="ui-btn-secondary px-2 py-1 text-xs"
                aria-label={t('common.close')}
              >
                ✕
              </button>
            </div>
            <form onSubmit={(event) => void handleSubmit(event)} className="mt-4 flex flex-col gap-3">
              <label className="flex flex-col gap-1 text-sm">
                <span className="text-text-bright">{t('studies.name_label')}</span>
                <input
                  autoFocus
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  maxLength={120}
                  required
                  className="ui-input"
                  placeholder={t('studies.name_placeholder')}
                />
              </label>
              <fieldset className="flex flex-col gap-2 text-sm">
                <legend className="text-text-bright">{t('studies.visibility_label')}</legend>
                {(['private', 'unlisted', 'public'] as const).map((value) => (
                  <label key={value} className="flex items-start gap-2">
                    <input
                      type="radio"
                      name="study-visibility"
                      value={value}
                      checked={visibility === value}
                      onChange={() => setVisibility(value)}
                      className="mt-1"
                    />
                    <span>
                      <span className="block font-medium text-text-bright">{t(`studies.visibility_${value}`)}</span>
                      <span className="block text-xs text-text-dim">{t(`studies.visibility_${value}_help`)}</span>
                    </span>
                  </label>
                ))}
              </fieldset>
              <label className="flex flex-col gap-1 text-sm">
                <span className="text-text-bright">{t('studies.description_label')}</span>
                <textarea
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  maxLength={4000}
                  rows={3}
                  className="ui-input"
                  placeholder={t('studies.description_placeholder')}
                />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                <span className="text-text-bright">{t('studies.chapter_title_label')}</span>
                <input
                  value={chapterTitle}
                  onChange={(event) => setChapterTitle(event.target.value)}
                  maxLength={200}
                  className="ui-input"
                />
              </label>
              {formError && (
                <p className="text-sm text-danger" role="alert">{formError}</p>
              )}
              <div className="mt-1 flex justify-end gap-2">
                <button type="button" onClick={() => setCreateOpen(false)} className="ui-btn-secondary px-4 py-2 text-sm">
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={createStudy.isPending}
                  className="button-accent-contrast px-4 py-2 text-sm font-semibold"
                >
                  {createStudy.isPending ? t('studies.creating') : t('studies.create')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export function StudyEditorLink({ studyId }: { studyId: string }) {
  return <Link to={studyEditRoute(studyId)}>{studyId}</Link>;
}
