import { useTranslation, type Language } from '../lib/i18n';
import { deserializeAnalysisPosition } from '@shared/engineAdapter';
import type { Board } from '@shared/types';
import Header from './Header';
import Footer from './Footer';
import PieceSVG from './PieceSVG';
import { studyChapterRoute, studyRoute } from '../lib/routes';

const KRAMNIK_STUDY_ID = 'c8c48927-fda8-40cf-a5f7-028965bfd780';
const KRAMNIK_OPENING_CHAPTER_ID = '02411155-0cba-4d4d-86eb-810b9cd3603b';
const BLOCKADE_CHAPTER_ID = 'f8d4cb53-e239-4ca5-85cc-ff32c8fd9308';

const CRITICAL_FEN = '8/3k4/ps5R/1p1Pp3/1P2P1s1/P1KS4/5r2/N7 b';
const BLOCKADE_FEN = '8/5sk1/1m1ppn2/1p3p2/1PpPnP1R/2P1P2f/1NS1N3/3KM2r w';

type Copy = { en: string; th: string };

interface ClassicGameCard {
  title: Copy;
  meta: Copy;
  body: Copy;
  cta: Copy;
  chapterId: string;
}

const COPY: Record<Language, {
  eyebrow: string;
  title: string;
  intro: string;
  quote: string;
  quoteAttribution: string;
  lessonsTitle: string;
  lessons: string[];
  games: ClassicGameCard[];
  wrongMovieTitle: string;
  wrongMovieBody: string;
  criticalCaption: string;
  blockadeTitle: string;
  blockadeBody: string;
  blockadeCaption: string;
  exploreAll: string;
  attribution: string;
}> = {
  en: {
    eyebrow: 'Classic games',
    title: 'Kramnik plays Makruk',
    intro:
      'On 1 May 2004, World Chess Champion Vladimir Kramnik played Makruk for the first time at the Federal Hall of Arts in Bonn, against German journalist Dr. René Gralla. He learned the rules in one sitting and won. These are the two annotated games from that moment — including the “Great Blockade”, one of the most unusual positions in the game.',
    quote:
      '“Makruk Thai is more strategic than International Chess. You have to plan your operations with total care since Makruk Thai can be compared to an anticipated endgame of International Chess.”',
    quoteAttribution: 'Vladimir Kramnik, 2004',
    lessonsTitle: 'What a chess player should notice',
    lessons: [
      'The king starts on d1 and the met (queen) on e1; pawns begin on rank 3 and never jump two squares.',
      'The met moves one square diagonally; the khon moves one square diagonally or one square forward.',
      'Rook and knight move as in chess, but there is no castling.',
      'A pawn promotes to met as soon as it reaches rank 6.',
    ],
    games: [
      {
        title: { en: 'Kramnik–Gralla, Bonn 2004', th: 'ครัมนิก–กรัลลา บอนน์ 2004' },
        meta: { en: 'World champion’s first Makruk game', th: 'เกมหมากรุกไทยเกมแรกของแชมป์โลก' },
        body: {
          en: 'White starts like an English Opening against a Dutch Defence, then Black loses a pawn. In the critical position the cool 1...Sh4! would have held; the tempting 1...g4? loses at once. Replay the opening and the finish with commentary.',
          th: 'ฝ่ายขาวเปิดแบบอิงลิชเปิดรับดัตช์ แล้วฝ่ายดำเสียเบี้ยไปหนึ่งตัว ในตำแหน่งวิกฤต 1...Sh4! จะประคองเกมไว้ได้ แต่ 1...g4? แพ้ทันที เล่นซ้ำตั้งแต่เปิดเกมจนจบพร้อมคำบรรยาย',
        },
        cta: { en: 'Open the Kramnik–Gralla study', th: 'เปิดบทเรียนครัมนิก–กรัลลา' },
        chapterId: KRAMNIK_OPENING_CHAPTER_ID,
      },
      {
        title: { en: 'The Great Blockade, Hamburg 2004', th: 'มหาการปิดล้อม ฮัมบวร์ก 2004' },
        meta: { en: 'Mendel–Gralla', th: 'เมนเดล–กรัลลา' },
        body: {
          en: 'White still has a met, two knights, both khon and a wall of pawns — and yet after 31...Nf6 there is not a single useful move left. This is the “anticipated endgame” Kramnik described, taken to its extreme.',
          th: 'ฝ่ายขาวยังมีเม็ด ม้าสองตัว โคนสองตัว และเบี้ยเต็มกระดาน แต่หลังจาก 31...Nf6 กลับไม่มีตาเดินที่ดีเหลืออยู่เลย นี่คือ “เกมท้ายที่ต้องวางแผนล่วงหน้า” อย่างถึงที่สุด',
        },
        cta: { en: 'Open the Great Blockade study', th: 'เปิดบทเรียนมหาการปิดล้อม' },
        chapterId: BLOCKADE_CHAPTER_ID,
      },
    ],
    wrongMovieTitle: 'The “wrong movie” moment',
    wrongMovieBody:
      'Viewed as international chess, this position would be a mate in two: ...Bd4+ followed by ...Rb2#. In Makruk the khon on b6 cannot reach d4 — it moves only one square — so the mating net does not exist. Black resigned instead, facing 6.Rxb6, 6.Rh7+ or 6.d6=M+.',
    criticalCaption: 'Kramnik–Gralla after 5.Kc3. Black to move.',
    blockadeTitle: 'A board full of pieces and no moves',
    blockadeBody:
      'The Great Blockade ends with White paralysed: knight, khon, met, pawns and a rook, all unable to stop ...Ng4. It is the clearest picture of what Kramnik meant by calling Makruk an anticipated endgame.',
    blockadeCaption: 'Mendel–Gralla after 31...Nf6. White resigned.',
    exploreAll: 'Browse public studies',
    attribution:
      'Games and commentary adapted from Dr. René Gralla, “Kramnik plays Makruk Thai” (The Chess Variant Pages, 2005).',
  },
  th: {
    eyebrow: 'เกมคลาสสิก',
    title: 'ครัมนิกเล่นหมากรุกไทย',
    intro:
      'วันที่ 1 พฤษภาคม 2004 วลาดิเมียร์ ครัมนิก แชมป์โลกหมากรุกสากล เล่นหมากรุกไทยเป็นครั้งแรกที่ Federal Hall of Arts เมืองบอนน์ กับนักข่าวชาวเยอรมัน ดร. เรอเน กรัลลา เขาเรียนรู้กติกาได้ในเกมเดียวและเอาชนะได้ ด้านล่างคือสองเกมที่มีคำบรรยายจากช่วงเวลานั้น รวมถึง “มหาการปิดล้อม” ซึ่งเป็นหนึ่งในตำแหน่งที่น่าทึ่งที่สุดของหมากรุกไทย',
    quote:
      '“หมากรุกไทยเป็นเกมที่ใช้กลยุทธ์มากกว่าหมากรุกสากล คุณต้องวางแผนทุกการเคลื่อนไหวอย่างรอบคอบ เพราะหมากรุกไทยเทียบได้กับเกมท้ายของหมากรุกสากลที่ต้องวางแผนล่วงหน้า”',
    quoteAttribution: 'วลาดิเมียร์ ครัมนิก, 2004',
    lessonsTitle: 'สิ่งที่คนเล่นหมากรุกสากลควรรู้',
    lessons: [
      'ขุนเริ่มที่ช่อง ง1 เม็ดเริ่มที่ช่อง จ1 เบี้ยเริ่มที่แถว 3 และไม่มีเดินสองช่องในตาแรก',
      'เม็ดเดินทแยงหนึ่งช่อง โคนเดินทแยงหนึ่งช่องหรือตรงไปข้างหน้าหนึ่งช่อง',
      'เรือและม้าเดินเหมือนหมากรุกสากล แต่ไม่มีการเข้าป้อม',
      'เบี้ยหงายเป็นเม็ดทันทีที่ไปถึงแถว 6',
    ],
    games: [
      {
        title: { en: 'Kramnik–Gralla, Bonn 2004', th: 'ครัมนิก–กรัลลา บอนน์ 2004' },
        meta: { en: 'World champion’s first Makruk game', th: 'เกมหมากรุกไทยเกมแรกของแชมป์โลก' },
        body: {
          en: 'White starts like an English Opening against a Dutch Defence, then Black loses a pawn. In the critical position the cool 1...Sh4! would have held; the tempting 1...g4? loses at once. Replay the opening and the finish with commentary.',
          th: 'ฝ่ายขาวเปิดแบบอิงลิชเปิดรับดัตช์ แล้วฝ่ายดำเสียเบี้ยไปหนึ่งตัว ในตำแหน่งวิกฤต 1...Sh4! จะประคองเกมไว้ได้ แต่ 1...g4? แพ้ทันที เล่นซ้ำตั้งแต่เปิดเกมจนจบพร้อมคำบรรยาย',
        },
        cta: { en: 'Open the Kramnik–Gralla study', th: 'เปิดบทเรียนครัมนิก–กรัลลา' },
        chapterId: KRAMNIK_OPENING_CHAPTER_ID,
      },
      {
        title: { en: 'The Great Blockade, Hamburg 2004', th: 'มหาการปิดล้อม ฮัมบวร์ก 2004' },
        meta: { en: 'Mendel–Gralla', th: 'เมนเดล–กรัลลา' },
        body: {
          en: 'White still has a met, two knights, both khon and a wall of pawns — and yet after 31...Nf6 there is not a single useful move left. This is the “anticipated endgame” Kramnik described, taken to its extreme.',
          th: 'ฝ่ายขาวยังมีเม็ด ม้าสองตัว โคนสองตัว และเบี้ยเต็มกระดาน แต่หลังจาก 31...Nf6 กลับไม่มีตาเดินที่ดีเหลืออยู่เลย นี่คือ “เกมท้ายที่ต้องวางแผนล่วงหน้า” อย่างถึงที่สุด',
        },
        cta: { en: 'Open the Great Blockade study', th: 'เปิดบทเรียนมหาการปิดล้อม' },
        chapterId: BLOCKADE_CHAPTER_ID,
      },
    ],
    wrongMovieTitle: 'ช่วง “หนังผิดเรื่อง”',
    wrongMovieBody:
      'ถ้ามองตำแหน่งนี้แบบหมากรุกสากล จะเป็นการรุกจนในสองตา: ...Bd4+ ตามด้วย ...Rb2# แต่ในหมากรุกไทย โคนที่ b6 ไป d4 ไม่ได้เพราะเดินได้ทีละช่อง তাইตาข่ายรุกจนนี้ไม่มีอยู่จริง ฝ่ายดำจึงยอมแพ้ เพราะต้องเจอ 6.Rxb6, 6.Rh7+ หรือ 6.d6=M+',
    criticalCaption: 'ครัมนิก–กรัลลาหลัง 5.ขค3 ฝ่ายดำเดิน',
    blockadeTitle: 'กระดานเต็มไปด้วยหมาก แต่ไม่มีตาเดิน',
    blockadeBody:
      'มหาการปิดล้อมจบลงโดยฝ่ายขาวเป็นอัมพาต: ม้า โคน เม็ด เบี้ย และเรือ ยังอยู่ครบแต่หยุด ...Ng4 ไม่ได้เลย นี่คือภาพชัดที่สุดของคำกล่าวของครัมนิกที่ว่าหมากรุกไทยคือเกมท้ายที่ต้องวางแผนล่วงหน้า',
    blockadeCaption: 'เมนเดล–กรัลลาหลัง 31...Nf6 ฝ่ายขาวยอมแพ้',
    exploreAll: 'ดูบทเรียนสาธารณะทั้งหมด',
    attribution:
      'เกมและคำบรรยายดัดแปลงจาก ดร. เรอเน กรัลลา “Kramnik plays Makruk Thai” (The Chess Variant Pages, 2005)',
  },
};

