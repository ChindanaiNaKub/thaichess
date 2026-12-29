import { Component, type ErrorInfo, type ReactNode } from 'react';
import { reportClientError } from '../lib/errorReporting';
import { translate } from '../lib/i18nRuntime';
import FriendlyErrorScreen from './FriendlyErrorScreen';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

const CHUNK_RELOAD_KEY = 'thaichess:chunk-reload-attempted';
const CHUNK_RELOAD_AT_KEY = 'thaichess:chunk-reload-attempted-at';
const CHUNK_RELOAD_COOLDOWN_MS = 10_000;
const FALLBACK_CHUNK_ERROR_SIGNATURE = 'unknown-chunk-load-error';

function isRecoverableChunkLoadError(error: Error): boolean {
  const message = error.message.toLowerCase();
  return (
    message.includes('dynamically imported module')
    || message.includes('failed to fetch dynamically imported module')
    || message.includes('importing a module script failed')
    || message.includes('loading module from')
    || message.includes('chunk')
  );
}

function getChunkLoadErrorSignature(error: Error): string {
  const urlMatch = error.message.match(/https?:\/\/[^\s)]+|\/assets\/[^\s)]+/i);
  const signature = urlMatch?.[0] ?? error.message.trim();
  return signature || FALLBACK_CHUNK_ERROR_SIGNATURE;
}

export function attemptChunkReload(error: Error): boolean {
  const errorSignature = getChunkLoadErrorSignature(error);
  const attemptedAt = Number(window.sessionStorage.getItem(CHUNK_RELOAD_AT_KEY) ?? 0);
  const recentlyRetried = window.sessionStorage.getItem(CHUNK_RELOAD_KEY) === errorSignature
    && Date.now() - attemptedAt < CHUNK_RELOAD_COOLDOWN_MS;
  if (recentlyRetried) return false;

  window.sessionStorage.setItem(CHUNK_RELOAD_KEY, errorSignature);
  window.sessionStorage.setItem(CHUNK_RELOAD_AT_KEY, String(Date.now()));
  window.location.reload();
  return true;
}

export function isChunkLoadError(error: Error): boolean {
  return isRecoverableChunkLoadError(error);
}

export default class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    if (isRecoverableChunkLoadError(error)) {
      if (attemptChunkReload(error)) return;
    } else {
      window.sessionStorage.removeItem(CHUNK_RELOAD_KEY);
      window.sessionStorage.removeItem(CHUNK_RELOAD_AT_KEY);
    }

    console.error('[ErrorBoundary] Caught error:', error, errorInfo);
    void reportClientError({
      source: 'react_error_boundary',
      error,
      componentStack: errorInfo.componentStack ?? undefined,
    });
  }

  render() {
    if (this.state.hasError) {
      const isChunkError = this.state.error ? isRecoverableChunkLoadError(this.state.error) : false;

      return (
        <FriendlyErrorScreen
          title={isChunkError ? translate('error_page.chunk_title') : translate('error_page.crash_title')}
          description={isChunkError ? translate('error_page.chunk_desc') : translate('error_page.crash_desc')}
          detail={this.state.error?.message || translate('error.unknown')}
          detailLabel={translate('error_page.detail_label')}
          actions={(
            <>
              <button type="button"
                onClick={() => {
                  window.sessionStorage.removeItem(CHUNK_RELOAD_KEY);
                  window.sessionStorage.removeItem(CHUNK_RELOAD_AT_KEY);
                  this.setState({ hasError: false, error: null });
                  window.location.href = '/';
                }}
                className="ui-btn-primary w-full py-3 px-6 font-semibold"
              >
                {translate('common.back_home')}
              </button>
              <button type="button"
                onClick={() => {
                  window.sessionStorage.removeItem(CHUNK_RELOAD_KEY);
                  window.sessionStorage.removeItem(CHUNK_RELOAD_AT_KEY);
                  window.location.reload();
                }}
                className="ui-btn-secondary w-full py-2.5 px-6 font-medium"
              >
                {translate('error.reload_page')}
              </button>
              <a
                href="https://github.com/ChindanaiNaKub/markrukthai/issues/new?template=bug_report.md"
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-primary hover:text-primary-light underline"
              >
                {translate('error.report_bug')}
              </a>
            </>
          )}
        />
      );
    }

    return this.props.children;
  }
}
