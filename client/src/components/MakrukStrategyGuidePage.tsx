import type { PieceType } from '@shared/types';
import Header from './Header';
import Footer from './Footer';
import PieceSVG from './PieceSVG';
import { routes } from '../lib/routes';
import { useTranslation, type Language } from '../lib/i18n';
import {
  HIGH_PAWN_DIAGRAM,
  MAKRUK_STRATEGY_COPY,
  MOVE_TILE_PATTERNS,
  OPENING_DIAGRAMS,
  ROOK_CHASE_DIAGRAM,
  STRUCTURE_DIAGRAMS,
  diagramToBoard,
  type DiagramSpec,
  type LocalizedText,
  type SquareMark,
} from '../lib/makrukStrategyGuide';

const MARK_STYLES: Record<SquareMark, string> = {
  accent: 'rgba(88, 130, 255, 0.36)',
  good: 'rgba(34, 197, 94, 0.36)',
  bad: 'rgba(244, 63, 94, 0.34)',
};

const COUNT_LIMITS = [8, 16, 22, 32, 44, 64, 64];
const FILES = 'abcdefgh';

function pick(value: LocalizedText, lang: Language): string {
  return typeof value === 'string' ? value : value[lang];
}

function DiagramBoard({ spec, className = '' }: { spec: DiagramSpec; className?: string }) {
  const board = diagramToBoard(spec);
  const shade = new Set(spec.shade ?? []);

  return (
    <div
      className={`relative aspect-square overflow-hidden rounded-xl border border-surface-hover/60 shadow-[0_6px_18px_rgba(0,0,0,0.12)] ${className}`}
      aria-hidden="true"
    >
      <div className="grid h-full w-full" style={{ gridTemplateColumns: 'repeat(8, minmax(0, 1fr))' }}>
        {[...board].reverse().map((row, rowIndex) =>
          row.map((piece, colIndex) => {
            const rank = 8 - rowIndex;
            const file = FILES[colIndex];
            const cell = `${file}${rank}`;
            const light = (rowIndex + colIndex) % 2 === 0;
            const mark = spec.marks?.[cell];
            return (
              <div
                key={cell}
                className="relative"
                style={{
                  background: light ? '#d6b98d' : '#c9aa7b',
                  boxShadow: 'inset 0 0 0 0.5px rgba(140, 107, 66, 0.85)',
                }}
              >
                {(mark || shade.has(cell)) && (
                  <div
                    className="absolute inset-0"
                    style={{ background: mark ? MARK_STYLES[mark] : 'rgba(88, 130, 255, 0.16)' }}
                  />
                )}
                {piece && (
                  <div className="absolute inset-[5%] flex items-center justify-center">
                    <PieceSVG type={piece.type} color={piece.color} className="h-full w-full" />
                  </div>
                )}
              </div>
            );
          }),
        )}
      </div>
    </div>
  );
}

function MoveTileDiagram({ piece }: { piece: PieceType }) {
  const pattern = MOVE_TILE_PATTERNS[piece];
  const mid = Math.floor(pattern.size / 2);

  return (
    <svg
      viewBox={`0 0 ${pattern.size * 20} ${pattern.size * 20}`}
      className="h-20 w-20 shrink-0 rounded-lg border border-surface-hover/60"
      role="img"
      aria-label=""
      aria-hidden="true"
    >
      {Array.from({ length: pattern.size }, (_, r) =>
        Array.from({ length: pattern.size }, (_, c) => (
          <rect
            key={`${r}-${c}`}
            x={c * 20}
            y={r * 20}
            width={20}
            height={20}
            fill={(r + c) % 2 === 0 ? '#d6b98d' : '#c9aa7b'}
            stroke="rgba(140, 107, 66, 0.85)"
            strokeWidth={0.5}
          />
        )),
      )}
      {pattern.cells.map(([r, c]) => (
        <circle key={`t-${r}-${c}`} cx={c * 20 + 10} cy={r * 20 + 10} r={4.2} fill="rgba(88, 130, 255, 0.85)" />
      ))}
      <foreignObject x={mid * 20} y={mid * 20} width={20} height={20}>
        <div className="flex h-full w-full items-center justify-center">
          <PieceSVG type={piece} color="white" className="h-full w-full" />
        </div>
      </foreignObject>
    </svg>
  );
}

