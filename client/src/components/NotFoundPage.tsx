import { Link } from 'react-router-dom';
import { useTranslation } from '../lib/i18n';
import { routes } from '../lib/routes';

export default function NotFoundPage() {
  const { t } = useTranslation();

  return (
    <main id="main-content" className="flex-1 flex flex-col items-center justify-center text-center px-4 py-16">
      <p className="text-5xl font-bold text-primary mb-3">404</p>
      <h1 className="text-xl font-semibold text-text-bright mb-2">{t('not_found.title')}</h1>
      <p className="text-text-dim max-w-sm mb-6">
        {t('not_found.desc')}
      </p>
      <Link
        to={routes.home}
        className="px-5 py-2.5 rounded-lg bg-primary text-white font-medium hover:opacity-90 transition-opacity"
      >
        {t('common.back_home')}
      </Link>
    </main>
  );
}
