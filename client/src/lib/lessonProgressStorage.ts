import { readLocalStorage } from './safeStorage';

export const LESSON_PROGRESS_STORAGE_KEY = 'makrukLessonProgressGuest';

export function hasStoredLessonRecords(): boolean {
  const raw = readLocalStorage(LESSON_PROGRESS_STORAGE_KEY);
  if (!raw) return false;
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0;
  } catch {
    return false;
  }
}
