import { Link } from 'react-router-dom';
import { useTranslation } from '../lib/i18n';
import { routes } from '../lib/routes';
import FriendlyErrorScreen from './FriendlyErrorScreen';

export default function NotFoundPage() {
  const { t } = useTranslation();

  return (
    <FriendlyErrorScreen
      code="404"
      title={t('error_page.not_found_title')}
      description={t('error_page.not_found_desc')}
      chrome
      actions={(
        <>
          <Link
            to={routes.home}
            className="ui-btn-primary min-h-11 w-full py-3 px-6 font-semibold"
          >
            {t('common.back_home')}
          </Link>
          <Link
            to={routes.puzzles}
            className="ui-btn-secondary min-h-11 w-full py-2.5 px-6 font-medium"
          >
            {t('error_page.play_puzzle')}
          </Link>
        </>
      )}
    />
  );
}
