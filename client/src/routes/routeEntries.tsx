import { useTranslation } from '../lib/i18n';

export function RouteFallback() {
  const { t } = useTranslation();

  return (
    <div className="min-h-screen bg-surface flex items-center justify-center">
      <div className="text-center">
        <div className="inline-block w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mb-3" />
        <p className="text-text-dim text-sm">{t('common.loading')}</p>
      </div>
    </div>
  );
}
