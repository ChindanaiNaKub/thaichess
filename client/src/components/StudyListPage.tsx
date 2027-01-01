import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import type { StudySummary, StudyVisibility } from '@shared/study';
import Header from './Header';
import { useAuth } from '../lib/auth';
import { useTranslation } from '../lib/i18n';
import { routes, studyEditRoute, studyRoute } from '../lib/routes';
import { StudyApiError, useCreateStudyMutation, studyListQueryOptions } from '../queries/studies';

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
          <Link
            to={`${routes.studies}?author=${encodeURIComponent(study.ownerId)}`}
            onClick={() => onAuthorClick(study.ownerId)}
            className="font-medium text-text-bright underline-offset-2 hover:text-primary-light hover:underline"
          >
            {study.ownerUsername}
          </Link>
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
                className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-border bg-surface-alt text-[0.625rem] font-semibold text-text-bright"
                title={study.memberPreview[index]}
              >
                {initial}
              </span>
            ))}
          </span>
        )}
        <span className="rounded-full border border-border px-2 py-0.5 text-[0.625rem] uppercase tracking-wide text-text-dim">
          {t(`studies.visibility_${study.visibility}`)}
        </span>
      </div>
    </article>
  );
}

function CreateStudyDialog({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (studyId: string) => void;
}) {
  const { t } = useTranslation();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const createStudy = useCreateStudyMutation();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [visibility, setVisibility] = useState<StudyVisibility>('private');
  const [chapterTitle, setChapterTitle] = useState('Chapter 1');
  const [formError, setFormError] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (typeof dialog.showModal === 'function') {
      try {
        dialog.showModal();
      } catch {
        dialog.setAttribute('open', '');
      }
    } else {
      dialog.setAttribute('open', '');
    }
  }, []);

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
      onCreated(created.id);
    } catch (error) {
      if (error instanceof StudyApiError) {
        setFormError(error.message);
      } else {
        setFormError(t('studies.error'));
      }
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="create-study-title"
      aria-modal="true"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="m-auto w-full max-w-lg rounded-xl border border-border bg-surface p-5 shadow-2xl backdrop:bg-black/60"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 id="create-study-title" className="text-lg font-semibold text-text-bright">
          {t('studies.create_dialog_title')}
        </h2>
        <button
          type="button"
          onClick={onClose}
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
          <button type="button" onClick={onClose} className="ui-btn-secondary px-4 py-2 text-sm">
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
    </dialog>
  );
}

function StudyListBody({
  isPending,
  isError,
  isFetching,
  isMyStudies,
  items,
  hasMore,
  viewMode,
  onRetry,
  onLoadMore,
  onAuthorClick,
}: {
  isPending: boolean;
  isError: boolean;
  isFetching: boolean;
  isMyStudies: boolean;
  items: StudySummary[];
  hasMore: boolean;
  viewMode: 'grid' | 'list';
  onRetry: () => void;
  onLoadMore: () => void;
  onAuthorClick: (ownerId: string) => void;
}) {
  const { t } = useTranslation();
  return (
    <div aria-live="polite" className="mt-3">
      {isPending && items.length === 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" data-testid="study-list-loading">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="ui-card h-32 animate-pulse bg-surface-alt" />
          ))}
          <span className="sr-only">{t('studies.loading')}</span>
        </div>
      )}

      {isError && items.length === 0 && (
        <div className="ui-card flex flex-col items-start gap-3" role="alert">
          <p className="text-sm text-text-bright">{t('studies.error')}</p>
          <button type="button" onClick={onRetry} className="ui-btn-secondary px-3 py-1.5 text-sm">
            {t('studies.retry')}
          </button>
        </div>
      )}

      {!isPending && !isError && items.length === 0 && (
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
            <StudyCard key={study.id} study={study} viewMode={viewMode} onAuthorClick={onAuthorClick} />
          ))}
        </div>
      )}

      {hasMore && (
        <div className="mt-4 flex justify-center">
          <button
            type="button"
            onClick={onLoadMore}
            disabled={isFetching}
            className="ui-btn-secondary px-4 py-2 text-sm"
          >
            {isFetching ? t('studies.loading') : t('studies.load_more')}
          </button>
        </div>
      )}
    </div>
  );
}

function StudyListResults({
  q,
  hot,
  author,
  viewMode,
  onAuthorClick,
  onClearAuthor,
}: {
  q: string;
  hot: boolean;
  author: string;
  viewMode: 'grid' | 'list';
  onAuthorClick: (ownerId: string) => void;
  onClearAuthor: () => void;
}) {
  const { t } = useTranslation();
  const [page, setPage] = useState(0);
  const [items, setItems] = useState<StudySummary[]>([]);
  const isMyStudies = author === 'me';

  const listParams = useMemo(() => ({
    q: q || undefined,
    hot,
    author: author || undefined,
    limit: PAGE_SIZE,
    offset: page * PAGE_SIZE,
  }), [q, hot, author, page]);

  const query = useQuery(studyListQueryOptions(listParams));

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
  const heading = isMyStudies
    ? t('studies.my_studies')
    : author
      ? t('studies.author_studies', { username: items[0]?.ownerUsername ?? author })
      : t('studies.all_studies');

  return (
    <>
      <div className="mt-4 flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-text-bright">{heading}</h2>
        {author && author !== 'me' && (
          <button
            type="button"
            onClick={onClearAuthor}
            className="text-xs text-text-dim underline hover:text-text-bright"
          >
            {t('studies.all_studies')}
          </button>
        )}
      </div>

      <StudyListBody
        isPending={query.isPending}
        isError={query.isError}
        isFetching={query.isFetching}
        isMyStudies={isMyStudies}
        items={items}
        hasMore={hasMore}
        viewMode={viewMode}
        onRetry={() => void query.refetch()}
        onLoadMore={() => setPage((current) => current + 1)}
        onAuthorClick={onAuthorClick}
      />
    </>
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
  const [createOpen, setCreateOpen] = useState(false);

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
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timeout);
  }, [searchInput, qParam, searchParams, setSearchParams]);

  useEffect(() => {
    try {
      window.localStorage.setItem(VIEW_MODE_KEY, viewMode);
    } catch {
      // Storage can be unavailable in restricted browsing modes.
    }
  }, [viewMode]);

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
    setCreateOpen(true);
  };

  const handleAuthorClick = (ownerId: string) => {
    updateParam('author', ownerId);
  };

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

        <StudyListResults
          key={`${qParam}|${hot}|${authorParam}`}
          q={qParam}
          hot={hot}
          author={authorParam}
          viewMode={viewMode}
          onAuthorClick={handleAuthorClick}
          onClearAuthor={() => updateParam('author', null)}
        />
      </main>

      {createOpen && (
        <CreateStudyDialog
          onClose={() => setCreateOpen(false)}
          onCreated={(studyId) => {
            setCreateOpen(false);
            void navigate(studyRoute(studyId));
          }}
        />
      )}
    </div>
  );
}

export function StudyEditorLink({ studyId }: { studyId: string }) {
  return <Link to={studyEditRoute(studyId)}>{studyId}</Link>;
}