function fenToBoard(fen: string): Board {
  return deserializeAnalysisPosition(fen)?.board ?? Array.from({ length: 8 }, () => Array(8).fill(null));
}

const CRITICAL_BOARD = fenToBoard(CRITICAL_FEN);
const BLOCKADE_BOARD = fenToBoard(BLOCKADE_FEN);

function DiagramBoard({ board, className = '' }: { board: Board; className?: string }) {
  const squares: Array<{ file: string; rank: number; piece: Board[number][number] }> = [];
  const files = 'abcdefgh';
  for (let row = 7; row >= 0; row -= 1) {
    for (let col = 0; col < 8; col += 1) {
      squares.push({ file: files[col], rank: row + 1, piece: board[row][col] });
    }
  }

  return (
    <div
      className={`relative aspect-square overflow-hidden rounded-card border border-border shadow-[0_6px_18px_rgba(0,0,0,0.12)] ${className}`}
      aria-hidden="true"
    >
      <div className="grid h-full w-full" style={{ gridTemplateColumns: 'repeat(8, minmax(0, 1fr))' }}>
        {squares.map(({ file, rank, piece }, index) => {
          const rowIndex = Math.floor(index / 8);
          const colIndex = index % 8;
          const light = (rowIndex + colIndex) % 2 === 0;
          return (
            <div
              key={`${file}${rank}`}
              className="relative"
              style={{
                background: light ? '#d6b98d' : '#c9aa7b',
                boxShadow: 'inset 0 0 0 0.5px rgba(140, 107, 66, 0.85)',
              }}
            >
              {piece && (
                <div className="absolute inset-[5%] flex items-center justify-center">
                  <PieceSVG type={piece.type} color={piece.color} className="h-full w-full" />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function pick(value: Copy, lang: Language): string {
  return value[lang];
}

export default function KramnikMakrukPage() {
  const { lang } = useTranslation();
  const copy = COPY[lang];

  return (
    <div className="min-h-screen bg-surface flex flex-col">
      <Header active="studies" subtitle={copy.eyebrow} />

      <main id="main-content" className="flex-1">
        <header className="border-b border-border">
          <div className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
            <p className="ui-eyebrow text-accent-text">{copy.eyebrow}</p>
            <h1 className="ui-title mt-2 max-w-3xl font-display text-3xl font-bold leading-[1.1] tracking-tight text-text-bright sm:text-5xl">
              {copy.title}
            </h1>
            <p className="ui-body mt-5 max-w-3xl text-base leading-8 sm:text-lg">{copy.intro}</p>
            <blockquote className="mt-8 max-w-3xl border-l-2 border-gold-soft pl-4">
              <p className="text-lg leading-8 text-text-bright">{copy.quote}</p>
              <footer className="mt-2 text-sm text-text-dim">— {copy.quoteAttribution}</footer>
            </blockquote>
          </div>
        </header>

        <div className="mx-auto w-full max-w-5xl px-4 sm:px-6">
          <section className="border-b border-border py-12">
            <h2 className="font-display text-xl font-bold tracking-tight text-text-bright">{copy.lessonsTitle}</h2>
            <ul className="mt-4 max-w-3xl list-disc space-y-2 pl-5 text-base leading-8 text-text">
              {copy.lessons.map((lesson) => (
                <li key={lesson}>{lesson}</li>
              ))}
            </ul>
          </section>

          <section className="border-b border-border py-12">
            <div className="grid gap-6 sm:grid-cols-2">
              {copy.games.map((game) => (
                <article key={game.chapterId} className="flex flex-col rounded-card border border-border bg-surface-alt/50 p-6">
                  <p className="ui-eyebrow text-accent-text">{pick(game.meta, lang)}</p>
                  <h2 className="mt-1 font-display text-xl font-bold tracking-tight text-text-bright">
                    {pick(game.title, lang)}
                  </h2>
                  <p className="mt-3 flex-1 text-sm leading-7 text-text-dim">{pick(game.body, lang)}</p>
                  <a
                    href={studyChapterRoute(KRAMNIK_STUDY_ID, game.chapterId)}
                    className="mt-5 inline-flex w-fit items-center rounded-control border border-border px-4 py-2 text-sm font-semibold text-text-bright transition-colors hover:border-accent hover:text-accent-text"
                  >
                    {pick(game.cta, lang)}
                  </a>
                </article>
              ))}
            </div>
            <a
              href={studyRoute(KRAMNIK_STUDY_ID)}
              className="mt-4 inline-block text-sm font-medium text-text-dim underline-offset-4 hover:text-text-bright hover:underline"
            >
              {copy.exploreAll}
            </a>
          </section>

          <section className="border-b border-border py-12">
            <div className="grid items-center gap-8 md:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
              <div>
                <DiagramBoard board={CRITICAL_BOARD} />
                <p className="mt-2 text-xs text-text-dim">{copy.criticalCaption}</p>
              </div>
              <div>
                <h2 className="font-display text-xl font-bold tracking-tight text-text-bright">{copy.wrongMovieTitle}</h2>
                <p className="mt-3 max-w-xl text-base leading-8 text-text-dim">{copy.wrongMovieBody}</p>
              </div>
            </div>
          </section>

          <section className="border-b border-border py-12">
            <div className="grid items-center gap-8 md:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
              <div>
                <DiagramBoard board={BLOCKADE_BOARD} />
                <p className="mt-2 text-xs text-text-dim">{copy.blockadeCaption}</p>
              </div>
              <div>
                <h2 className="font-display text-xl font-bold tracking-tight text-text-bright">{copy.blockadeTitle}</h2>
                <p className="mt-3 max-w-xl text-base leading-8 text-text-dim">{copy.blockadeBody}</p>
              </div>
            </div>
          </section>

          <p className="py-8 text-xs leading-6 text-text-dim">{copy.attribution}</p>
        </div>
      </main>

      <Footer />
    </div>
  );
}
