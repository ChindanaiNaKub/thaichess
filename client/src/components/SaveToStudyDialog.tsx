import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { canEditStudy, type StudyDetails, type StudyMoveNode, type StudyVisibility } from '@shared/study';
import { useTranslation } from '../lib/i18n';
import { studyChapterRoute } from '../lib/routes';
import {
  fetchStudyDetails,
  fetchStudyList,
  StudyApiError,
  useCreateChapterMutation,
  useCreateStudyMutation,
} from '../queries/studies';

export interface SaveToStudyDraft {
  source: 'edit' | 'game';
  title: string;
  position: string;
  counting: string | null;
  tags?: Record<string, string>;
  tree: StudyMoveNode[];
}

interface SaveToStudyDialogProps {
  open: boolean;
  draft: SaveToStudyDraft | null;
  onClose: () => void;
}

export default function SaveToStudyDialog({ open, draft, onClose }: SaveToStudyDialogProps) {
  const { t } = useTranslation();
  const [selectedStudyId, setSelectedStudyId] = useState<string>('');
  const [newName, setNewName] = useState('');
  const [newVisibility, setNewVisibility] = useState<StudyVisibility>('private');
  const [chapterTitle, setChapterTitle] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState<{ studyId: string; chapterId: string } | null>(null);

  const editableStudiesQuery = useQuery({
    queryKey: ['studies', 'mine', 'editable'],
    enabled: open,
    staleTime: 1000 * 30,
    queryFn: async () => {
      const list = await fetchStudyList({ author: 'me', limit: 50 });
      const details = await Promise.all(
        list.items.map((item) => fetchStudyDetails(item.id).catch(() => null)),
      );
      return details.filter((item): item is StudyDetails => Boolean(item && canEditStudy(item.callerRole)));
    },
  });

  const createStudy = useCreateStudyMutation();
  const createChapter = useCreateChapterMutation(selectedStudyId);

  useEffect(() => {
    if (!open || !draft) return;
    setChapterTitle(draft.title);
    setError('');
    setSuccess(null);
    setNewName('');
    setNewVisibility('private');
  }, [open, draft]);

  useEffect(() => {
    if (!open) return;
    if (editableStudiesQuery.data && editableStudiesQuery.data.length > 0 && !selectedStudyId) {
      setSelectedStudyId(editableStudiesQuery.data[0].id);
    }
  }, [open, editableStudiesQuery.data, selectedStudyId]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open || !draft) return null;

  const isNewStudy = selectedStudyId === '';

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    const title = chapterTitle.trim();
    if (!title) {
      setError(t('studies.save_chapter_title_required'));
      return;
    }
    if (isNewStudy && !newName.trim()) {
      setError(t('studies.save_new_study_required'));
      return;
    }

    const chapterPayload = {
      title: title.slice(0, 200),
      source: draft.source,
      position: draft.position,
      counting: draft.counting,
      orientation: 'white' as const,
      tags: draft.tags ?? {},
      tree: draft.tree,
    };

    try {
      if (isNewStudy) {
        const created = await createStudy.mutateAsync({
          name: newName.trim().slice(0, 120),
          visibility: newVisibility,
          chapter: chapterPayload,
        });
        const createdChapter = created.chapters[0];
        if (createdChapter) {
          setSuccess({ studyId: created.id, chapterId: createdChapter.id });
        }
      } else {
        const result = await createChapter.mutateAsync(chapterPayload);
        setSuccess({ studyId: selectedStudyId, chapterId: result.chapter.id });
      }
    } catch (err) {
      if (err instanceof StudyApiError) {
        setError(err.message);
      } else {
        setError(t('studies.save_error'));
      }
    }
  };

  const pending = createStudy.isPending || createChapter.isPending;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="presentation">
      <div role="dialog" aria-modal="true" aria-labelledby="save-to-study-title" className="w-full max-w-lg rounded-xl border border-border bg-surface p-5 shadow-2xl">
        <div className="flex items-center justify-between gap-2">
          <h2 id="save-to-study-title" className="text-lg font-semibold text-text-bright">{t('studies.save_dialog_title')}</h2>
          <button type="button" onClick={onClose} className="ui-btn-secondary px-2 py-1 text-xs" aria-label={t('common.close')}>✕</button>
        </div>

        {success ? (
          <div className="mt-4 flex flex-col gap-3">
            <p className="text-sm text-text-bright">{t('studies.save_success')}</p>
            <div className="flex gap-2">
              <Link to={studyChapterRoute(success.studyId, success.chapterId)} className="button-accent-contrast px-3 py-1.5 text-sm font-semibold">
                {t('studies.save_open_chapter')}
              </Link>
              <button type="button" onClick={onClose} className="ui-btn-secondary px-3 py-1.5 text-sm">
                {t('common.close')}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={(event) => void handleSubmit(event)} className="mt-4 flex flex-col gap-3">
            <label className="flex flex-col gap-1 text-sm">
              <span className="text-text-bright">{t('studies.save_choose_study')}</span>
              <select
                value={selectedStudyId}
                onChange={(event) => setSelectedStudyId(event.target.value)}
                className="ui-input"
              >
                {editableStudiesQuery.data?.map((study) => (
                  <option key={study.id} value={study.id}>{study.name}</option>
                ))}
                <option value="">{t('studies.save_create_new')}</option>
              </select>
            </label>

            {isNewStudy && (
              <>
                <label className="flex flex-col gap-1 text-sm">
                  <span className="text-text-bright">{t('studies.name_label')}</span>
                  <input
                    value={newName}
                    onChange={(event) => setNewName(event.target.value)}
                    maxLength={120}
                    className="ui-input"
                    placeholder={t('studies.name_placeholder')}
                  />
                </label>
                <label className="flex flex-col gap-1 text-sm">
                  <span className="text-text-bright">{t('studies.visibility_label')}</span>
                  <select
                    value={newVisibility}
                    onChange={(event) => setNewVisibility(event.target.value as StudyVisibility)}
                    className="ui-input"
                  >
                    <option value="private">{t('studies.visibility_private')}</option>
                    <option value="unlisted">{t('studies.visibility_unlisted')}</option>
                    <option value="public">{t('studies.visibility_public')}</option>
                  </select>
                </label>
              </>
            )}

            <label className="flex flex-col gap-1 text-sm">
              <span className="text-text-bright">{t('studies.save_chapter_title')}</span>
              <input
                value={chapterTitle}
                onChange={(event) => setChapterTitle(event.target.value)}
                maxLength={200}
                className="ui-input"
              />
            </label>

            {editableStudiesQuery.data && editableStudiesQuery.data.length === 0 && (
              <p className="text-xs text-text-dim">{t('studies.save_no_studies')}</p>
            )}

            {error && <p className="text-sm text-danger" role="alert">{error}</p>}

            <div className="flex justify-end gap-2">
              <button type="button" onClick={onClose} className="ui-btn-secondary px-4 py-2 text-sm">{t('common.cancel')}</button>
              <button type="submit" disabled={pending} className="button-accent-contrast px-4 py-2 text-sm font-semibold">
                {pending ? t('studies.save_saving') : t('studies.save_submit')}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
