import type { PieceType } from '@shared/types';
import { routes } from '../lib/routes';
import { useTranslation } from '../lib/i18n';
import { useBoardAppearance } from '../lib/pieceStyle';
import { getSiteThemeTone } from '../themes/siteTheme';
import PieceSVG from './PieceSVG';

const GLANCE_PIECES: Array<{ type: PieceType; nameKey: string; moveKey: string }> = [
  { type: 'K', nameKey: 'guide.king', moveKey: 'guide.king_move' },
  { type: 'M', nameKey: 'guide.queen', moveKey: 'guide.queen_move' },
  { type: 'S', nameKey: 'guide.bishop', moveKey: 'guide.bishop_move' },
  { type: 'N', nameKey: 'guide.knight', moveKey: 'guide.knight_move' },
  { type: 'R', nameKey: 'guide.rook', moveKey: 'guide.rook_move' },
  { type: 'P', nameKey: 'guide.pawn', moveKey: 'guide.pawn_move' },
];

export interface HomeLearnSectionProps {
  learnCards: Array<{ href: string; title: string; desc: string }>;
}

export function HomeLearnSection({ learnCards }: HomeLearnSectionProps) {
  const { t } = useTranslation();
  const { siteThemeId, customSiteColor } = useBoardAppearance();
  // Printed-diagram ink: dark pieces on a light page, light pieces on cloth.
  const pieceColor = getSiteThemeTone({ id: siteThemeId, customColor: customSiteColor }) === 'light' ? 'black' : 'white';

  return (
    <section className="deferred-section home-learn">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] lg:gap-12">
        <div className="min-w-0">
          <p className="ui-eyebrow text-accent-text">{t('home.learn_eyebrow')}</p>
          <h2 className="ui-title mt-2 font-display text-2xl sm:text-3xl">
            {t('home.learn_title')}
          </h2>
          <p className="mt-3 max-w-xl text-sm leading-6 text-text sm:text-base">{t('home.learn_desc')}</p>

          <ol className="mt-6 flex flex-col gap-3">
            {learnCards.map((card, index) => (
              <li key={card.href}>
                <a
                  href={card.href}
                  className="ui-tile group flex h-full items-start gap-4 px-4 py-4"
                >
                  <span className="ui-well flex h-10 w-10 shrink-0 items-center justify-center font-display text-sm font-bold text-text-bright">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-base font-semibold leading-6 text-text-bright">{card.title}</span>
                    <span className="mt-1 block text-sm leading-6 text-text-dim">{card.desc}</span>
                  </span>
                  <span
                    className="mt-1 shrink-0 text-text-dim transition-colors group-hover:text-accent"
                    aria-hidden="true"
                  >
                    <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <path d="M4 10h11M10.5 5.5 15 10l-4.5 4.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                </a>
              </li>
            ))}
          </ol>
        </div>

        <aside className="ui-card min-w-0 p-5 sm:p-6">
          <h3 className="ui-title font-display text-lg sm:text-xl">{t('home.glance_title')}</h3>
          <p className="mt-1.5 text-sm leading-6 text-text">{t('home.glance_desc')}</p>
          <ul className="mt-4 grid gap-x-4 gap-y-3 sm:grid-cols-2">
            {GLANCE_PIECES.map((piece) => (
              <li key={piece.type} className="flex min-w-0 items-center gap-3">
                <span className="ui-well flex h-10 w-10 shrink-0 items-center justify-center">
                  <PieceSVG type={piece.type} color={pieceColor} size={30} />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold leading-5 text-text-bright">{t(piece.nameKey)}</span>
                  <span className="block text-xs leading-5 text-text-dim">{t(piece.moveKey)}</span>
                </span>
              </li>
            ))}
          </ul>
          <a
            href={routes.howToPlayMakruk}
            className="ui-btn-secondary mt-5 inline-flex max-w-full items-center justify-center whitespace-normal px-4 py-2 text-center text-sm"
          >
            {t('home.glance_cta')}
          </a>
        </aside>
      </div>
    </section>
  );
}
