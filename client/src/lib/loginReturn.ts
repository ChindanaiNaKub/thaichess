import { routes } from './routes';

export const LOGIN_RETURN_PARAM = 'returnTo';

export function isSafeReturnTo(value: string | null | undefined): value is string {
  if (!value) return false;
  if (!value.startsWith('/')) return false;
  if (value.startsWith('//')) return false;
  if (value.startsWith('/\\')) return false;
  return true;
}

export function buildLoginRoute(returnTo?: string | null): string {
  if (!isSafeReturnTo(returnTo)) return routes.login;
  return `${routes.login}?${LOGIN_RETURN_PARAM}=${encodeURIComponent(returnTo)}`;
}

export function readLoginReturnTo(search: URLSearchParams | string): string | null {
  const params = typeof search === 'string' ? new URLSearchParams(search) : search;
  const raw = params.get(LOGIN_RETURN_PARAM);
  return isSafeReturnTo(raw) ? raw : null;
}

const POST_LOGIN_RETURN_KEY = 'postLoginReturn';

export function setPostLoginReturn(returnTo: string): void {
  if (!isSafeReturnTo(returnTo) || typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(POST_LOGIN_RETURN_KEY, returnTo);
  } catch {
    // Storage may be unavailable; the login page itself still honours returnTo.
  }
}

export function consumePostLoginReturn(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(POST_LOGIN_RETURN_KEY);
    window.sessionStorage.removeItem(POST_LOGIN_RETURN_KEY);
    return isSafeReturnTo(raw) ? raw : null;
  } catch {
    return null;
  }
}
