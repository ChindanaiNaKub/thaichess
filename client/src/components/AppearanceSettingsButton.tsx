import { useEffect, useId, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from '../lib/i18n';
import { useBoardAppearance } from '../lib/pieceStyle';
import { routes } from '../lib/routes';
import { localizeBoardThemeLabel, localizePieceThemeLabel } from '../lib/themeLabels';
import { getSiteThemePalette, type SiteThemeId } from '../themes/siteTheme';

interface AppearanceSettingsButtonProps {
  compact?: boolean;
  className?: string;
  /**
   * `navigate` — leave for the full Appearance page (Header / marketing chrome).
   * `popover` — pick board & pieces without unmounting the game shell.
   */
  mode?: 'navigate' | 'popover' | 'theme-menu';
}

type PanelTab = 'boards' | 'pieces' | 'background';

const triggerClass = (compact: boolean, className: string) =>
  `inline-flex items-center justify-center rounded-control border border-border bg-surface font-semibold text-text-dim transition-colors hover:border-border-strong hover:bg-surface-hover hover:text-text-bright ${compact ? 'h-10 px-3 text-xs' : 'h-11 px-4 text-sm'} ${className}`.trim();

const optionClass = (active: boolean) =>
  `flex w-full items-center gap-2.5 rounded-control border px-2.5 py-2 text-left text-xs transition-colors ${
    active
      ? 'border-primary/45 bg-primary/10 text-text-bright'
      : 'border-transparent text-text-dim hover:border-border hover:bg-surface hover:text-text-bright'
  }`;

function getFocusableElements(root: HTMLElement): HTMLElement[] {
  return Array.from(
    root.querySelectorAll<HTMLElement>(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ),
  ).filter((element) => element.offsetParent !== null || element === document.activeElement);
}

export default function AppearanceSettingsButton({
  compact = false,
  className = '',
  mode = 'navigate',
}: AppearanceSettingsButtonProps) {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const {
    boardThemeId,
    boardThemes,
    pieceThemeId,
    pieceThemes,
    setBoardThemeId,
    setPieceThemeId,
    siteThemeId,
    siteThemes,
    customSiteColor,
    setSiteThemeId,
    setCustomSiteColor,
  } = useBoardAppearance();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<PanelTab>('boards');
  const rootRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDialogElement | null>(null);
  const wasOpenRef = useRef(false);
  const panelId = useId();
  const label = compact ? t('appearance.open_short') : t('appearance.open');

  useEffect(() => {
    if (mode === 'navigate') return;

    if (open) {
      wasOpenRef.current = true;
      const frame = window.requestAnimationFrame(() => {
        const panel = panelRef.current;
        if (!panel) return;
        const focusables = getFocusableElements(panel);
        focusables[0]?.focus();
      });
      return () => window.cancelAnimationFrame(frame);
    }

    if (wasOpenRef.current) {
      wasOpenRef.current = false;
      triggerRef.current?.focus();
    }
  }, [mode, open]);

  useEffect(() => {
    if (!open || mode === 'navigate') return;

    const onPointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
        return;
      }

      if (event.key !== 'Tab' || !panelRef.current) return;

      const focusables = getFocusableElements(panelRef.current);
      if (focusables.length === 0) return;

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement as HTMLElement | null;

      if (event.shiftKey && (active === first || !panelRef.current.contains(active))) {
        event.preventDefault();
        last.focus();
        return;
      }

      if (!event.shiftKey && (active === last || !panelRef.current.contains(active))) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [mode, open]);

  if (mode === 'navigate') {
    return (
      <button
        type="button"
        onClick={() => navigate(routes.appearanceSettings)}
        className={triggerClass(compact, className)}
        title={t('appearance.open')}
      >
        {label}
      </button>
    );
  }

  if (mode === 'theme-menu') {
    const chooseTheme = (themeId: SiteThemeId) => {
      setSiteThemeId(themeId);
      setOpen(false);
    };
    const chooseSystem = () => {
      const prefersLight = typeof window !== 'undefined'
        && window.matchMedia('(prefers-color-scheme: light)').matches;
      chooseTheme(prefersLight ? 'paper' : 'cloth');
    };
    return (
      <div ref={rootRef} className="relative">
        <button
          ref={triggerRef}
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          aria-haspopup="dialog"
          onClick={() => setOpen((value) => !value)}
          className={triggerClass(compact, className)}
          title={t('appearance.open')}
        >
          {label}
        </button>
        {open ? (
          <dialog
            ref={panelRef}
            id={panelId}
            aria-label={t('appearance.open')}
            data-testid="theme-menu"
            className="absolute left-auto right-0 top-full z-40 m-0 mt-2 w-[min(20rem,calc(100vw-1.5rem))] rounded-panel border border-border bg-surface-alt p-3 shadow-overlay"
            open
          >
            <p className="px-1 pb-2 text-eyebrow font-bold uppercase tracking-eyebrow text-text-dim">
              {t('appearance.site_theme_title')}
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {siteThemes.map((theme) => {
                const isActive = theme.id === siteThemeId;
                const palette = getSiteThemePalette({ id: theme.id, customColor: customSiteColor });

                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => chooseTheme(theme.id)}
                    aria-pressed={isActive}
                    className={`flex items-center gap-2 rounded-control border px-2 py-2 text-left text-xs font-semibold transition-colors ${
                      isActive
                        ? 'border-primary/45 bg-primary/10 text-text-bright'
                        : 'border-transparent text-text-dim hover:border-border hover:bg-surface hover:text-text-bright'
                    }`}
                  >
                    <span
                      className="h-5 w-5 shrink-0 rounded-full border"
                      style={{
                        background: palette ? palette.surface : 'linear-gradient(140deg, #3a332c, #1b1611)',
                        borderColor: palette ? palette.borderStrong : '#4a4238',
                      }}
                      aria-hidden="true"
                    />
                    <span className="truncate">{t(theme.labelKey)}</span>
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={chooseSystem}
              className="mt-2 flex w-full items-center justify-between rounded-control border border-border bg-surface px-2.5 py-2 text-left text-xs font-semibold text-text-dim transition-colors hover:border-border-strong hover:text-text-bright"
            >
              <span>{t('appearance.theme_system')}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                void navigate(routes.appearanceSettings);
              }}
              className="mt-1.5 flex w-full items-center justify-between rounded-control border border-border bg-surface px-2.5 py-2 text-left text-xs font-semibold text-text-dim transition-colors hover:border-border-strong hover:text-text-bright"
            >
              <span>{t('appearance.board_pieces_link')}</span>
              <span aria-hidden>→</span>
            </button>
          </dialog>
        ) : null}
      </div>
    );
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-haspopup="dialog"
        onClick={() => setOpen((value) => !value)}
        className={triggerClass(compact, className)}
        title={t('appearance.open')}
      >
        {label}
      </button>
      {open ? (
        <dialog
          ref={panelRef}
          id={panelId}
          aria-label={t('appearance.board_and_pieces')}
          data-testid="appearance-popover"
          className="absolute left-auto right-0 top-full z-40 m-0 mt-2 w-[min(18.5rem,calc(100vw-1.5rem))] max-w-[calc(100vw-1rem)] max-h-none rounded-panel border border-border bg-surface-alt p-2 shadow-overlay"
          open
        >
          <div className="mb-2 flex gap-1 border-b border-border pb-2" role="tablist" aria-label={t('appearance.board_and_pieces')}>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'boards'}
              onClick={() => setTab('boards')}
              className={`flex-1 rounded-control px-2 py-1.5 text-eyebrow font-semibold uppercase tracking-[0.14em] transition-colors ${
                tab === 'boards'
                  ? 'bg-primary/15 text-primary-light'
                  : 'text-text-dim hover:bg-surface hover:text-text-bright'
              }`}
            >
              {t('appearance.boards_tab')}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'pieces'}
              onClick={() => setTab('pieces')}
              className={`flex-1 rounded-control px-2 py-1.5 text-eyebrow font-semibold uppercase tracking-[0.14em] transition-colors ${
                tab === 'pieces'
                  ? 'bg-primary/15 text-primary-light'
                  : 'text-text-dim hover:bg-surface hover:text-text-bright'
              }`}
            >
              {t('appearance.pieces_tab')}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'background'}
              onClick={() => setTab('background')}
              className={`flex-1 rounded-control px-2 py-1.5 text-[0.7rem] font-semibold uppercase tracking-[0.14em] transition-colors ${
                tab === 'background'
                  ? 'bg-primary/15 text-primary-light'
                  : 'text-text-dim hover:bg-surface hover:text-text-bright'
              }`}
            >
              {t('appearance.background_tab')}
            </button>
          </div>

          <div className="max-h-64 space-y-1 overflow-y-auto" role="tabpanel">
            {tab === 'background'
              ? (
                <>
                  {siteThemes.map((theme) => {
                    const active = theme.id === siteThemeId;
                    return (
                      <button
                        type="button"
                        key={theme.id}
                        onClick={() => setSiteThemeId(theme.id)}
                        className={optionClass(active)}
                        aria-pressed={active}
                      >
                        <span
                          className="inline-flex h-6 w-8 shrink-0 rounded border border-surface-hover/80"
                          style={{ background: theme.swatch }}
                          aria-hidden
                        />
                        <span className="min-w-0 flex-1 truncate font-semibold">{t(theme.labelKey)}</span>
                        {active ? (
                          <span className="text-[0.7rem] font-bold text-primary-light" aria-hidden>
                            ✓
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                  <label className="flex w-full cursor-pointer items-center gap-2.5 rounded-control border border-transparent px-2.5 py-2 text-left text-xs text-text-dim transition-colors hover:border-surface-hover hover:bg-surface hover:text-text-bright">
                    <input
                      type="color"
                      value={/^#[0-9a-f]{6}$/i.test(customSiteColor) ? customSiteColor : '#f6eedd'}
                      onChange={(event) => setCustomSiteColor(event.target.value)}
                      aria-label={t('appearance.site_theme_custom_label')}
                      className="h-6 w-8 shrink-0 cursor-pointer rounded border border-surface-hover/80 bg-surface p-0.5"
                    />
                    <span className="min-w-0 flex-1 truncate font-semibold">
                      {t('appearance.site_theme_custom_title')}
                    </span>
                    {siteThemeId === 'custom' ? (
                      <span className="text-[0.7rem] font-bold text-primary-light" aria-hidden>
                        ✓
                      </span>
                    ) : null}
                  </label>
                </>
              )
              : tab === 'boards'
              ? boardThemes.map((theme) => {

                  const active = theme.id === boardThemeId;
                  return (
                    <button
                      type="button"
                      key={theme.id}
                      onClick={() => setBoardThemeId(theme.id)}
                      className={optionClass(active)}
                      aria-pressed={active}
                    >
                      <span
                        className="inline-flex h-6 w-8 shrink-0 overflow-hidden rounded border border-border"
                        aria-hidden
                      >
                        <span className="h-full w-1/2" style={{ background: theme.baseColor }} />
                        <span className="h-full w-1/2" style={{ background: theme.gridColor }} />
                      </span>
                      <span className="min-w-0 flex-1 truncate font-semibold">{localizeBoardThemeLabel(theme, t)}</span>
                      {active ? (
                        <span className="text-eyebrow font-bold text-primary-light" aria-hidden>
                          ✓
                        </span>
                      ) : null}
                    </button>
                  );
                })
              : pieceThemes.map((theme) => {
                  const active = theme.id === pieceThemeId;
                  const whiteFill = theme.colors?.white.fillBase;
                  const blackFill = theme.colors?.black.fillBase;
                  return (
                    <button
                      type="button"
                      key={theme.id}
                      onClick={() => setPieceThemeId(theme.id)}
                      className={optionClass(active)}
                      aria-pressed={active}
                    >
                      <span
                        className="inline-flex h-6 w-8 shrink-0 overflow-hidden rounded border border-border"
                        aria-hidden
                      >
                        <span
                          className="h-full w-1/2 bg-surface"
                          style={whiteFill ? { background: whiteFill } : undefined}
                        />
                        <span
                          className="h-full w-1/2 bg-text-dim"
                          style={blackFill ? { background: blackFill } : undefined}
                        />
                      </span>
                      <span className="min-w-0 flex-1 truncate font-semibold">{localizePieceThemeLabel(theme, t)}</span>
                      {active ? (
                        <span className="text-eyebrow font-bold text-primary-light" aria-hidden>
                          ✓
                        </span>
                      ) : null}
                    </button>
                  );
                })}
          </div>

          <button
            type="button"
            onClick={() => {
              setOpen(false);
              void navigate(routes.appearanceSettings);
            }}
            className="mt-2 flex w-full items-center justify-between rounded-control border border-border bg-surface px-2.5 py-2 text-left text-xs font-semibold text-text-dim transition-colors hover:border-primary/40 hover:text-text-bright"
          >
            <span>{t('appearance.customize_tab')}</span>
            <span aria-hidden>→</span>
          </button>
        </dialog>
      ) : null}
    </div>
  );
}
