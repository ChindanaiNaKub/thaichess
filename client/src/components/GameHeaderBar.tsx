import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from '../lib/i18n';
import { routes } from '../lib/routes';
import BrandLogo from './BrandLogo';

interface GameHeaderBarProps {
  meta: ReactNode;
  onHome: () => void;
}

export default function GameHeaderBar({ meta, onHome }: GameHeaderBarProps) {
  const { t, lang, setLang } = useTranslation();
  const [fullscreen, setFullscreen] = useState(false);

  useEffect(() => {
    const onChange = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else if (document.documentElement.requestFullscreen) {
      void document.documentElement.requestFullscreen();
    }
  };

  return (
    <header className="bg-surface-alt/95 border-b border-border shrink-0">
      <div className="max-w-[1240px] mx-auto px-3 sm:px-4 py-2 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <button type="button" onClick={onHome} className="flex items-center gap-2 hover:opacity-80 transition-opacity min-w-0">
            <BrandLogo size={26} />
            <h1 className="text-base font-bold text-text-bright tracking-tight">{t('app.name')}</h1>
          </button>
          <button
            type="button"
            onClick={onHome}
            aria-label={t('common.back_home')}
            className="ui-btn-secondary hidden min-h-8 items-center px-2 py-1 text-xs sm:inline-flex"
          >
            ← {t('common.back_home')}
          </button>
        </div>
        <nav className="hidden items-center gap-3 text-xs text-text-dim md:flex" aria-label={t('header.menu')}>
          <Link to={routes.home} className="hover:text-text-bright">{t('nav.play')}</Link>
          <Link to={routes.lessons} className="hover:text-text-bright">{t('nav.lessons')}</Link>
          <Link to={routes.puzzles} className="hover:text-text-bright">{t('nav.puzzles')}</Link>
          <Link to={routes.analysisRoot} className="hover:text-text-bright">{t('nav.tools')}</Link>
        </nav>
        <div className="flex items-center gap-1.5 text-xs text-text-dim flex-wrap justify-end">
          {meta}
          <button
            type="button"
            onClick={toggleFullscreen}
            className="ui-btn-secondary inline-flex min-h-8 items-center justify-center px-2 py-1 text-xs"
            title={fullscreen ? t('game.exit_fullscreen') : t('game.fullscreen')}
            aria-label={fullscreen ? t('game.exit_fullscreen') : t('game.fullscreen')}
          >
            {fullscreen ? '⤡' : '⤢'}
          </button>
          <button
            type="button"
            onClick={() => setLang(lang === 'en' ? 'th' : 'en')}
            className="ui-btn-secondary inline-flex min-h-8 items-center justify-center px-2 py-1 text-xs"
            title={lang === 'en' ? t('header.switch_to_th') : t('header.switch_to_en')}
          >
            {t('lang.switch')}
          </button>
        </div>
      </div>
    </header>
  );
}
