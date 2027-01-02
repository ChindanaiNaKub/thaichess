import type { SeoPuzzleEntry } from './seoPuzzleManifest';
import type { PuzzlePiecePlacement } from './puzzlePosition';
import type { PieceColor, PieceType } from './types';
import { routes } from './appRoutePaths';

/** Puzzle data is injected so the client loads the puzzle catalogue only on puzzle routes. */
export interface SeoPuzzleSource {
  entries: SeoPuzzleEntry[];
  findById(id: number): SeoPuzzleEntry | undefined;
  isIndexable(id: number): boolean;
  paths(): string[];
}

export const DEFAULT_SEO_IMAGE_PATH = '/og-felt-table.jpg';

/**
 * Static lastmod for sitemap entries. Bump when indexable content changes;
 * a per-request "today" date tells Google nothing about real content changes.
 */
export const SEO_SITEMAP_LASTMOD = '2026-12-29';

export interface SeoStudyData {
  id: string;
  name: string;
  description: string;
  visibility: 'public' | 'unlisted' | 'private';
}

export function truncateSeoDescription(value: string, maxLength = 160): string {
  const normalized = value.replace(/\s+/g, ' ').trim();
  if (normalized.length <= maxLength) return normalized;
  return `${normalized.slice(0, Math.max(0, maxLength - 1)).trimEnd()}…`;
}

export function getStudySeoTitle(name: string): string {
  return `${name.trim().slice(0, 100)} • Study • ThaiChess`;
}

export interface SeoRouteData {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
  robots?: string;
  type?: 'website' | 'article';
  image?: string;
  structuredData?: Record<string, unknown>[];
  snapshot?: SeoSnapshot;
  /** Dominant content language of the page; drives <html lang> and og:locale. */
  lang?: 'en' | 'th';
}

const OG_LOCALE_BY_LANG: Record<'en' | 'th', string> = {
  en: 'en_US',
  th: 'th_TH',
};

export function getOgLocale(lang: 'en' | 'th'): string {
  return OG_LOCALE_BY_LANG[lang];
}

export function getSeoImageUrl(baseUrl: string, imagePath = DEFAULT_SEO_IMAGE_PATH): string {
  return new URL(imagePath, `${baseUrl}/`).toString();
}

export interface SeoTextBlock {
  text: string;
  lang?: 'en' | 'th';
}

export interface SeoSnapshotLink {
  href: string;
  label: string;
  lang?: 'en' | 'th';
}

export interface SeoSnapshotBoardPiece {
  square: string;
  glyph: string;
  side: PieceColor;
}

export interface SeoSnapshotBoard {
  sideToMove: PieceColor;
  pieces: SeoSnapshotBoardPiece[];
}

export interface SeoSnapshot {
  kicker?: SeoTextBlock;
  heading?: SeoTextBlock;
  paragraphs?: SeoTextBlock[];
  bullets?: SeoTextBlock[];
  links?: SeoSnapshotLink[];
  board?: SeoSnapshotBoard;
}

const BOARD_GLYPHS: Record<PieceType, { white: string; black: string }> = {
  K: { white: '♔', black: '♚' },
  M: { white: '♕', black: '♛' },
  S: { white: '♗', black: '♝' },
  R: { white: '♖', black: '♜' },
  N: { white: '♘', black: '♞' },
  P: { white: '♙', black: '♟' },
  PM: { white: '♕', black: '♛' },
};

export function toSeoSnapshotPieces(pieceList: PuzzlePiecePlacement[]): SeoSnapshotBoardPiece[] {
  return pieceList.map((piece) => ({
    square: piece.square,
    glyph: BOARD_GLYPHS[piece.type][piece.color],
    side: piece.color,
  }));
}

const defaultKeywords = [
  'ThaiChess',
  'Makruk',
  'Thai chess',
  'หมากรุกไทย',
  'เล่นหมากรุกไทย',
  'เล่นหมากรุกไทยออนไลน์',
  'กติกาหมากรุกไทย',
  'วิธีเล่นหมากรุกไทย',
  'สอนหมากรุกไทย',
  'หมากรุกไทยออนไลน์',
  'play ThaiChess online',
  'Makruk puzzles',
  'Thai chess strategy',
  'Makruk rules',
  'Thai chess counting rule',
  'อุกจตุรงค์',
  'Cambodian chess',
  'หมากรุกไทยกับหมากรุกสากล',
  'Thai chess vs chess',
  'Makruk endgame',
  'หมากรุกไทยขั้นเทพ',
  'โปรแกรมหมากรุกไทย',
];

function getPublicPuzzleSeoTitle(title: string): string {
  return title
    .replace(/\s*\([0-9a-f]{8}\s*@\s*ply\s*\d+\)$/i, '')
    .replace(/^Real-Game\s+/i, '')
    .trim();
}

function buildWebsiteSchema(baseUrl: string): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'ThaiChess',
    alternateName: 'Makruk Thai Chess / หมากรุกไทย',
    url: baseUrl,
    description: 'Play ThaiChess online for free with friends, bots, and puzzles. Makruk is also known in Thai as หมากรุกไทย.',
    inLanguage: ['en', 'th'],
    image: getSeoImageUrl(baseUrl),
    publisher: {
      '@type': 'Organization',
      name: 'ThaiChess',
      url: baseUrl,
      logo: {
        '@type': 'ImageObject',
        url: new URL('/icon-512.png', `${baseUrl}/`).toString(),
      },
    },
  };
}

function buildWebApplicationSchema(baseUrl: string): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'ThaiChess',
    applicationCategory: 'GameApplication',
    operatingSystem: 'Web',
    url: baseUrl,
    browserRequirements: 'Requires JavaScript and a modern browser.',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
    inLanguage: ['en', 'th'],
    keywords: defaultKeywords.join(', '),
  };
}

function buildHomeFaqSchema(): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: 'What is ThaiChess?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'ThaiChess, also called Makruk, is the traditional chess variant of Thailand with its own pieces, openings, and endgame ideas.',
        },
      },
      {
        '@type': 'Question',
        name: 'หมากรุกไทยคืออะไร?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'หมากรุกไทยหรือ Makruk เป็นหมากรุกดั้งเดิมของไทย มีการเดินหมาก กติกาหงาย และกฎการนับที่เป็นเอกลักษณ์ต่างจากหมากรุกสากล',
        },
      },
      {
        '@type': 'Question',
        name: 'Can I play ThaiChess online for free?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes. ThaiChess lets you play online for free in your browser.',
        },
      },
      {
        '@type': 'Question',
        name: 'เล่นหมากรุกไทยออนไลน์ฟรีได้ไหม?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'ได้ เล่นหมากรุกไทยออนไลน์ฟรีได้ทันทีในเบราว์เซอร์ ไม่ต้องติดตั้ง และโหมดหลักไม่บังคับสมัครสมาชิก',
        },
      },
      {
        '@type': 'Question',
        name: 'Can I play ThaiChess with friends or against a bot?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes. You can create private games for friends, play local games, solve puzzles, and practice against a bot.',
        },
      },
      {
        '@type': 'Question',
        name: 'Do I need an account to start playing?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'No. Core gameplay is available without registration.',
        },
      },
    ],
  };
}

function buildFaqSchema(entries: Array<{ question: string; answer: string }>): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: entries.map((entry) => ({
      '@type': 'Question',
      name: entry.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: entry.answer,
      },
    })),
  };
}

