import { useEffect, useState } from 'react';
import { useTranslation } from '../lib/i18n';
import {
  getInstallPrompt,
  isIosSafari,
  isStandaloneApp,
  promptInstall,
  subscribeInstallPrompt,
} from '../lib/pwaInstall';

export default function InstallAppButton({ className = '' }: { className?: string }) {
  const { t } = useTranslation();
  const [hasPrompt, setHasPrompt] = useState(() => Boolean(getInstallPrompt()));
  const [ios, setIos] = useState(false);
  const [standalone, setStandalone] = useState(true);
  const [showHelp, setShowHelp] = useState(false);

  useEffect(() => {
    setHasPrompt(Boolean(getInstallPrompt()));
    setIos(isIosSafari());
    setStandalone(isStandaloneApp());
    return subscribeInstallPrompt(() => setHasPrompt(Boolean(getInstallPrompt())));
  }, []);

  if (standalone || (!hasPrompt && !ios)) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => {
          if (hasPrompt) {
            void promptInstall();
            return;
          }
          setShowHelp(true);
        }}
        className={`ui-btn-secondary min-h-11 px-3 py-2 text-xs sm:text-sm ${className}`}
      >
        {t('pwa.install_app')}
      </button>
      {showHelp && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t('pwa.install_app')}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setShowHelp(false)}
        >
          <div
            className="ui-card w-full max-w-sm p-5"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 className="text-base font-bold text-text-bright">{t('pwa.install_app')}</h2>
            <p className="mt-2 text-sm leading-6 text-text">{t('pwa.ios_help')}</p>
            <p className="mt-2 text-sm leading-6 text-text">{t('pwa.android_help')}</p>
            <button
              type="button"
              onClick={() => setShowHelp(false)}
              className="ui-btn-secondary mt-4 min-h-11 w-full px-3 py-2 text-sm"
            >
              {t('common.close')}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
