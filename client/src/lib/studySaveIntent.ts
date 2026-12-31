const PENDING_STUDY_SAVE_KEY = 'pending-study-save';

function canUseSessionStorage(): boolean {
  return typeof window !== 'undefined' && typeof window.sessionStorage !== 'undefined';
}

export function markPendingStudySave(): void {
  if (!canUseSessionStorage()) return;
  try {
    window.sessionStorage.setItem(PENDING_STUDY_SAVE_KEY, '1');
  } catch {
    // Storage may be unavailable; signing in still preserves the line via the URL.
  }
}

export function consumePendingStudySave(): boolean {
  if (!canUseSessionStorage()) return false;
  try {
    const pending = window.sessionStorage.getItem(PENDING_STUDY_SAVE_KEY) === '1';
    if (pending) window.sessionStorage.removeItem(PENDING_STUDY_SAVE_KEY);
    return pending;
  } catch {
    return false;
  }
}

export function clearPendingStudySave(): void {
  if (!canUseSessionStorage()) return;
  try {
    window.sessionStorage.removeItem(PENDING_STUDY_SAVE_KEY);
  } catch {
    // Ignore storage failures.
  }
}
