import { Component, type ErrorInfo, type ReactNode } from 'react';
import {
  attemptChunkReload,
  clearChunkReloadAttempts,
  isChunkLoadError,
} from '../lib/chunkLoadRecovery';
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

export default class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    if (isChunkLoadError(error)) {
      if (attemptChunkReload(error)) return;
    } else {
      clearChunkReloadAttempts();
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
      const isChunkError = this.state.error ? isChunkLoadError(this.state.error) : false;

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
                  clearChunkReloadAttempts();
                  this.setState({ hasError: false, error: null });
                  window.location.href = '/';
                }}
                className="ui-btn-primary w-full py-3 px-6 font-semibold"
              >
                {translate('common.back_home')}
              </button>
              <button type="button"
                onClick={() => {
                  clearChunkReloadAttempts();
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
