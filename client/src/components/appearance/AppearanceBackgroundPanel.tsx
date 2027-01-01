import { useEffect, useState, type ChangeEvent } from 'react';
import { useBoardAppearance } from '../../lib/pieceStyle';
import { useTranslation } from '../../lib/i18n';
import { getSiteThemePalette, type SiteThemeId } from '../../themes/siteTheme';
import { BACKDROP_EFFECTS, type BackdropEffectId } from '../../themes/siteBackdrop';
import { readBackdropImageFile } from '../../lib/backdropImage';

function SiteThemeSwatch({ themeId, customColor }: { themeId: SiteThemeId; customColor: string }) {
  const palette = getSiteThemePalette({ id: themeId, customColor });

  if (!palette) {
    return (
      <div
        className="h-16 rounded-xl border"
        style={{ background: 'linear-gradient(140deg, #3a332c, #1b1611)', borderColor: '#4a4238' }}
      />
    );
  }

  return (
    <div
      className="flex h-16 gap-2 rounded-xl border p-2"
      style={{ background: palette.surface, borderColor: palette.surfaceHover }}
    >
      <div
        className="flex-1 rounded-md"
        style={{ background: palette.surfaceAlt, boxShadow: `inset 0 0 0 1px ${palette.surfaceHover}` }}
      />
      <div className="flex w-2/5 flex-col justify-center gap-1.5">
        <span className="h-1.5 w-full rounded-full" style={{ background: palette.textBright }} />
        <span className="h-1.5 w-2/3 rounded-full" style={{ background: palette.textDim }} />
        <span className="h-2 w-1/2 rounded-full" style={{ background: palette.accent }} />
      </div>
    </div>
  );
}

function BackdropEffectPreview({ effect }: { effect: BackdropEffectId }) {
  if (effect === 'grid') {
    return (
      <div
        className="h-14 rounded-xl border border-border bg-surface"
        style={{
          backgroundImage:
            'linear-gradient(to right, color-mix(in oklab, var(--color-text-dim) 22%, transparent) 1px, transparent 1px), linear-gradient(to bottom, color-mix(in oklab, var(--color-text-dim) 22%, transparent) 1px, transparent 1px)',
          backgroundSize: '14px 14px',
        }}
      />
    );
  }

  if (effect === 'glow') {
    return (
      <div className="relative h-14 overflow-hidden rounded-xl border border-border bg-surface">
        <span
          className="absolute -left-4 -top-6 h-16 w-16 rounded-full blur-md"
          style={{ background: 'color-mix(in oklab, var(--color-accent) 45%, transparent)' }}
        />
        <span
          className="absolute -bottom-6 -right-3 h-16 w-16 rounded-full blur-md"
          style={{ background: 'color-mix(in oklab, var(--color-primary) 40%, transparent)' }}
        />
      </div>
    );
  }

  if (effect === 'pieces') {
    return (
      <div className="relative h-14 overflow-hidden rounded-xl border border-border bg-surface">
        <span className="absolute left-3 top-1 text-xl opacity-25" aria-hidden>♞</span>
        <span className="absolute right-3 top-5 text-lg opacity-20" aria-hidden>♜</span>
        <span className="absolute bottom-1 left-1/2 -translate-x-1/2 text-base opacity-20" aria-hidden>♟</span>
      </div>
    );
  }

  return <div className="h-14 rounded-xl border border-border bg-surface" />;
}

