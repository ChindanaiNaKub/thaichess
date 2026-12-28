import { useEffect, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import PieceSVG from './PieceSVG';
import { useBoardAppearance } from '../lib/pieceStyle';
import { BACKDROP_FLOATERS } from '../themes/siteBackdrop';
import { getSiteThemeTone } from '../themes/siteTheme';

export default function SiteBackdrop() {
  const {
    backdropEffect,
    backdropImage,
    backdropImageOpacity,
    customSiteColor,
    pieceThemeId,
    siteThemeId,
  } = useBoardAppearance();
  const [mounted, setMounted] = useState(false);
  const active = backdropEffect !== 'none' || Boolean(backdropImage);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    const root = document.documentElement;
    if (active) root.dataset.siteBackdrop = 'true';
    else delete root.dataset.siteBackdrop;
    return () => {
      delete root.dataset.siteBackdrop;
    };
  }, [active, mounted]);

  if (!mounted || !active) return null;

  const tone = getSiteThemeTone({ id: siteThemeId, customColor: customSiteColor });
  const pieceColor = tone === 'light' ? 'black' : 'white';

  return createPortal(
    <div className="site-backdrop" data-backdrop-effect={backdropEffect} aria-hidden="true">
      {backdropImage ? (
        <>
          <div className="site-backdrop-image" style={{ backgroundImage: `url("${backdropImage}")` }} />
          <div className="site-backdrop-veil" style={{ opacity: (100 - backdropImageOpacity) / 100 }} />
        </>
      ) : null}

      {backdropEffect === 'grid' ? <div className="site-backdrop-grid" /> : null}

      {backdropEffect === 'glow' ? (
        <>
          <span className="site-backdrop-glow site-backdrop-glow-a" />
          <span className="site-backdrop-glow site-backdrop-glow-b" />
        </>
      ) : null}

      {backdropEffect === 'pieces' ? (
        <div className="site-backdrop-pieces">
          {BACKDROP_FLOATERS.map((floater, index) => (
            <span
              key={index}
              className="site-backdrop-piece"
              style={{
                left: floater.left,
                top: floater.top,
                width: floater.size,
                height: floater.size,
                animationDuration: `${floater.duration}s`,
                animationDelay: `-${floater.delay}s`,
                '--piece-tilt': floater.tilt,
              } as CSSProperties}
            >
              <PieceSVG type={floater.type} color={pieceColor} size={floater.size} pieceThemeId={pieceThemeId} />
            </span>
          ))}
        </div>
      ) : null}
    </div>,
    document.body,
  );
}