function normalizeSeoPath(pathname: string): string {
  const pathOnly = pathname.split('?')[0].split('#')[0] || '/';

  if (pathOnly === '/') {
    return '/';
  }

  return pathOnly.replace(/\/+$/, '') || '/';
}

export function getPublicSeoRoute(
  pathname: string,
  baseUrl: string,
  puzzles?: SeoPuzzleSource,
  study?: SeoStudyData,
): SeoRouteData {
  const cleanPath = normalizeSeoPath(pathname);
  const defaultImage = getSeoImageUrl(baseUrl);

  if (cleanPath === '/') {
    return {
      title: 'หมากรุกไทย | เล่นหมากรุกไทยออนไลน์ฟรี | ThaiChess',
      description: 'หมากรุกไทยออนไลน์ฟรี เล่นกับเพื่อน ฝึกกับบอท แก้โจทย์ และเรียนกติกาหมากรุกไทยได้ทันทีในเบราว์เซอร์ ไม่ต้องสมัคร',
      path: '/',
      lang: 'th',
      keywords: [...defaultKeywords, 'เล่นหมากรุกไทยฟรี', 'หมากรุกไทยออนไลน์', 'สอนหมากรุกไทย', 'Makruk online free', 'Thai chess online free'],
      type: 'website',
      image: defaultImage,
      structuredData: [
        buildWebsiteSchema(baseUrl),
        buildWebApplicationSchema(baseUrl),
        buildHomeFaqSchema(),
      ],
      snapshot: {
        kicker: { text: 'ThaiChess • Makruk • หมากรุกไทย' },
        heading: { text: 'หมากรุกไทย เล่นออนไลน์ได้ทันที', lang: 'th' },
        paragraphs: [
          { text: 'หมากรุกไทยหรือ Makruk เป็นหมากรุกดั้งเดิมของไทย เว็บไซต์นี้ให้เล่นหมากรุกไทยออนไลน์ฟรี ฝึกกับบอท แก้โจทย์ และเรียนรู้กติกา', lang: 'th' },
          { text: 'หมากรุกไทยใช้กระดาน 8×8 มีขุน เม็ด โคน ม้า เรือ และเบี้ย เบี้ยเริ่มที่แถวสาม หงายเป็นเบี้ยหงาย และมีกฎการนับในช่วงท้ายเกม', lang: 'th' },
        ],
        bullets: [
          { text: 'เล่นหมากรุกไทยออนไลน์กับเพื่อนหรือผู้เล่นทั่วโลก', lang: 'th' },
          { text: 'ฝึกหมากรุกไทยกับบอทและเรียนรู้จากบทเรียน', lang: 'th' },
          { text: 'แก้โจทย์หมากรุกไทยเพื่อพัฒนาทักษะการคำนวณ', lang: 'th' },
        ],
        links: [
          { href: '/what-is-makruk', label: 'หมากรุกไทยคืออะไร', lang: 'th' },
          { href: '/how-to-play-makruk', label: 'วิธีเล่นหมากรุกไทย', lang: 'th' },
          { href: '/play-makruk-online', label: 'เริ่มเล่นหมากรุกไทย', lang: 'th' },
          { href: '/puzzles', label: 'โจทย์หมากรุกไทย', lang: 'th' },
          { href: '/lessons', label: 'บทเรียนหมากรุกไทย', lang: 'th' },
          { href: '/bot', label: 'เล่นกับบอท', lang: 'th' },
          { href: '/about', label: 'เกี่ยวกับ ThaiChess', lang: 'th' },
        ],
      },
    };
  }

  if (cleanPath === '/about') {
    return {
      title: 'About ThaiChess | Learn Makruk and the Mission Behind the Site',
      description: 'Learn what ThaiChess, or Makruk / หมากรุกไทย, is and why this open-source project exists to make traditional Thai chess easier to play and discover online.',
      path: '/about',
      lang: 'en',
      keywords: [...defaultKeywords, 'what is Makruk', 'Thai chess rules'],
      image: defaultImage,
      structuredData: [
        {
          '@context': 'https://schema.org',
          '@type': 'AboutPage',
          name: 'About ThaiChess',
          url: `${baseUrl}/about`,
          description: 'Background on ThaiChess, Makruk, and the project mission.',
        },
      ],
      snapshot: {
        heading: { text: 'About ThaiChess' },
        paragraphs: [
          { text: 'ThaiChess is an open-source project focused on making Makruk easier to learn, play, and discover online.' },
          { text: 'เป้าหมายของโปรเจกต์คือช่วยให้คนค้นพบหมากรุกไทยมากขึ้น และมีที่เล่นออนไลน์ที่ใช้ง่าย', lang: 'th' },
        ],
        links: [
          { href: '/what-is-makruk', label: 'What is Makruk?' },
          { href: '/how-to-play-makruk', label: 'วิธีเล่นหมากรุกไทย', lang: 'th' },
          { href: '/play-makruk-online', label: 'Play Makruk online' },
        ],
      },
    };
  }

  if (cleanPath === '/games') {
    return {
      title: 'Recent ThaiChess Games | Browse Finished Makruk Games',
      description: 'Browse recent finished ThaiChess games, review results, and open move analysis for completed Makruk matches.',
      path: '/games',
      lang: 'en',
      keywords: [...defaultKeywords, 'Thai chess games', 'Makruk game archive'],
      image: defaultImage,
      structuredData: [
        {
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: 'Recent ThaiChess Games',
          url: `${baseUrl}/games`,
          description: 'A public archive of recent completed ThaiChess games.',
        },
      ],
      snapshot: {
        heading: { text: 'Recent Makruk Games' },
        paragraphs: [
          { text: 'Browse recent finished Makruk games, review results, and open move analysis for completed matches.' },
          { text: 'ดูเกมหมากรุกไทยที่จบแล้วเพื่อศึกษาผลการแข่งขันและรูปแบบการเดินหมาก', lang: 'th' },
        ],
        links: [
          { href: '/leaderboard', label: 'Leaderboard' },
          { href: '/quick-play', label: 'Quick Play' },
          { href: '/play-makruk-online', label: 'Play Makruk online' },
        ],
      },
    };
  }

  if (cleanPath === '/leaderboard') {
    return {
      title: 'ThaiChess Leaderboard | Top Rated Makruk Players',
      description: 'See the top rated ThaiChess players, compare Makruk ratings, and track the strongest active competitors on the leaderboard.',
      path: '/leaderboard',
      lang: 'en',
      keywords: [...defaultKeywords, 'Makruk leaderboard', 'Thai chess rating', 'top Makruk players'],
      image: defaultImage,
      structuredData: [
        {
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: 'ThaiChess Leaderboard',
          url: `${baseUrl}/leaderboard`,
          description: 'A public leaderboard of rated ThaiChess players.',
        },
      ],
      snapshot: {
        heading: { text: 'Makruk Leaderboard' },
        paragraphs: [
          { text: 'Track the top rated ThaiChess players and compare Makruk ratings on the public leaderboard.' },
          { text: 'ติดตามผู้เล่นหมากรุกไทยที่มีเรตสูงสุดและดูอันดับล่าสุด', lang: 'th' },
        ],
        links: [
          { href: '/quick-play', label: 'Quick Play' },
          { href: '/games', label: 'Recent games' },
          { href: '/bot', label: 'Practice vs bot' },
        ],
      },
    };
  }

  if (cleanPath === '/database') {
    return {
      title: 'Makruk Game Database | Search Finished ThaiChess Games',
      description: 'Search finished ThaiChess games by player, result, rating, and mode to study real Makruk positions and review complete game records.',
      path: '/database',
      lang: 'en',
      keywords: [...defaultKeywords, 'Makruk database', 'Thai chess game database', 'Makruk archive'],
      image: defaultImage,
      structuredData: [
        {
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: 'ThaiChess Game Database',
          url: `${baseUrl}/database`,
          description: 'A searchable archive of finished ThaiChess games.',
        },
      ],
      snapshot: {
        heading: { text: 'Makruk Game Database' },
        paragraphs: [
          { text: 'Search finished Makruk games by player, result, rating, and mode, then open full analysis for any game.' },
          { text: 'ค้นหาเกมหมากรุกไทยที่จบแล้วตามชื่อผู้เล่น ผลลัพธ์ เรต และโหมดการเล่น แล้วเปิดวิเคราะห์ต่อได้ทันที', lang: 'th' },
        ],
        links: [
          { href: '/openings', label: 'Opening Explorer' },
          { href: '/games', label: 'Recent games' },
          { href: '/leaderboard', label: 'Leaderboard' },
        ],
      },
    };
  }

  if (cleanPath === '/openings') {
    return {
      title: 'Makruk Opening Explorer | Study ThaiChess Positions',
      description: 'Explore ThaiChess opening positions, browse common continuations, and jump from a Makruk position into matching finished games.',
      path: '/openings',
      lang: 'en',
      keywords: [...defaultKeywords, 'Makruk openings', 'Thai chess opening explorer', 'Makruk position explorer'],
      image: defaultImage,
      structuredData: [
        {
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: 'ThaiChess Opening Explorer',
          url: `${baseUrl}/openings`,
          description: 'An interactive explorer for Makruk opening positions and related finished games.',
        },
      ],
      snapshot: {
        heading: { text: 'Makruk Opening Explorer' },
        paragraphs: [
          { text: 'Explore common continuations from a Makruk position and jump into finished games that reached the same setup.' },
          { text: 'สำรวจรูปแบบโอเพนนิงหมากรุกไทยจากตำแหน่งบนกระดาน และเปิดดูเกมจริงที่เดินมาถึงตำแหน่งเดียวกัน', lang: 'th' },
        ],
        links: [
          { href: '/database', label: 'Game Database' },
          { href: '/games', label: 'Recent games' },
          { href: '/bot', label: 'Practice vs bot' },
        ],
      },
    };
  }

  if (cleanPath === '/what-is-makruk') {
    return {
      title: 'หมากรุกไทยคืออะไร | กติกาและที่มาของหมากรุกไทย | What Is Makruk',
      description: 'หมากรุกไทยคือหมากรุกดั้งเดิมของไทย อธิบายความต่างจากหมากรุกสากล การเดินหมาก การหงาย และกฎการนับแบบเข้าใจง่าย',
      path: '/what-is-makruk',
      lang: 'th',
      keywords: [...defaultKeywords, 'what is Makruk', 'learn Makruk', 'Thai chess explained', 'หมากรุกไทยคืออะไร'],
      type: 'article',
      image: defaultImage,
      structuredData: [
        {
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: 'หมากรุกไทยคืออะไร',
          about: ['Makruk', 'Thai chess', 'หมากรุกไทย'],
          url: `${baseUrl}/what-is-makruk`,
          description: 'หมากรุกไทยคือหมากรุกดั้งเดิมของไทย และต่างจากหมากรุกสากลอย่างไร',
          inLanguage: ['en', 'th'],
          image: defaultImage,
        },
        buildFaqSchema([
          {
            question: 'Is Makruk the same as western chess?',
            answer: 'No. Makruk is related to chess, but the pieces and strategic patterns are different enough that it should be treated as its own game.',
          },
          {
            question: 'Is Makruk hard to learn?',
            answer: 'The basic rules are approachable. Most players can start after learning the piece movement, promotion, and the main endgame draw rules.',
          },
          {
            question: 'หมากรุกไทยต่างจากหมากรุกสากลอย่างไร?',
            answer: 'หมากรุกไทยไม่มีการเข้าป้อม ไม่กินหมากผ่านทาง และมีกฎการหงายกับกฎการนับที่เป็นเอกลักษณ์ ทำให้จังหวะและแผนการเล่นต่างจากหมากรุกสากล',
          },
        ]),
      ],
      snapshot: {
        heading: { text: 'หมากรุกไทยคืออะไร', lang: 'th' },
        paragraphs: [
          { text: 'หมากรุกไทยเป็นหมากรุกดั้งเดิมของไทย แม้จะเกี่ยวข้องกับหมากรุกสากล แต่รูปแบบการเดินหมากและแผนการเล่นมีเอกลักษณ์ของตัวเอง', lang: 'th' },
          { text: 'เม็ดเดินได้สั้นกว่าควีน โคนเดินต่างจากบิชอป เบี้ยเริ่มที่แถวสาม และช่วงท้ายเกมมีกฎการนับ', lang: 'th' },
        ],
        bullets: [
          { text: 'หมากรุกไทยต่างจากหมากรุกสากลอย่างไร', lang: 'th' },
          { text: 'การหงายเบี้ยและกฎการนับที่มือใหม่ต้องรู้', lang: 'th' },
        ],
        links: [
          { href: '/how-to-play-makruk', label: 'วิธีเล่นหมากรุกไทย', lang: 'th' },
          { href: '/play-makruk-online', label: 'เล่นหมากรุกไทยออนไลน์', lang: 'th' },
          { href: '/lessons', label: 'บทเรียนหมากรุกไทย', lang: 'th' },
          { href: '/puzzles', label: 'โจทย์หมากรุกไทย', lang: 'th' },
        ],
      },
    };
  }

  if (cleanPath === '/how-to-play-makruk') {
    return {
      title: 'วิธีเล่นหมากรุกไทย | กติกาหมากรุกไทยสำหรับมือใหม่ | How to Play Makruk',
      description: 'สอนวิธีเล่นหมากรุกไทย กติกาหมากรุกไทย การเดินหมากแต่ละตัว การหงาย และกฎการนับสำหรับผู้เริ่มเล่น Learn how to play Makruk with board setup, piece movement, promotion, and the counting rule.',
      path: '/how-to-play-makruk',
      lang: 'th',
      keywords: [...defaultKeywords, 'กติกาหมากรุกไทย', 'วิธีเล่นหมากรุกไทย', 'สอนหมากรุกไทย', 'Makruk rules', 'Thai chess rules', 'how to play Makruk', 'หมากรุกไทยขั้นเทพ'],
      type: 'article',
      image: defaultImage,
      structuredData: [
        {
          '@context': 'https://schema.org',
          '@type': 'HowTo',
          name: 'วิธีเล่นหมากรุกไทย | How to Play Makruk',
          url: `${baseUrl}/how-to-play-makruk`,
          description: 'คู่มือสอนหมากรุกไทยสำหรับมือใหม่ A beginner-friendly guide to the rules of Thai chess.',
          inLanguage: ['en', 'th'],
          image: defaultImage,
        },
        buildFaqSchema([
          {
            question: 'หมากรุกไทยมีการเข้าป้อมหรือกินหมากผ่านทางไหม?',
            answer: 'ไม่มี หมากรุกไทยไม่มีการเข้าป้อม ไม่มีการกินหมากผ่านทาง และเบี้ยเดินหนึ่งช่องตลอด',
          },
          {
            question: 'กฎการนับคืออะไร?',
            answer: 'กฎการนับเป็นวิธีจำกัดจำนวนเทิร์นเมื่อเหลือตัวหมากน้อย เพื่อป้องกันการยื้อเกม ถ้าฝ่ายที่เหนือกว่าไม่สามารถรุกจนได้ภายในเทิร์นที่กำหนด จะเสมอ',
          },
          {
            question: 'Does Makruk have castling or en passant?',
            answer: 'No. Makruk has no castling, no en passant, and no two-square pawn jump.',
          },
          {
            question: 'What is the hardest rule for beginners?',
            answer: 'Usually the counting rule, because it affects how some winning endgames are converted or drawn.',
          },
        ]),
      ],
      snapshot: {
        heading: { text: 'วิธีเล่นหมากรุกไทย', lang: 'th' },
        paragraphs: [
          { text: 'Learn the board setup, piece movement, promotion, and the counting rule in a practical guide for new Makruk players.' },
          { text: 'เรียนรู้การจัดกระดาน การเดินหมากแต่ละตัว การหงายเบี้ย และกฎการนับสำหรับผู้เริ่มเล่นหมากรุกไทย', lang: 'th' },
        ],
        bullets: [
          { text: 'การจัดกระดานและตำแหน่งเริ่มต้น', lang: 'th' },
          { text: 'การเดินหมากแต่ละตัวในหมากรุกไทย', lang: 'th' },
          { text: 'กฎการหงายและการรุกจน', lang: 'th' },
          { text: 'กฎการนับที่มือใหม่ต้องรู้', lang: 'th' },
          { text: 'Board setup and starting position.' },
          { text: 'How each piece moves in Thai chess.' },
        ],
        links: [
          { href: '/what-is-makruk', label: 'What is Makruk?' },
          { href: '/play-makruk-online', label: 'Play Makruk online' },
          { href: '/lessons', label: 'บทเรียนหมากรุกไทย', lang: 'th' },
          { href: '/puzzles', label: 'โจทย์หมากรุกไทย', lang: 'th' },
        ],
      },
    };
  }

  if (cleanPath === '/play-makruk-online') {
    return {
      title: 'เล่นหมากรุกไทยออนไลน์ | หมากรุกไทยในเบราว์เซอร์ | ThaiChess',
      description: 'เล่นหมากรุกไทยออนไลน์ฟรีในเบราว์เซอร์ เจอผู้เล่นจริง ฝึกกับบอท แก้โจทย์ และเรียนกติกาได้ทันที ไม่ต้องติดตั้ง',
      path: '/play-makruk-online',
      lang: 'th',
      keywords: [...defaultKeywords, 'play Makruk online', 'Thai chess online', 'browser Makruk', 'เล่นหมากรุกไทยออนไลน์'],
      type: 'article',
      image: defaultImage,
      structuredData: [
        {
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: 'เล่นหมากรุกไทยออนไลน์',
          about: ['Makruk', 'Thai chess online', 'หมากรุกไทย'],
          url: `${baseUrl}/play-makruk-online`,
          description: 'วิธีเริ่มเล่นหมากรุกไทยออนไลน์ในเบราว์เซอร์',
          inLanguage: ['en', 'th'],
          image: defaultImage,
        },
        buildFaqSchema([
          {
            question: 'Do I need an account to play Makruk online?',
            answer: 'No. Core play modes can be started without registration, though accounts help with rated play and a persistent identity.',
          },
          {
            question: 'What if there are not many live players online?',
            answer: 'Bot games and puzzles are still useful ways to practice Makruk while the live player pool is quiet.',
          },
          {
            question: 'เล่นหมากรุกไทยออนไลน์เริ่มยังไง?',
            answer: 'เปิดเว็บ ThaiChess แล้วเลือก Quick Play, เล่นกับบอท, หรือสร้างห้องเล่นกับเพื่อนได้ทันทีโดยไม่ต้องติดตั้งโปรแกรม',
          },
        ]),
      ],
      snapshot: {
        heading: { text: 'เล่นหมากรุกไทยออนไลน์', lang: 'th' },
        paragraphs: [
          { text: 'เริ่มเล่นหมากรุกไทยออนไลน์ได้ทันทีในเบราว์เซอร์ ทั้งแบบเจอผู้เล่นจริง เล่นกับบอท และฝึกจากโจทย์', lang: 'th' },
          { text: 'ไม่ต้องติดตั้งโปรแกรม และโหมดหลักไม่บังคับสมัครสมาชิก', lang: 'th' },
        ],
        links: [
          { href: '/quick-play', label: 'เล่นด่วน', lang: 'th' },
          { href: '/bot', label: 'เล่นกับบอท', lang: 'th' },
          { href: '/puzzles', label: 'โจทย์หมากรุกไทย', lang: 'th' },
          { href: '/lessons', label: 'บทเรียนหมากรุกไทย', lang: 'th' },
          { href: '/how-to-play-makruk', label: 'วิธีเล่นหมากรุกไทย', lang: 'th' },
        ],
      },
    };
  }

  if (cleanPath === '/kramnik-plays-makruk') {
    return {
      title: 'Kramnik Plays Makruk Thai | World Champion’s First Makruk Game | ThaiChess',
      description:
        'World Chess Champion Vladimir Kramnik played Makruk for the first time in 2004. Replay his annotated game against René Gralla and the “Great Blockade”, with ThaiChess commentary.',
      path: '/kramnik-plays-makruk',
      lang: 'en',
      keywords: [...defaultKeywords, 'Kramnik Makruk', 'Kramnik plays Makruk', 'Makruk classic games', 'Thai chess annotated games', 'หมากรุกไทย ครัมนิก'],
      type: 'article',
      image: defaultImage,
      structuredData: [
        {
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: 'Kramnik plays Makruk: the world champion’s first Makruk game',
          about: ['Makruk', 'Thai chess', 'Kramnik', 'หมากรุกไทย'],
          url: `${baseUrl}/kramnik-plays-makruk`,
          description: 'Annotated Makruk games from Vladimir Kramnik’s first encounter with Thai chess in 2004.',
          inLanguage: ['en', 'th'],
          image: defaultImage,
        },
        buildFaqSchema([
          {
            question: 'Did Kramnik play Makruk?',
            answer: 'Yes. In May 2004, World Chess Champion Vladimir Kramnik played Makruk for the first time in Bonn against Dr. René Gralla, learned the rules quickly, and won.',
          },
          {
            question: 'What is the Great Blockade in Makruk?',
            answer: 'It is a Makruk game where one side is left with almost every piece still on the board yet has no useful move, illustrating the strategic, endgame-like character of the game.',
          },
        ]),
      ],
      snapshot: {
        heading: { text: 'Kramnik plays Makruk' },
        paragraphs: [
          {
            text: 'In May 2004, World Chess Champion Vladimir Kramnik played Makruk for the first time at the Federal Hall of Arts in Bonn against Dr. René Gralla.',
          },
          {
            text: 'Replay the annotated Kramnik–Gralla game and “The Great Blockade” with move-by-move commentary on ThaiChess.',
          },
        ],
        bullets: [
          { text: 'Kramnik–Gralla, Bonn 2004' },
          { text: 'The Great Blockade, Mendel–Gralla, Hamburg 2004' },
          { text: 'No castling, no two-square pawn move; the met moves one step diagonally.' },
          { text: 'Pawns promote to met on rank 6.' },
        ],
        links: [
          { href: '/studies', label: 'Public studies', lang: 'en' },
          { href: '/makruk-strategy', label: 'Makruk strategy guide', lang: 'en' },
          { href: '/chess-to-makruk', label: 'Chess to Makruk', lang: 'en' },
        ],
      },
    };
  }

  if (cleanPath === '/makruk-strategy') {
    return {
      title: 'กลยุทธ์หมากรุกไทย | เปิดเกม กลางเกม ท้ายเกม | Makruk Strategy Guide',
      description: 'คู่มือกลยุทธ์หมากรุกไทยสำหรับคนเล่นหมากรุกสากล: สร้างรูปหมาก เปิดเกมด้วยม้า ดันเบี้ยสูงในกลางเกม และคิดกฎการนับในท้ายเกม Makruk strategy principles for opening, middlegame, and endgame.',
      path: '/makruk-strategy',
      lang: 'th',
      keywords: [...defaultKeywords, 'กลยุทธ์หมากรุกไทย', 'การเปิดเกมหมากรุกไทย', 'เกมกลางหมากรุกไทย', 'กฎการนับ', 'Makruk strategy', 'Makruk opening principles', 'Makruk endgame'],
      type: 'article',
      image: defaultImage,
      structuredData: [
        {
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: 'กลยุทธ์หมากรุกไทย: เปิดเกม กลางเกม ท้ายเกม',
          about: ['Makruk', 'Thai chess', 'หมากรุกไทย'],
          url: `${baseUrl}/makruk-strategy`,
          description: 'หลักการเล่นหมากรุกไทยในแต่ละช่วงเกม พร้อมแผนภาพกระดานและตารางกฎการนับ',
          inLanguage: ['en', 'th'],
          image: defaultImage,
        },
        buildFaqSchema([
          {
            question: 'หมากรุกไทยมีเป้าหมายอย่างไรในเปิดเกม?',
            answer: 'เป้าหมายคือการสร้างรูปหมากที่ดี: แผงเบี้ยติดกัน ขึ้นม้าไปช่องที่ได้เปรียบ และวางโคนกับเม็ดค้ำไว้กับแผงเบี้ย ไม่ใช่การบุกทันที',
          },
          {
            question: 'เบี้ยสูงในหมากรุกไทยคืออะไร?',
            answer: 'เบี้ยสูงคือเบี้ยที่ขึ้นไปอยู่แถว 5 และกดพื้นที่ตัวหมากอีกฝ่าย คุณค่าสูงสุดเมื่ออยู่หน้าโคน รองลงมาคือหน้าเม็ด หน้าขุน หน้าม้า และหน้าเรือ',
          },
          {
            question: 'กฎการนับในท้ายเกมหมากรุกไทยคืออะไร?',
            answer: 'เมื่อไม่มีเบี้ยที่ยังไม่หงาย ฝ่ายเสียเปรียบเริ่มนับได้ 64 ตา หรือเมื่อเหลือขุนเดี่ยวจะเริ่มนับใหม่ตามตัวหมากของฝ่ายที่เป็นต่อ เช่น เรือหนึ่งตัวได้ 16 ตา สองเรือได้ 8 ตา',
          },
        ]),
      ],
      snapshot: {
        heading: { text: 'กลยุทธ์หมากรุกไทย', lang: 'th' },
        paragraphs: [
          { text: 'หมากรุกไทยเป็นเกมที่ชนะด้วยรูปหมากและจังหวะ ไม่ใช่การบุกเร็ว เป้าหมายในเปิดเกมคือแผงเบี้ยติดกันและตำแหน่งม้าที่ดี', lang: 'th' },
          { text: 'ในกลางเกมใช้เบี้ยสูงกดพื้นที่และตีโคนที่ติดกับง่าย ส่วนท้ายเกมให้คิดเรื่องกฎการนับก่อนถอดหมากทุกครั้ง' },
          { text: 'A chess player’s guide to Makruk: build a formation, cramp with a high pawn, and count before trading in the endgame.' },
        ],
        bullets: [
          { text: 'รูปเปิดยอดนิยม: ม้าโยงขวา ม้าเทียม ม้าซ้าย ม้ามังกร', lang: 'th' },
          { text: 'แผนภาพกระดาน: เบี้ยคู่ เบี้ยลอย เบี้ยซ้อน และเบี้ยสูง', lang: 'th' },
          { text: 'ตารางกฎการนับตัวหมาก: สองเรือ 8 ตา หนึ่งเรือ 16 ตา หนึ่งโคน 44 ตา', lang: 'th' },
          { text: 'Chess-to-Makruk concept translation table.' },
        ],
        links: [
          { href: '/how-to-play-makruk', label: 'วิธีเล่นหมากรุกไทย', lang: 'th' },
          { href: '/chess-to-makruk', label: 'หมากรุกสากลสู่หมากรุกไทย', lang: 'th' },
          { href: '/lessons', label: 'บทเรียนหมากรุกไทย', lang: 'th' },
          { href: '/puzzles', label: 'โจทย์หมากรุกไทย', lang: 'th' },
          { href: '/bot', label: 'เล่นกับบอท', lang: 'th' },
        ],
      },
    };
  }

  if (cleanPath === '/chess-to-makruk') {
    return {
      title: 'Chess to Makruk: Guide for Chess Players | ThaiChess',
      description: 'Learn how chess skills transfer to Makruk, the Thai chess game. Compare piece moves, openings, and endgame rules with a practical guide for chess players.',
      path: '/chess-to-makruk',
      lang: 'en',
      keywords: [...defaultKeywords, 'chess to makruk', 'makruk for chess players', 'Thai chess for chess players'],
      type: 'article',
      image: defaultImage,
      structuredData: [
        {
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: 'Chess to Makruk: Guide for Chess Players',
          about: ['Makruk', 'Thai chess', 'chess to Makruk'],
          url: `${baseUrl}/chess-to-makruk`,
          description: 'A practical transition guide from chess to Makruk, covering piece movement changes, openings, and the counting rule.',
          inLanguage: 'en',
          image: defaultImage,
        },
      ],
      snapshot: {
        heading: { text: 'Chess to Makruk', lang: 'en' },
        paragraphs: [
          { text: 'If you already play chess, most of Makruk will feel familiar. The board is 8x8 and the goal is checkmate, but the met is weaker than a queen and the khon moves differently from a bishop.', lang: 'en' },
          { text: 'Pawns start on rank 3 and promote to met on rank 6. There is no castling, no en passant, and no two-square pawn jump.', lang: 'en' },
          { text: 'Try each changed piece on an interactive board, then use the counting rule when no pawns remain to understand Makruk endgames.', lang: 'en' },
        ],
        bullets: [
          { text: 'The met moves one square diagonally in any direction.', lang: 'en' },
          { text: 'The khon moves one square diagonally or one square forward.', lang: 'en' },
          { text: 'Pawns begin on rank 3 and never move two squares.', lang: 'en' },
          { text: 'The counting rule limits how long the stronger side can try to win.', lang: 'en' },
        ],
        links: [
          { href: '/what-is-makruk', label: 'What is Makruk?', lang: 'en' },
          { href: '/how-to-play-makruk', label: 'How to play Makruk', lang: 'en' },
          { href: '/puzzles', label: 'Makruk puzzles', lang: 'en' },
          { href: '/lessons', label: 'Makruk lessons', lang: 'en' },
        ],
      },
    };
  }

  if (cleanPath === '/puzzles') {
    return {
      title: 'ThaiChess Puzzles | Practice Makruk Tactics Online',
      description: 'Solve ThaiChess puzzles online and practice Makruk tactics, mating patterns, and calculation across beginner to advanced difficulty.',
      path: '/puzzles',
      lang: 'en',
      keywords: [...defaultKeywords, 'Makruk tactics', 'Thai chess puzzles', 'โจทย์หมากรุกไทย'],
      image: defaultImage,
      structuredData: [
        {
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: 'ThaiChess Puzzles',
          url: `${baseUrl}/puzzles`,
          description: 'A collection of interactive ThaiChess puzzles.',
        },
      ],
      snapshot: {
        heading: { text: 'Makruk Puzzles' },
        paragraphs: [
          { text: 'Practice Makruk tactics online with interactive puzzles that cover calculation, mating patterns, and material-winning ideas.' },
          { text: 'ฝึกโจทย์หมากรุกไทยเพื่อพัฒนาการคำนวณและรูปแบบรุกที่ใช้ได้จริง', lang: 'th' },
        ],
        links: [
          { href: '/lessons', label: 'Makruk lessons' },
          { href: '/how-to-play-makruk', label: 'วิธีเล่นหมากรุกไทย', lang: 'th' },
          { href: '/bot', label: 'Play vs Bot' },
          { href: '/play-makruk-online', label: 'Play Makruk online' },
          ...(puzzles?.entries ?? []).map((puzzle) => ({
            href: `/puzzle/${puzzle.id}`,
            label: getPublicPuzzleSeoTitle(puzzle.title),
          })),
        ],
      },
    };
  }

  if (cleanPath === '/training/coordinate') {
    return {
      title: 'Makruk Coordinate Training | ThaiChess',
      description: 'Practice Makruk square names with find-square and name-square drills. Train board coordinates in English or Thai.',
      path: '/training/coordinate',
      lang: 'en',
      keywords: [...defaultKeywords, 'Makruk coordinates', 'chess coordinate training', 'ฝึกพิกัดกระดาน'],
      image: defaultImage,
      snapshot: {
        heading: { text: 'Coordinate Training' },
        paragraphs: [
          { text: 'Train Makruk square recognition. Find a named square, or name a highlighted square, in English or Thai coordinates.' },
          { text: 'ฝึกจำพิกัดช่องหมากรุกไทย ทั้งโหมดหาช่องและโหมดบอกชื่อช่อง', lang: 'th' },
        ],
        links: [
          { href: '/puzzles', label: 'Makruk puzzles' },
          { href: '/lessons', label: 'Makruk lessons' },
        ],
      },
    };
  }

  if (cleanPath === '/lessons' || cleanPath === '/course' || cleanPath === '/course-path' || cleanPath === '/learn') {
    return {
      title: 'บทเรียนหมากรุกไทย | คอร์ส ThaiChess แบบเป็นลำดับ',
      description: 'เรียนหมากรุกไทยจากคอร์สบทเรียนที่มีคำอธิบาย กระดานโต้ตอบ และแบบฝึกที่เชื่อมกับแนวคิดจริง',
      path: '/lessons',
      lang: 'th',
      keywords: [...defaultKeywords, 'บทเรียนหมากรุกไทย', 'คอร์สหมากรุกไทย', 'เรียนหมากรุกไทย', 'Makruk lessons', 'Thai chess course'],
      image: defaultImage,
      structuredData: [
        {
          '@context': 'https://schema.org',
          '@type': 'Course',
          name: 'บทเรียนหมากรุกไทย ThaiChess',
          url: `${baseUrl}/lessons`,
          description: 'คอร์สหมากรุกไทยแบบเป็นลำดับ สำหรับผู้เริ่มต้น ระดับกลาง และระดับสูง',
          educationalLevel: ['Beginner', 'Intermediate', 'Advanced'],
        },
      ],
      snapshot: {
        heading: { text: 'บทเรียนหมากรุกไทย', lang: 'th' },
        paragraphs: [
          { text: 'เรียนหมากรุกไทยแบบเป็นลำดับจากบทเรียนที่มีคำอธิบาย กระดานโต้ตอบ และการฝึกใช้จริง', lang: 'th' },
        ],
        links: [
          { href: '/how-to-play-makruk', label: 'วิธีเล่นหมากรุกไทย', lang: 'th' },
          { href: '/puzzles', label: 'โจทย์หมากรุกไทย', lang: 'th' },
          { href: '/bot', label: 'ฝึกกับบอท', lang: 'th' },
          { href: '/play-makruk-online', label: 'เล่นหมากรุกไทยออนไลน์', lang: 'th' },
        ],
      },
    };
  }

  if (cleanPath.startsWith('/lessons/') || cleanPath.startsWith('/course/') || cleanPath.startsWith('/learn/')) {
    const lessonId = cleanPath.split('/')[2] ?? '';

    return {
      title: 'บทเรียนหมากรุกไทย | คอร์ส ThaiChess',
      description: 'เรียนบทเรียนหมากรุกไทยแบบโต้ตอบ มีขั้นตอนนำทาง แบบฝึก และโจทย์ต่อยอด',
      path: lessonId ? `/lessons/${lessonId}` : '/lessons',
      lang: 'th',
      keywords: [...defaultKeywords, 'บทเรียนหมากรุกไทย', 'Makruk lesson', 'Thai chess training'],
      image: defaultImage,
      structuredData: [
        {
          '@context': 'https://schema.org',
          '@type': 'LearningResource',
          name: 'บทเรียนหมากรุกไทย ThaiChess',
          url: lessonId ? `${baseUrl}/lessons/${lessonId}` : `${baseUrl}/lessons`,
          description: 'บทเรียนหมากรุกไทยแบบโต้ตอบจากคอร์ส ThaiChess',
          learningResourceType: 'Interactive lesson',
        },
      ],
      snapshot: {
        heading: { text: 'บทเรียนหมากรุกไทย', lang: 'th' },
        paragraphs: [
          { text: 'บทเรียนนี้อธิบายแนวคิดหมากรุกไทยแบบทีละขั้นและมีแบบฝึกให้ลอง', lang: 'th' },
        ],
        links: [
          { href: '/lessons', label: 'บทเรียนหมากรุกไทยทั้งหมด', lang: 'th' },
          { href: '/puzzles', label: 'โจทย์หมากรุกไทย', lang: 'th' },
          { href: '/how-to-play-makruk', label: 'วิธีเล่นหมากรุกไทย', lang: 'th' },
        ],
      },
    };
  }

  if (cleanPath.startsWith('/puzzle/')) {
    const rawId = cleanPath.split('/')[2] ?? '';
    const id = Number(rawId);
    if (!/^\d+$/.test(rawId) || !Number.isFinite(id)) {
      return getNotFoundSeoRoute(cleanPath);
    }
    const puzzle = puzzles?.findById(id);
    if (!puzzle) {
      return {
        title: `Puzzle ${id} | ThaiChess`,
        description: 'Interactive ThaiChess puzzle.',
        path: cleanPath,
        lang: 'en',
        keywords: [...defaultKeywords, 'interactive puzzle', 'โจทย์หมากรุกไทย'],
        image: defaultImage,
        robots: 'noindex, follow',
      };
    }
    const indexable = Boolean(puzzles?.isIndexable(id));
    const puzzleTitle = getPublicPuzzleSeoTitle(puzzle.title);
    const puzzleDescription = puzzle?.description ?? 'Interactive ThaiChess puzzle.';

    const bullets: SeoTextBlock[] = [];
    if (puzzle && indexable) {
      bullets.push(
        { text: `Side to move: ${puzzle.sideToMove}.`, lang: 'en' },
        { text: `Difficulty: ${puzzle.difficulty}.`, lang: 'en' },
        { text: `Goal: ${puzzle.objective}`, lang: 'en' },
        { text: `Key idea: ${puzzle.keyIdea}`, lang: 'en' },
        { text: `Takeaway: ${puzzle.takeaway}`, lang: 'en' },
      );
    }

    return {
      title: `${puzzleTitle} | ThaiChess Puzzle ${id}`,
      description: `${puzzleDescription} Practice this ThaiChess puzzle online and improve your Makruk calculation.`,
      path: cleanPath,
      lang: 'en',
      keywords: [...defaultKeywords, 'interactive puzzle', puzzleTitle, 'โจทย์หมากรุกไทย'],
      image: defaultImage,
      robots: indexable ? undefined : 'noindex, follow',
      structuredData: indexable
        ? [
            {
              '@context': 'https://schema.org',
              '@type': 'Quiz',
              name: `${puzzleTitle} | ThaiChess Puzzle ${id}`,
              educationalLevel: puzzle?.difficulty ?? 'all',
              learningResourceType: 'Practice problem',
              about: ['ThaiChess', 'Makruk tactics'],
              url: `${baseUrl}${cleanPath}`,
              description: puzzleDescription,
              image: defaultImage,
            },
          ]
        : undefined,
      snapshot: {
        heading: { text: puzzleTitle },
        paragraphs: [
          { text: `${puzzleDescription} Practice this Makruk puzzle online and improve your tactical calculation.` },
          ...(puzzle && indexable ? [{ text: puzzle.objective, lang: 'en' as const }] : []),
          { text: 'โจทย์นี้ช่วยฝึกการคำนวณและการมองรูปแบบรุกในหมากรุกไทย', lang: 'th' },
        ],
        bullets,
        board: puzzle && indexable
          ? { sideToMove: puzzle.sideToMove, pieces: toSeoSnapshotPieces(puzzle.pieceList) }
          : undefined,
        links: [
          { href: '/puzzles', label: 'More Makruk Puzzles' },
          { href: '/lessons', label: 'Makruk lessons' },
          { href: '/how-to-play-makruk', label: 'วิธีเล่นหมากรุกไทย', lang: 'th' },
        ],
      },
    };
  }

  if (cleanPath === '/quick-play') {
    return {
      title: 'Quick Play ThaiChess | Find an Online Makruk Opponent',
      description: 'Start a quick ThaiChess game online and get matched with an opponent for a fast Makruk game in your browser.',
      path: '/quick-play',
      lang: 'en',
      keywords: [...defaultKeywords, 'quick play', 'online matchmaking'],
      image: defaultImage,
      snapshot: {
        heading: { text: 'Quick Play Makruk' },
        paragraphs: [
          { text: 'Start a fast online Makruk game and get matched with another player.' },
          { text: 'เริ่มเกมหมากรุกไทยแบบจับคู่ไวและเล่นได้ทันที', lang: 'th' },
        ],
        links: [
          { href: '/bot', label: 'Play vs Bot' },
          { href: '/local', label: 'Local board' },
          { href: '/play-makruk-online', label: 'All ways to play' },
        ],
      },
    };
  }

  if (cleanPath === '/bot') {
    return {
      title: 'Play ThaiChess Against Bot | Makruk Practice Online',
      description: 'Practice ThaiChess against a bot in your browser and sharpen your Makruk openings, tactics, and endgames.',
      path: '/bot',
      lang: 'en',
      keywords: [...defaultKeywords, 'Thai chess bot', 'practice Makruk'],
      image: defaultImage,
      snapshot: {
        heading: { text: 'Play Makruk Against a Bot' },
        paragraphs: [
          { text: 'Practice against the ThaiChess bot to work on openings, tactics, and endgames at your own pace.' },
          { text: 'ฝึกหมากรุกไทยกับบอทเพื่อพัฒนาช่วงเปิดเกม แท็กติก และเอ็นด์เกม', lang: 'th' },
        ],
        links: [
          { href: '/puzzles', label: 'โจทย์หมากรุกไทย', lang: 'th' },
          { href: '/lessons', label: 'Makruk lessons' },
          { href: '/quick-play', label: 'Quick Play' },
        ],
      },
    };
  }

  if (cleanPath === '/local') {
    return {
      title: 'Local ThaiChess Board | Play Makruk on One Device',
      description: 'Use a local ThaiChess board to play Makruk on one device for study, over-the-board practice, or casual games.',
      path: '/local',
      lang: 'en',
      keywords: [...defaultKeywords, 'local board', 'over the board'],
      image: defaultImage,
      snapshot: {
        heading: { text: 'Local Makruk Board' },
        paragraphs: [
          { text: 'Use one device to study Makruk positions or play casual local games over the board.' },
          { text: 'ใช้กระดานเดียวสำหรับฝึกหรือเล่นหมากรุกไทยแบบนั่งข้างกัน', lang: 'th' },
        ],
        links: [
          { href: '/bot', label: 'Play vs Bot' },
          { href: '/how-to-play-makruk', label: 'Makruk rules' },
          { href: '/play-makruk-online', label: 'Play online' },
        ],
      },
    };
  }

  if (cleanPath === '/watch') {
    return {
      title: 'Watch Live Makruk Games | ThaiChess',
      description: 'Watch live ThaiChess games in progress and follow Makruk players as they compete online.',
      path: '/watch',
      lang: 'en',
      keywords: [...defaultKeywords, 'watch Makruk live', 'live Thai chess'],
      image: defaultImage,
      robots: 'noindex, follow',
    };
  }

  if (cleanPath.startsWith('/spectate/')) {
    return {
      title: 'Spectate Makruk Game | ThaiChess',
      description: 'Watch a live ThaiChess game in spectator mode.',
      path: cleanPath,
      robots: 'noindex, nofollow',
      lang: 'en',
    };
  }

  if (cleanPath === '/puzzles/daily') {
    return {
      title: 'Makruk Daily Puzzle | ThaiChess',
      description: 'Solve the same Makruk puzzle as everyone else today and keep your daily streak going.',
      path: '/puzzles/daily',
      lang: 'en',
      robots: 'noindex, follow',
    };
  }

  if (cleanPath === '/studies') {
    return {
      title: 'Makruk Studies | Interactive ThaiChess Study Boards',
      description: 'Browse public Makruk studies on ThaiChess: interactive study boards with chapters, variations, comments, and annotations for learning Thai chess.',
      path: '/studies',
      lang: 'en',
      keywords: [...defaultKeywords, 'Makruk studies', 'Thai chess study', 'หมากรุกไทยศึกษา'],
      image: defaultImage,
      structuredData: [
        {
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: 'Makruk Studies',
          url: `${baseUrl}/studies`,
          description: 'Public interactive Makruk study boards on ThaiChess.',
        },
      ],
      snapshot: {
        heading: { text: 'Makruk Studies' },
        paragraphs: [
          { text: 'Interactive study boards for Makruk: create chapters with positions, variations, comments, and annotations, or browse public studies to learn.' },
          { text: 'กระดานศึกษาหมากรุกไทยแบบโต้ตอบ สร้างบทเรียนของตัวเองหรือดูบทเรียนสาธารณะจากผู้เล่นคนอื่นได้' },
        ],
        links: [
          { href: '/lessons', label: 'Makruk lessons' },
          { href: '/puzzles', label: 'Makruk puzzles' },
          { href: '/analysis', label: 'Analysis board' },
        ],
      },
    };
  }

  if (cleanPath.startsWith('/player/')) {
    return {
      title: 'Player Profile | ThaiChess',
      description: 'View a ThaiChess player profile with Makruk rating, record, win rate, and recent finished games.',
      path: cleanPath,
      lang: 'en',
      keywords: [...defaultKeywords, 'Makruk player profile', 'Thai chess player'],
      image: defaultImage,
      snapshot: {
        heading: { text: 'ThaiChess Player Profile' },
        paragraphs: [
          { text: 'View a public ThaiChess player profile with Makruk rating, record, win rate, and recent finished games.' },
          { text: 'ดูโปรไฟล์ผู้เล่นหมากรุกไทย พร้อมเรตติ้ง สถิติ และเกมล่าสุด', lang: 'th' },
        ],
        links: [
          { href: '/leaderboard', label: 'Leaderboard' },
          { href: '/database', label: 'Game Database' },
        ],
      },
    };
  }

  if (cleanPath === '/study' || cleanPath.startsWith('/study/')) {
    const studyPathMatch = cleanPath.match(/^\/study\/([^/]+)(\/.*)?$/);
    const studyId = studyPathMatch?.[1];
    const subPath = studyPathMatch?.[2] ?? '';
    const hasMatchingStudy = Boolean(study && studyId && study.id === studyId);

    if (hasMatchingStudy && study) {
      const isPublic = study.visibility === 'public';
      const description = truncateSeoDescription(
        study.description || `Interactive Makruk study "${study.name}" on ThaiChess.`,
      );
      const canonicalPath = subPath ? cleanPath : `/study/${study.id}`;
      const robots = isPublic && !subPath ? undefined : 'noindex, follow';
      return {
        title: getStudySeoTitle(study.name),
        description,
        path: canonicalPath,
        lang: 'en',
        image: defaultImage,
        robots,
        structuredData: isPublic && !subPath
          ? [
              {
                '@context': 'https://schema.org',
                '@type': 'LearningResource',
                name: study.name,
                url: `${baseUrl}/study/${study.id}`,
                description,
                learningResourceType: 'Study board',
                about: 'Makruk',
                isAccessibleForFree: true,
              },
            ]
          : undefined,
      };
    }

    return {
      title: 'Makruk Study | ThaiChess',
      description: 'Interactive Makruk study board on ThaiChess.',
      path: cleanPath,
      robots: 'noindex, nofollow',
      lang: 'en',
    };
  }

  if (cleanPath === '/puzzles/streak') {
    return {
      title: 'Makruk Puzzle Streak | ThaiChess',
      description: 'Solve a streak of ThaiChess puzzles and keep your Makruk tactics run going.',
      path: '/puzzles/streak',
      lang: 'en',
      robots: 'noindex, follow',
    };
  }

  if (cleanPath === '/puzzles/random' || cleanPath === '/puzzles/themes') {
    return {
      title: 'Makruk Puzzles | ThaiChess',
      description: 'Practice Makruk tactics with interactive ThaiChess puzzles.',
      path: cleanPath,
      robots: 'noindex, nofollow',
      lang: 'en',
    };
  }

  if (cleanPath === '/analysis' || cleanPath.startsWith('/analysis/')) {
    return {
      title: 'ThaiChess Analysis | Review Games and Positions',
      description: 'Analyze ThaiChess games and positions with engine evaluation, best moves, and move-by-move review.',
      path: cleanPath,
      robots: 'noindex, nofollow',
      lang: 'en',
    };
  }

  if (cleanPath === '/2fa') {
    return {
      title: 'Two-Factor Authentication | ThaiChess',
      description: 'Verify your ThaiChess account with two-factor authentication.',
      path: '/2fa',
      robots: 'noindex, nofollow',
      lang: 'en',
    };
  }

  if (cleanPath === '/settings/board-pieces') {
    return {
      title: 'Board and Piece Appearance | ThaiChess',
      description: 'Customize how the ThaiChess board and Makruk pieces look.',
      path: '/settings/board-pieces',
      robots: 'noindex, nofollow',
      lang: 'en',
    };
  }

  if (cleanPath.startsWith('/game/')) {
    return {
      title: 'Live Makruk Game | ThaiChess',
      description: 'Play or watch a live Makruk game on ThaiChess in real time.',
      path: cleanPath,
      robots: 'noindex, nofollow',
      lang: 'en',
    };
  }

  if (cleanPath === '/feedback') {
    return {
      title: 'Feedback | ThaiChess',
      description: 'Send feedback or report a problem to the ThaiChess team.',
      path: '/feedback',
      robots: 'noindex, nofollow',
      lang: 'en',
    };
  }

  if (cleanPath === '/login') {
    return {
      title: 'Sign In | ThaiChess',
      description: 'Sign in or create a ThaiChess account to track your rating, progress, and game history.',
      path: '/login',
      robots: 'noindex, nofollow',
      lang: 'en',
    };
  }

  if (cleanPath === '/account') {
    return {
      title: 'Your Account | ThaiChess',
      description: 'Manage your ThaiChess account, profile, and gameplay settings.',
      path: '/account',
      robots: 'noindex, nofollow',
      lang: 'en',
    };
  }

  if (cleanPath === '/donate') {
    return {
      title: 'Support ThaiChess | Donate',
      description: 'Help keep ThaiChess free and support Makruk online for Thai players.',
      path: '/donate',
      robots: 'noindex, nofollow',
      lang: 'en',
    };
  }

  if (cleanPath === '/privacy') {
    return {
      title: 'Privacy Policy | ThaiChess',
      description: 'How ThaiChess handles account, gameplay, and optional analytics data.',
      path: '/privacy',
      robots: 'noindex, follow',
      lang: 'en',
    };
  }

  if (cleanPath === '/terms') {
    return {
      title: 'Terms of Service | ThaiChess',
      description: 'Terms for playing Makruk on ThaiChess, including accounts, fair play, and acceptable use.',
      path: '/terms',
      robots: 'noindex, follow',
      lang: 'en',
    };
  }

  if (cleanPath === '/fair-play') {
    return {
      title: 'Fair Play | ThaiChess',
      description: 'ThaiChess fair-play rules for rated Makruk games and reports.',
      path: '/fair-play',
      robots: 'noindex, follow',
      lang: 'en',
    };
  }

  return getNotFoundSeoRoute(cleanPath);
}

export function getNotFoundSeoRoute(pathname: string): SeoRouteData {
  return {
    title: 'Page Not Found | ThaiChess',
    description: 'The requested page could not be found on ThaiChess. เล่นหมากรุกไทยออนไลน์ฟรีได้ที่หน้าแรก.',
    path: pathname,
    robots: 'noindex, follow',
    lang: 'en',
  };
}

export function isIndexableSelfCanonicalPath(
  pathname: string,
  baseUrl = 'https://thaichess.dev',
  puzzles?: SeoPuzzleSource,
): boolean {
  const seo = getPublicSeoRoute(pathname, baseUrl, puzzles);
  return !(seo.robots ?? '').includes('noindex') && seo.path === pathname;
}

export function getIndexablePaths(puzzles?: SeoPuzzleSource): string[] {
  const staticPaths = Object.values(routes).filter(
    (path) => !path.includes(':') && isIndexableSelfCanonicalPath(path, 'https://thaichess.dev', puzzles),
  );
  return [...new Set([...staticPaths, ...(puzzles?.paths() ?? [])])];
}

export function getStudySitemapPaths(studies: Array<{ id: string }>): string[] {
  return studies.map((study) => `/study/${encodeURIComponent(study.id)}`);
}
