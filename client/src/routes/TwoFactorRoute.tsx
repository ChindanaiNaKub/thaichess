import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authClient } from '../lib/authClient';
import { useTranslation } from '../lib/i18n';
import { routes } from '../lib/routes';
import Header from '../components/Header';

type VerificationMode = 'totp' | 'backup';

function getErrorKey(error: unknown): string {
  const message = error && typeof error === 'object' && 'message' in error && typeof error.message === 'string'
    ? error.message.toLowerCase()
    : '';

  if (message.includes('cookie') || message.includes('expired')) {
    return 'two_factor.challenge_expired';
  }
  if (message.includes('code')) {
    return 'two_factor.invalid_code';
  }
  return 'two_factor.failed';
}

export default function TwoFactorRoute() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [mode, setMode] = useState<VerificationMode>('totp');
  const [code, setCode] = useState('');
  const [trustDevice, setTrustDevice] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      const response = mode === 'totp'
        ? await authClient.twoFactor.verifyTotp({ code, trustDevice })
        : await authClient.twoFactor.verifyBackupCode({ code, trustDevice });

      if (response.error) {
        throw response.error;
      }

      void navigate(routes.account, { replace: true });
    } catch (nextError) {
      setError(t(getErrorKey(nextError)));
    } finally {
      setSubmitting(false);
    }
  }

  const title = mode === 'totp' ? t('two_factor.title_totp') : t('two_factor.title_backup');
  const label = mode === 'totp' ? t('two_factor.label_totp') : t('two_factor.label_backup');
  const helper = mode === 'totp'
    ? t('two_factor.helper_totp')
    : t('two_factor.helper_backup');

  return (
    <div className="min-h-screen bg-surface">
      <Header />
      <main id="main-content" className="px-4 py-12">
      <div className="mx-auto max-w-md rounded-panel border border-border bg-surface-alt p-6 shadow-overlay sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-primary-light">
          {t('two_factor.eyebrow')}
        </p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-text-bright">
          {title}
        </h1>
        <p className="mt-3 text-sm leading-6 text-text-dim">
          {helper}
        </p>

        <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
          <label htmlFor="two-factor-code" className="block">
            <span className="mb-2 block text-sm font-medium text-text-bright">{label}</span>
            <input
              id="two-factor-code"
              autoComplete="one-time-code"
              className="ui-input"
              inputMode={mode === 'totp' ? 'numeric' : 'text'}
              onChange={(event) => setCode(event.target.value)}
              placeholder={mode === 'totp' ? '123456' : 'XXXX-XXXX'}
              value={code}
            />
          </label>

          <label className="flex items-center gap-3 text-sm text-text-bright">
            <input
              checked={trustDevice}
              className="ui-checkbox"
              onChange={(event) => setTrustDevice(event.target.checked)}
              type="checkbox"
            />
            {t('two_factor.trust_device')}
          </label>

          {error ? <p className="text-sm text-danger">{error}</p> : null}

          <button
            className="w-full rounded-card bg-primary py-3 text-sm font-semibold text-on-action transition-colors hover:bg-primary-light disabled:opacity-60"
            disabled={submitting || code.trim().length === 0}
            type="submit"
          >
            {submitting ? t('two_factor.verifying') : t('two_factor.verify')}
          </button>
        </form>

        <button
          className="mt-4 text-sm font-semibold text-primary-light transition-colors hover:text-primary"
          onClick={() => {
            setMode((current) => current === 'totp' ? 'backup' : 'totp');
            setCode('');
            setError('');
          }}
          type="button"
        >
          {mode === 'totp' ? t('two_factor.use_backup') : t('two_factor.use_totp')}
        </button>
        <div className="mt-6 text-center">
          <Link
            to={routes.login}
            className="text-sm font-semibold text-text-dim transition-colors hover:text-text-bright"
          >
            {t('two_factor.back_to_sign_in')}
          </Link>
        </div>
      </div>
      </main>
    </div>
  );
}
