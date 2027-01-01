import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react';

let pendingHeadingFocus = false;
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { useTranslation } from '../lib/i18n';
import { routes } from '../lib/routes';
import { usePrefetchQueries } from '../hooks/usePrefetchQueries';
import { routePrefetchHandlers } from '../lib/routePrefetch';
import BrandLogo from './BrandLogo';
import AppearanceSettingsButton from './AppearanceSettingsButton';
import InstallAppButton from './InstallAppButton';
import DailyStreakBadge from './DailyStreakBadge';

type NavKey = 'play' | 'watch' | 'lessons' | 'puzzles' | 'games' | 'about' | 'tools' | 'studies';

interface HeaderProps {
  active?: 'play' | 'watch' | 'lessons' | 'puzzles' | 'games' | 'about' | 'tools' | 'studies' | null;
  subtitle?: string;
  right?: ReactNode;
}

function MobileMenuSection({
  active,
  user,
  loading,
  onNavigate,
  headerHeight,
}: {
  active?: HeaderProps['active'];
  user: ReturnType<typeof useAuth>['user'];
  loading: boolean;
  onNavigate: (path: string) => void;
  headerHeight: number;
}) {
  const { t, lang, setLang } = useTranslation();
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const editorPath = `${routes.analysisRoot}?mode=editor`;

  const mobileNavItem = (key: NavKey, path: string, label: string) => (
    <button type="button"
      key={`${key}:${path}`}
      onClick={() => onNavigate(path)}
      {...routePrefetchHandlers(path)}
      aria-current={active === key ? 'page' : undefined}
      className={`
        ui-btn-secondary min-h-11 px-3 py-2 text-left text-sm
        ${active === key
          ? 'border-primary/40 bg-primary/12 text-primary-light'
          : ''
        }
      `}
    >
      {label}
    </button>
  );

  return (
    <div
      id="mobile-site-menu"
      data-testid="mobile-menu-panel"
      className="fixed inset-x-0 z-30 max-h-[calc(100dvh-3.5rem)] overflow-y-auto overscroll-contain border-t border-border bg-surface-alt/95 shadow-xl @min-[48rem]:hidden"
      style={{ top: headerHeight, maxHeight: `calc(100dvh - ${headerHeight}px)` }}
    >
      <div className="ui-page flex flex-col gap-3 py-4">
        {active !== undefined && (
          <nav className="flex flex-col gap-3" aria-label={t('header.menu')}>
            <button
              type="button"
              onClick={() => onNavigate(`${routes.quickPlay}?autostart=1`)}
              {...routePrefetchHandlers(routes.quickPlay)}
              className="button-accent-contrast w-full px-4 py-3 text-sm font-bold"
            >
              {t('home.quick_play')}
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button type="button"
                onClick={() => onNavigate(routes.bot)}
                {...routePrefetchHandlers(routes.bot)}
                className="ui-btn-secondary min-h-11 px-3 py-2 text-left text-sm"
              >
                {t('nav.bot')}
              </button>
              {mobileNavItem('lessons', routes.lessons, t('nav.lessons'))}
            </div>

            <div>
              <p className="ui-eyebrow text-text-dim">{t('nav.group_practice')}</p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {mobileNavItem('puzzles', routes.puzzles, t('nav.puzzles'))}
                {mobileNavItem('puzzles', routes.dailyPuzzle, t('nav.puzzles_daily'))}
                {mobileNavItem('puzzles', routes.puzzleStreak, t('nav.puzzles_streak'))}
                {mobileNavItem('puzzles', routes.coordinateTraining, t('nav.coordinate'))}
              </div>
            </div>

            <div>
              <p className="ui-eyebrow text-text-dim">{t('nav.group_watch_tools')}</p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {mobileNavItem('watch', routes.watch, t('nav.watch'))}
                {mobileNavItem('tools', routes.analysisRoot, t('nav.tools_analysis'))}
              </div>
              <div className="mt-2 overflow-hidden rounded-lg border border-border">
                <button
                  type="button"
                  onClick={() => setMobileMoreOpen((open) => !open)}
                  aria-expanded={mobileMoreOpen}
                  className="flex w-full items-center justify-between bg-surface px-3 py-2 text-left text-sm text-text-bright"
                >
                  <span>{t('nav.group_more_tools')}</span>
                  <span className="text-xs text-text-dim" aria-hidden>
                    {mobileMoreOpen ? '−' : '+'}
                  </span>
                </button>
                {mobileMoreOpen && (
                  <div className="grid grid-cols-2 gap-2 border-t border-border bg-surface-alt p-2">
                    {mobileNavItem('tools', editorPath, t('nav.tools_editor'))}
                    {mobileNavItem('tools', routes.gameDatabase, t('nav.database'))}
                    {mobileNavItem('tools', routes.openingExplorer, t('nav.openings'))}
                    {mobileNavItem('games', routes.games, t('nav.games'))}
                    {mobileNavItem('studies', routes.studies, t('nav.studies'))}
                    <button
                      type="button"
                      onClick={() => onNavigate(routes.about)}
                      {...routePrefetchHandlers(routes.about)}
                      className="ui-btn-secondary min-h-11 px-3 py-2 text-left text-sm"
                    >
                      {t('nav.about')}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </nav>
        )}

        <div className="grid gap-2">
          {!loading && (
            user ? (
              <>
                {user.role === 'admin' && (
                  <button
                    type="button"
                    onClick={() => onNavigate('/feedback')}
                    className="ui-btn-secondary inline-flex min-h-11 items-center justify-center px-3 text-sm"
                  >
                    {t('header.admin')}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onNavigate(routes.account)}
                  {...routePrefetchHandlers(routes.account)}
                  className="ui-btn-secondary inline-flex min-h-11 items-center justify-center px-3 text-sm"
                >
                  {user.username || user.email.split('@')[0]}
                </button>
                <DailyStreakBadge className="h-9 justify-center px-3 text-sm" />
              </>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate(routes.login)}
                {...routePrefetchHandlers(routes.login)}
                className="ui-btn-secondary inline-flex min-h-11 items-center justify-center px-3 text-sm font-semibold"
              >
                {t('header.sign_in')}
              </button>
            )
          )}

          <InstallAppButton className="w-full justify-center" />

          <AppearanceSettingsButton className="w-full justify-center" />

          <button type="button"
            onClick={() => setLang(lang === 'en' ? 'th' : 'en')}
            className="ui-btn-secondary inline-flex min-h-11 items-center justify-center px-3 text-sm"
            title={lang === 'en' ? t('header.switch_to_th') : t('header.switch_to_en')}
          >
            {t('lang.switch')}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Header({ active, subtitle, right }: HeaderProps) {
  const navigate = useNavigate();
  const { t, lang, setLang } = useTranslation();
  const { user, loading } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [puzzleMenuOpen, setPuzzleMenuOpen] = useState(false);
  const [toolsMenuOpen, setToolsMenuOpen] = useState(false);
  const [headerHeight, setHeaderHeight] = useState(57);
  const headerRef = useRef<HTMLElement>(null);
  const menuToggleRef = useRef<HTMLButtonElement>(null);
  const { prefetchLeaderboard, prefetchFeedback } = usePrefetchQueries();

  const location = useLocation();

  useLayoutEffect(() => {
    const node = headerRef.current;
    if (!node) return;
    const measure = () => {
      const rect = node.getBoundingClientRect();
      const height = Math.round(rect.height);
      if (height > 0) setHeaderHeight(height);
      const rootFontSize = Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      if (rect.width >= 48 * rootFontSize) setMenuOpen(false);
    };
    measure();
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    observer?.observe(node);
    window.addEventListener('resize', measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setMenuOpen(false);
      menuToggleRef.current?.focus();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  useEffect(() => {
    if (!pendingHeadingFocus) return;
    pendingHeadingFocus = false;
    const focusHeading = () => {
      const heading = document.querySelector<HTMLElement>('main h1, h1');
      if (!heading) return;
      if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1');
      heading.focus({ preventScroll: true });
    };
    focusHeading();
    window.requestAnimationFrame(focusHeading);
  }, [location.pathname, location.search]);

  const handleNavigate = (path: string) => {
    pendingHeadingFocus = true;
    setMenuOpen(false);
    setPuzzleMenuOpen(false);
    setToolsMenuOpen(false);
    void navigate(path);
  };

  const toggleMobileMenu = () => {
    if (menuOpen) {
      setMenuOpen(false);
      return;
    }
    setMenuOpen(true);
  };

  const navItem = (key: NavKey, path: string, label: string, onHover?: () => void) => {
    const isActive = active === key || (key === 'tools' && active === 'watch');
    return (
    <button type="button"
      key={key}
      onClick={() => handleNavigate(path)}
      onMouseEnter={() => {
        routePrefetchHandlers(path).onMouseEnter();
        onHover?.();
      }}
      onFocus={() => {
        routePrefetchHandlers(path).onFocus();
        onHover?.();
      }}
      onTouchStart={() => routePrefetchHandlers(path).onTouchStart()}
      aria-current={isActive ? 'page' : undefined}
      className={`
        relative inline-flex min-h-11 items-center px-0.5 text-sm transition-colors duration-150 @min-[64rem]:px-1
        ${isActive
          ? 'text-primary font-semibold'
          : 'text-text-dim hover:text-text-bright'
        }
      `}
    >
      {label}
      {isActive && (
        <span className="absolute -bottom-2.5 left-0 right-0 h-0.5 bg-primary rounded-full" />
      )}
    </button>
    );
  };

  const dropdownMenuItem = (key: string, path: string, label: string, disabled = false) => (
    <button type="button"
      key={key}
      onClick={() => {
        if (!disabled) handleNavigate(path);
      }}
      {...(!disabled ? routePrefetchHandlers(path) : {})}
      disabled={disabled}
      className={`flex min-h-11 w-full items-center px-3 text-left text-sm transition-colors ${
        disabled
          ? 'cursor-not-allowed text-text-dim/60'
          : 'text-text-bright hover:bg-surface-hover'
      }`}
    >
      {label}
    </button>
  );

  const editorPath = `${routes.analysisRoot}?mode=editor`;

  return (
    <header ref={headerRef} className="sticky top-0 z-40 border-b border-border bg-surface-alt">
      <div className="@container">
      <div className="ui-page flex min-h-14 flex-wrap items-center justify-between gap-x-2 gap-y-1.5 py-1.5 @min-[64rem]:gap-x-3">
        <div className="flex min-w-0 items-center gap-3">
          <button type="button"
            onClick={() => handleNavigate('/')}
            {...routePrefetchHandlers('/')}
            className="flex min-w-0 items-center gap-2 transition-opacity duration-150 hover:opacity-80 active:opacity-60"
          >
            <span className="shrink-0"><BrandLogo size={28} /></span>
            <span className="truncate text-base font-bold text-text-bright tracking-tight leading-none">
              {t('app.name')}
            </span>
          </button>
          {subtitle && (
            <span className="text-text-dim text-sm hidden @min-[80rem]:inline border-l border-border pl-3 ml-1">
              {subtitle}
            </span>
          )}
        </div>

        <div className="flex min-w-0 flex-wrap items-center justify-end gap-2 @min-[48rem]:gap-3 @min-[64rem]:gap-5">
          {active !== undefined && (
            <nav className="hidden @min-[48rem]:flex items-center gap-2 @min-[64rem]:gap-4 @min-[80rem]:gap-5">
              {navItem('play', routes.home, t('nav.play'), prefetchLeaderboard)}
              {navItem('lessons', routes.lessons, t('nav.lessons'))}
              {navItem('studies', routes.studies, t('nav.studies'))}
              <div
                className="relative"
                onMouseEnter={() => {
                  setPuzzleMenuOpen(true);
                  routePrefetchHandlers(routes.puzzles).onMouseEnter();
                }}
                onMouseLeave={() => setPuzzleMenuOpen(false)}
              >
                {navItem('puzzles', routes.puzzles, t('nav.puzzles'))}
                {puzzleMenuOpen && (
                  <div className="absolute left-0 top-full z-50 min-w-[200px] pt-2">
                    <div className="overflow-hidden rounded-xl border border-border bg-surface-alt shadow-xl">
                      {dropdownMenuItem('daily', routes.dailyPuzzle, t('nav.puzzles_daily'))}
                      {dropdownMenuItem('practice', routes.puzzles, t('nav.puzzles_practice'))}
                      {dropdownMenuItem('random', routes.puzzleRandom, t('nav.puzzles_random'))}
                      {dropdownMenuItem('streak', routes.puzzleStreak, t('nav.puzzles_streak'))}
                      {dropdownMenuItem('coordinate', routes.coordinateTraining, t('nav.coordinate'))}
                    </div>
                  </div>
                )}
              </div>
              <div
                className="relative"
                onMouseEnter={() => {
                  setToolsMenuOpen(true);
                  routePrefetchHandlers(routes.analysisRoot).onMouseEnter();
                }}
                onMouseLeave={() => setToolsMenuOpen(false)}
              >
                <button
                  type="button"
                  onClick={() => setToolsMenuOpen((open) => !open)}
                  onFocus={() => setToolsMenuOpen(true)}
                  onKeyDown={(event) => {
                    if (event.key === 'Escape') setToolsMenuOpen(false);
                  }}
                  aria-haspopup="menu"
                  aria-expanded={toolsMenuOpen}
                  aria-current={active === 'tools' || active === 'watch' ? 'page' : undefined}
                  className={`
                    relative inline-flex min-h-11 items-center px-1 text-sm transition-colors duration-150
                    ${active === 'tools' || active === 'watch'
                      ? 'text-primary font-semibold'
                      : 'text-text-dim hover:text-text-bright'
                    }
                  `}
                >
                  {t('nav.tools')}
                  {(active === 'tools' || active === 'watch') && (
                    <span className="absolute -bottom-2.5 left-0 right-0 h-0.5 bg-primary rounded-full" />
                  )}
                </button>
                {toolsMenuOpen && (
                  <div className="absolute left-0 top-full z-50 min-w-[200px] pt-2">
                    <div className="overflow-hidden rounded-xl border border-border bg-surface-alt shadow-xl">
                      {dropdownMenuItem('watch', routes.watch, t('nav.watch'))}
                      {dropdownMenuItem('editor', editorPath, t('nav.tools_editor'))}
                      {dropdownMenuItem('analysis', routes.analysisRoot, t('nav.tools_analysis'))}
                      {dropdownMenuItem('database', routes.gameDatabase, t('nav.database'))}
                      {dropdownMenuItem('openings', routes.openingExplorer, t('nav.openings'))}
                    </div>
                  </div>
                )}
              </div>
            </nav>
          )}

          <div className="hidden @min-[48rem]:block">
            {right}
          </div>

          <div className="hidden @min-[48rem]:flex items-center gap-2">
            {!loading && (
              user ? (
                <>
                  {user.role === 'admin' && (
                    <button type="button"
                      onClick={() => handleNavigate('/feedback')}
                      onMouseEnter={prefetchFeedback}
                      className="ui-btn-secondary inline-flex h-7 items-center justify-center px-2.5 text-xs text-text-dim hover:text-text-bright"
                    >
                      {t('header.admin')}
                    </button>
                  )}
                  <button type="button"
                    onClick={() => handleNavigate('/account')}
                    {...routePrefetchHandlers('/account')}
                    className="ui-btn-secondary inline-flex h-7 items-center justify-center px-2.5 text-xs text-text-dim hover:text-text-bright"
                  >
                    {user.username || user.email.split('@')[0]}
                  </button>
                  <DailyStreakBadge className="h-7 px-2" />
                </>
              ) : (
                <button type="button"
                  onClick={() => handleNavigate(routes.login)}
                  {...routePrefetchHandlers(routes.login)}
                  className="ui-btn-secondary inline-flex h-7 items-center justify-center px-2.5 text-xs font-semibold tracking-wide text-text-dim hover:text-text-bright"
                >
                  {t('header.sign_in')}
                </button>
              )
            )}

            <AppearanceSettingsButton compact mode="theme-menu" />

            <button type="button"
              onClick={() => setLang(lang === 'en' ? 'th' : 'en')}
              className="ui-btn-secondary inline-flex h-7 items-center justify-center px-2.5 text-xs tracking-wide text-text-dim hover:text-text-bright"
              title={lang === 'en' ? t('header.switch_to_th') : t('header.switch_to_en')}
            >
              {t('lang.switch')}
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 @min-[48rem]:hidden">
            {right}
            <button
              type="button"
              ref={menuToggleRef}
              onClick={toggleMobileMenu}
              data-testid="mobile-menu-toggle"
              className="ui-btn-secondary inline-flex min-h-11 items-center px-3 text-xs tracking-wide"
              aria-expanded={menuOpen}
              aria-controls="mobile-site-menu"
            >
              {menuOpen ? t('header.close_menu') : t('header.menu')}
            </button>
          </div>
        </div>
      </div>

      {menuOpen && (
        <MobileMenuSection
          active={active}
          user={user}
          loading={loading}
          onNavigate={handleNavigate}
          headerHeight={headerHeight}
        />
      )}
      </div>
    </header>
  );
}