export default function AppearanceBackgroundPanel() {
  const { t } = useTranslation();
  const {
    boardTheme,
    siteThemeId,
    siteThemes,
    customSiteColor,
    setSiteThemeId,
    setCustomSiteColor,
    backdropEffect,
    backdropImage,
    backdropImageOpacity,
    setBackdropEffect,
    setBackdropImage,
    setBackdropImageOpacity,
  } = useBoardAppearance();
  const [customHexDraft, setCustomHexDraft] = useState(customSiteColor);
  const [backdropImageError, setBackdropImageError] = useState(false);

  useEffect(() => {
    setCustomHexDraft(customSiteColor);
  }, [customSiteColor]);

  const customDraftIsValid = /^#[0-9a-f]{6}$/i.test(customHexDraft);

  const handleBackdropImagePick = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    try {
      setBackdropImage(await readBackdropImageFile(file));
      setBackdropImageError(false);
    } catch {
      setBackdropImageError(true);
    }
  };

  return (
    <div className="mt-5 space-y-6">
      <section>
        <h3 className="text-sm font-semibold uppercase tracking-[0.18em] text-text-dim">
          {t('appearance.site_theme_title')}
        </h3>
        <p className="mt-2 max-w-2xl text-sm text-text-dim">{t('appearance.site_theme_desc')}</p>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
          {siteThemes.map((theme) => {
            const isActive = theme.id === siteThemeId;

            return (
              <button
                type="button"
                key={theme.id}
                onClick={() => setSiteThemeId(theme.id)}
                aria-pressed={isActive}
                className={`group rounded-2xl border p-3 text-left transition-[border-color,box-shadow,background-color] duration-200 ${isActive ? 'border-primary/45 bg-primary/10 shadow-raised' : 'border-border bg-surface hover:border-primary/30 hover:bg-surface-hover'}`}
              >
                <SiteThemeSwatch themeId={theme.id} customColor={customSiteColor} />
                <div className="mt-3 flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-text-bright">{t(theme.labelKey)}</span>
                  <span className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[0.6875rem] font-bold ${isActive ? 'border-primary bg-primary text-on-action' : 'border-border bg-surface text-text-dim group-hover:border-primary/40'}`}>
                    {isActive ? '✓' : ''}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
        <p className="mt-3 text-xs text-text-dim">
          {t('appearance.site_theme_board_pair')}{' '}
          <span className="font-semibold text-text-bright">{t(`boardTheme.${boardTheme.id}.label`) === `boardTheme.${boardTheme.id}.label` ? boardTheme.label : t(`boardTheme.${boardTheme.id}.label`)}</span>
        </p>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-[0.18em] text-text-dim">
              {t('appearance.site_theme_custom_title')}
            </h3>
            <p className="mt-2 max-w-2xl text-sm text-text-dim">{t('appearance.site_theme_custom_desc')}</p>
          </div>
          {siteThemeId === 'custom' ? (
            <span className="rounded-full border border-primary/40 bg-primary/10 px-3 py-1 text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-primary-light">
              {t('appearance.site_theme_custom_active')}
            </span>
          ) : null}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <input
            type="color"
            aria-label={t('appearance.site_theme_custom_label')}
            value={/^#[0-9a-f]{6}$/i.test(customSiteColor) ? customSiteColor : '#f6eedd'}
            onChange={(event) => setCustomSiteColor(event.target.value)}
            className="h-10 w-14 cursor-pointer rounded-lg border border-border bg-surface p-1"
          />
          <input
            type="text"
            aria-label={t('appearance.site_theme_custom_hex_label')}
            value={customHexDraft}
            spellCheck={false}
            onChange={(event) => {
              const value = event.target.value.startsWith('#') ? event.target.value : `#${event.target.value}`;
              setCustomHexDraft(value);
              if (/^#[0-9a-f]{6}$/i.test(value)) setCustomSiteColor(value);
            }}
            onBlur={() => {
              if (!customDraftIsValid) setCustomHexDraft(customSiteColor);
            }}
            className="w-32 rounded-lg border border-border bg-surface-alt px-3 py-2 font-mono text-sm text-text-bright outline-none"
          />
          <div
            className="h-10 min-w-[6rem] flex-1 rounded-lg border"
            style={{
              background: getSiteThemePalette({ id: 'custom', customColor: customSiteColor })?.surface ?? customSiteColor,
              borderColor: 'var(--color-border)',
            }}
            aria-hidden
          />
        </div>
      </section>

      <section>
        <h3 className="text-sm font-semibold uppercase tracking-[0.18em] text-text-dim">
          {t('appearance.backdrop_title')}
        </h3>
        <p className="mt-2 max-w-2xl text-sm text-text-dim">{t('appearance.backdrop_desc')}</p>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {BACKDROP_EFFECTS.map((effect) => {
            const isActive = effect.id === backdropEffect;

            return (
              <button
                type="button"
                key={effect.id}
                onClick={() => setBackdropEffect(effect.id)}
                aria-pressed={isActive}
                className={`group rounded-2xl border p-3 text-left transition-[border-color,box-shadow,background-color] duration-200 ${isActive ? 'border-primary/45 bg-primary/10 shadow-raised' : 'border-border bg-surface hover:border-primary/30 hover:bg-surface-hover'}`}
              >
                <BackdropEffectPreview effect={effect.id} />
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-text-bright">{t(effect.labelKey)}</span>
                  <span className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[0.6875rem] font-bold ${isActive ? 'border-primary bg-primary text-on-action' : 'border-border bg-surface text-text-dim group-hover:border-primary/40'}`}>
                    {isActive ? '✓' : ''}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-4">
        <h3 className="text-sm font-semibold uppercase tracking-[0.18em] text-text-dim">
          {t('appearance.backdrop_image_title')}
        </h3>
        <p className="mt-2 max-w-2xl text-sm text-text-dim">{t('appearance.backdrop_image_desc')}</p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <label className="inline-flex cursor-pointer items-center rounded-lg border border-border bg-surface-alt px-4 py-2 text-sm font-semibold text-text-bright transition-colors hover:border-primary/40 hover:bg-surface-hover">
            <input type="file" accept="image/*" className="sr-only" onChange={handleBackdropImagePick} />
            {backdropImage ? t('appearance.backdrop_image_replace') : t('appearance.backdrop_image_choose')}
          </label>
          {backdropImage ? (
            <button
              type="button"
              onClick={() => setBackdropImage(null)}
              className="rounded-lg border border-border px-4 py-2 text-sm font-semibold text-text-dim transition-colors hover:border-danger/40 hover:text-danger"
            >
              {t('appearance.backdrop_image_remove')}
            </button>
          ) : null}
        </div>
        {backdropImageError ? (
          <p className="mt-2 text-xs text-danger">{t('appearance.backdrop_image_error')}</p>
        ) : null}
        {backdropImage ? (
          <div className="mt-4 flex flex-wrap items-center gap-4">
            <img
              src={backdropImage}
              alt=""
              className="h-20 w-32 rounded-xl border border-border object-cover"
            />
            <label className="flex min-w-[12rem] flex-1 items-center gap-3 text-xs text-text-dim">
              <span className="whitespace-nowrap">{t('appearance.backdrop_image_veil')}</span>
              <input
                type="range"
                min={5}
                max={80}
                value={backdropImageOpacity}
                onChange={(event) => setBackdropImageOpacity(Number(event.target.value))}
                aria-label={t('appearance.backdrop_image_veil')}
                className="h-1.5 flex-1 cursor-pointer accent-[var(--color-primary)]"
              />
              <span className="w-9 text-right tabular-nums">{backdropImageOpacity}%</span>
            </label>
          </div>
        ) : null}
      </section>
    </div>
  );
}