function SectionHeading({ id, title }: { id: string; title: string }) {
  return (
    <h2 id={id} className="scroll-mt-24 font-display text-2xl font-bold tracking-tight text-text-bright sm:text-3xl">
      {title}
    </h2>
  );
}

export default function MakrukStrategyGuidePage() {
  const { lang } = useTranslation();
  const copy = MAKRUK_STRATEGY_COPY[lang];

  return (
    <div className="min-h-screen bg-surface flex flex-col">
      <Header active="about" subtitle={pick(copy.eyebrow, lang)} />

      <main id="main-content" className="flex-1">
        <header className="border-b border-surface-hover/50">
          <div className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
            <p className="ui-eyebrow text-accent-text">{pick(copy.eyebrow, lang)}</p>
            <h1 className="ui-title mt-2 max-w-3xl font-display text-3xl font-bold leading-[1.1] tracking-tight text-text-bright sm:text-5xl">
              {pick(copy.title, lang)}
            </h1>
            <p className="ui-body mt-5 max-w-2xl text-base leading-8 sm:text-lg">{pick(copy.intro, lang)}</p>
            <div className="mt-5 flex flex-wrap gap-2">
              {copy.badges.map((badge) => (
                <span
                  key={pick(badge, 'en')}
                  className="rounded-full border border-surface-hover/70 bg-surface-alt/70 px-3 py-1 text-xs font-medium text-text-dim"
                >
                  {pick(badge, lang)}
                </span>
              ))}
            </div>
            <nav className="mt-8 grid gap-x-8 gap-y-2 sm:grid-cols-2" aria-label="Contents">
              {copy.toc.map((item) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  className="text-sm font-medium text-text-dim underline-offset-4 transition-colors hover:text-text-bright hover:underline"
                >
                  {pick(item.label, lang)}
                </a>
              ))}
            </nav>
          </div>
        </header>

        <div className="mx-auto w-full max-w-5xl px-4 sm:px-6">
          {/* 1. The one big shift */}
          <section className="border-b border-surface-hover/60 py-12">
            <SectionHeading id="shift" title={pick(copy.shift.title, lang)} />
            <p className="mt-3 max-w-3xl text-base leading-8 text-text-dim">{pick(copy.shift.intro, lang)}</p>
            <div className="mt-5 max-w-3xl space-y-4 text-[15px] leading-8 text-text sm:text-base">
              {copy.shift.paragraphs.map((paragraph) => (
                <p key={pick(paragraph, 'en')}>{pick(paragraph, lang)}</p>
              ))}
            </div>
            <dl className="mt-8 grid gap-6 border-y border-surface-hover/60 py-6 sm:grid-cols-3">
              {copy.shift.stats.map((stat) => (
                <div key={pick(stat.label, 'en')}>
                  <dt className="text-sm text-text-dim">{pick(stat.label, lang)}</dt>
                  <dd className="mt-2 font-display text-2xl font-semibold tracking-tight text-text-bright sm:text-3xl">
                    {pick(stat.value, lang)}
                  </dd>
                  <dd className="mt-2 text-sm leading-6 text-text-dim">{pick(stat.delta, lang)}</dd>
                </div>
              ))}
            </dl>
          </section>

          {/* 2. Know the pieces */}
          <section className="border-b border-surface-hover/60 py-12">
            <SectionHeading id="pieces" title={pick(copy.pieces.title, lang)} />
            <p className="mt-3 max-w-3xl text-base leading-8 text-text-dim">{pick(copy.pieces.intro, lang)}</p>
            <div className="mt-7 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {copy.pieces.tiles.map((tile) => (
                <div key={tile.piece} className="flex items-start gap-3">
                  <MoveTileDiagram piece={tile.piece} />
                  <div className="min-w-0 pt-0.5">
                    <p className="text-sm font-semibold text-text-bright">{pick(tile.name, lang)}</p>
                    <p className="mt-1 text-sm leading-6 text-text-dim">{pick(tile.desc, lang)}</p>
                  </div>
                </div>
              ))}
            </div>

            <h3 className="mt-12 font-display text-xl font-bold tracking-tight text-text-bright">
              {pick(copy.pieces.valuesTitle, lang)}
            </h3>
            <p className="mt-2 max-w-3xl text-sm leading-7 text-text-dim">{pick(copy.pieces.valuesIntro, lang)}</p>
            <div className="mt-5 max-w-2xl">
              {copy.pieces.values.map((row) => (
                <div
                  key={`${row.value}-${pick(row.name, 'en')}`}
                  className="grid grid-cols-[minmax(0,1fr)_56px] items-center gap-4 border-b border-surface-hover/50 py-3 sm:grid-cols-[minmax(0,220px)_minmax(0,1fr)_64px]"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-text-bright">{pick(row.name, lang)}</p>
                    <p className="text-xs leading-5 text-text-dim">{pick(row.note, lang)}</p>
                  </div>
                  <div className="hidden h-2.5 overflow-hidden rounded-sm bg-surface-hover/60 sm:block">
                    <div className="h-full rounded-sm bg-accent" style={{ width: `${(row.value / 500) * 100}%` }} />
                  </div>
                  <p className="text-right text-sm font-semibold tabular-nums text-text-bright">{row.value}</p>
                </div>
              ))}
            </div>
            <p className="mt-5 max-w-2xl border-l-2 border-gold-soft pl-4 text-sm leading-7 text-text-bright">
              <strong className="block text-text-bright">{pick(copy.pieces.noteTitle, lang)}</strong>
              {pick(copy.pieces.note, lang)}
            </p>
          </section>

          {/* 3. Opening */}
          <section className="border-b border-surface-hover/60 py-12">
            <SectionHeading id="opening" title={pick(copy.opening.title, lang)} />
            <p className="mt-3 max-w-3xl text-base leading-8 text-text-dim">{pick(copy.opening.intro, lang)}</p>
            <p className="mt-4 max-w-3xl text-[15px] leading-8 text-text sm:text-base">
              {pick(copy.opening.paragraph, lang)}
            </p>
            <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {copy.opening.formations.map((formation, index) => (
                <figure key={pick(formation.name, 'en')} className="min-w-0">
                  <DiagramBoard spec={OPENING_DIAGRAMS[index]} />
                  <figcaption className="mt-3">
                    <p className="text-sm font-semibold text-text-bright">{pick(formation.name, lang)}</p>
                    <p className="mt-0.5 font-mono text-xs text-accent-text">{pick(formation.moves, lang)}</p>
                    <p className="mt-1 text-sm leading-6 text-text-dim">{pick(formation.desc, lang)}</p>
                  </figcaption>
                </figure>
              ))}
            </div>

            <h3 className="mt-12 font-display text-xl font-bold tracking-tight text-text-bright">
              {pick(copy.opening.frontTitle, lang)}
            </h3>
            <p className="mt-2 max-w-3xl text-sm leading-7 text-text-dim">{pick(copy.opening.frontIntro, lang)}</p>
            <div className="mt-6 grid gap-5 sm:grid-cols-3">
              {copy.opening.structures.map((structure, index) => (
                <figure key={pick(structure.name, 'en')} className="min-w-0">
                  <DiagramBoard spec={STRUCTURE_DIAGRAMS[index]} />
                  <figcaption className="mt-3">
                    <p className="text-sm font-semibold text-text-bright">{pick(structure.name, lang)}</p>
                    <p className="mt-1 text-sm leading-6 text-text-dim">{pick(structure.desc, lang)}</p>
                  </figcaption>
                </figure>
              ))}
            </div>
            <p className="mt-6 max-w-2xl border-l-2 border-gold-soft pl-4 text-sm leading-7 text-text-bright">
              <strong className="block text-text-bright">{pick(copy.opening.avoidTitle, lang)}</strong>
              {pick(copy.opening.avoid, lang)}
            </p>
          </section>

          {/* 4. Middlegame */}
          <section className="border-b border-surface-hover/60 py-12">
            <SectionHeading id="middlegame" title={pick(copy.middlegame.title, lang)} />
            <p className="mt-3 max-w-3xl text-base leading-8 text-text-dim">{pick(copy.middlegame.intro, lang)}</p>
            <div className="mt-7 grid gap-7 lg:grid-cols-[minmax(0,260px)_minmax(0,1fr)] lg:items-start">
              <figure className="min-w-0">
                <DiagramBoard spec={HIGH_PAWN_DIAGRAM} />
                <figcaption className="mt-3 text-sm leading-6 text-text-dim">{pick(copy.middlegame.caption, lang)}</figcaption>
              </figure>
              <div className="space-y-4 text-[15px] leading-8 text-text sm:text-base">
                <p>{pick(copy.middlegame.paragraph1, lang)}</p>
                <p>{pick(copy.middlegame.paragraph2, lang)}</p>
              </div>
            </div>
            <h3 className="mt-10 font-display text-xl font-bold tracking-tight text-text-bright">
              {pick(copy.middlegame.plansTitle, lang)}
            </h3>
            <ol className="mt-4 max-w-3xl divide-y divide-surface-hover/50 border-y border-surface-hover/50">
              {copy.middlegame.plans.map((plan, index) => (
                <li key={pick(plan, 'en')} className="flex items-start gap-3.5 py-3 text-[15px] leading-7 text-text sm:text-base">
                  <span aria-hidden className="mt-2 font-display text-xs font-bold text-accent-text">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span>{pick(plan, lang)}</span>
                </li>
              ))}
            </ol>
            <p className="mt-5 max-w-2xl border-l-2 border-gold-soft pl-4 text-sm leading-7 text-text-bright">
              <strong className="block text-text-bright">{pick(copy.middlegame.tacticsTitle, lang)}</strong>
              {pick(copy.middlegame.tactics, lang)}
            </p>
          </section>

          {/* 5. Endgame */}
          <section className="border-b border-surface-hover/60 py-12">
            <SectionHeading id="endgame" title={pick(copy.endgame.title, lang)} />
            <p className="mt-3 max-w-3xl text-base leading-8 text-text-dim">{pick(copy.endgame.intro, lang)}</p>
            <div className="mt-7 grid gap-7 sm:grid-cols-2">
              <div>
                <h3 className="font-display text-lg font-bold tracking-tight text-text-bright">
                  {pick(copy.endgame.boardTitle, lang)}
                </h3>
                <p className="mt-2 text-sm leading-7 text-text">{pick(copy.endgame.boardText, lang)}</p>
              </div>
              <div>
                <h3 className="font-display text-lg font-bold tracking-tight text-text-bright">
                  {pick(copy.endgame.piecesTitle, lang)}
                </h3>
                <p className="mt-2 text-sm leading-7 text-text">{pick(copy.endgame.piecesText, lang)}</p>
              </div>
            </div>

            <div className="mt-8 max-w-xl overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="border-b border-surface-hover/60 text-left text-text-dim">
                    <th className="py-2 pr-4 font-medium">{pick(copy.endgame.materialHead, lang)}</th>
                    <th className="py-2 text-right font-medium">{pick(copy.endgame.limitHead, lang)}</th>
                  </tr>
                </thead>
                <tbody>
                  {copy.endgame.limits.map((limit, index) => (
                    <tr key={pick(limit, 'en')} className="border-b border-surface-hover/40 last:border-b-0">
                      <td className="py-2.5 pr-4 text-text">{pick(limit, lang)}</td>
                      <td className="py-2.5 text-right font-semibold tabular-nums text-text-bright">
                        {COUNT_LIMITS[index]}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-5 max-w-2xl border-l-2 border-gold-soft pl-4 text-sm leading-7 text-text-bright">
              <strong className="block text-text-bright">{pick(copy.endgame.exampleTitle, lang)}</strong>
              {pick(copy.endgame.example, lang)}
            </p>

            <div className="mt-8 grid gap-7 lg:grid-cols-[minmax(0,260px)_minmax(0,1fr)] lg:items-start">
              <figure className="min-w-0">
                <DiagramBoard spec={ROOK_CHASE_DIAGRAM} />
                <figcaption className="mt-3 text-sm leading-6 text-text-dim">{pick(copy.endgame.chaseCaption, lang)}</figcaption>
              </figure>
              <ul className="divide-y divide-surface-hover/50 border-y border-surface-hover/50">
                {copy.endgame.bullets.map((bullet) => (
                  <li key={pick(bullet, 'en')} className="flex items-start gap-3.5 py-3 text-[15px] leading-7 text-text sm:text-base">
                    <span aria-hidden className="mt-[0.6rem] h-1.5 w-1.5 shrink-0 rotate-45 bg-accent/70" />
                    <span>{pick(bullet, lang)}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* 6. Translation */}
          <section className="border-b border-surface-hover/60 py-12">
            <SectionHeading id="translation" title={pick(copy.translation.title, lang)} />
            <p className="mt-3 max-w-3xl text-base leading-8 text-text-dim">{pick(copy.translation.intro, lang)}</p>
            <div className="mt-7 overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="border-b border-surface-hover/60 text-left text-text-dim">
                    <th className="py-2 pr-6 font-medium">{pick(copy.translation.chessHead, lang)}</th>
                    <th className="py-2 font-medium text-accent-text">{pick(copy.translation.makrukHead, lang)}</th>
                  </tr>
                </thead>
                <tbody>
                  {copy.translation.rows.map((row) => (
                    <tr key={pick(row.chess, 'en')} className="border-b border-surface-hover/40 align-top last:border-b-0">
                      <td className="w-1/3 py-3 pr-6 text-text-dim">{pick(row.chess, lang)}</td>
                      <td className="py-3 text-text">{pick(row.makruk, lang)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-10 grid gap-4 sm:grid-cols-4">
              {copy.phases.map((phase) => (
                <div key={pick(phase.title, 'en')} className="border-t-2 border-surface-hover/70 pt-3">
                  <p className="text-sm font-semibold text-text-bright">{pick(phase.title, lang)}</p>
                  <p className="mt-1 text-sm leading-6 text-text-dim">{pick(phase.desc, lang)}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="py-12">
            <div className="flex flex-col items-start gap-5 rounded-xl border border-surface-hover/60 bg-surface-alt/60 px-6 py-7 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-display text-xl font-bold tracking-tight text-text-bright">
                  {pick(copy.ctaTitle, lang)}
                </h2>
                <p className="ui-body mt-1.5 max-w-lg text-sm leading-6">{pick(copy.ctaDesc, lang)}</p>
              </div>
              <div className="flex shrink-0 flex-wrap gap-3">
                <a
                  href={routes.bot}
                  className="button-accent-contrast inline-flex items-center rounded-md px-5 py-2.5 text-sm font-bold"
                >
                  {pick(copy.ctaPlay, lang)}
                </a>
                <a href={routes.puzzles} className="ui-btn-secondary inline-flex items-center rounded-md px-5 py-2.5 text-sm">
                  {pick(copy.ctaPuzzles, lang)}
                </a>
                <a
                  href={routes.howToPlayMakruk}
                  className="inline-flex items-center px-1 py-2.5 text-sm font-semibold text-text-dim underline-offset-4 hover:text-text-bright hover:underline"
                >
                  {pick(copy.ctaRules, lang)}
                </a>
              </div>
            </div>
            <p className="mt-8 max-w-3xl text-xs leading-6 text-text-dim">{pick(copy.sources, lang)}</p>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
