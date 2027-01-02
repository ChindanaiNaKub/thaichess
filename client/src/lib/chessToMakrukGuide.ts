import { createEmptyBoard, createInitialBoard } from '@shared/engine';
import type { Board, PieceColor, PieceType, Position } from '@shared/types';

import type { Localized } from './localized';

export type { Localized };

export type GuideStepId = 'intro' | 'met' | 'khon' | 'pawn' | 'quiz' | 'counting' | 'ready';

export interface GuideBoardChallenge {
  board: Board;
  target: {
    from: Position;
    type: PieceType;
    to?: Position;
  };
  highlight?: Position;
  hint: Localized;
  success: Localized;
  error: Localized;
}

export interface GuideStep {
  id: GuideStepId;
  rail: Localized;
  title: Localized;
  body: Localized[];
  bullets?: Localized[];
  tip?: Localized;
  challenge?: GuideBoardChallenge;
}

export interface PieceTranslation {
  from: Localized;
  to: Localized;
  piece: PieceType;
  move: Localized;
}

function place(
  board: Board,
  pieces: Array<[number, number, PieceType, PieceColor]>,
): Board {
  for (const [row, col, type, color] of pieces) {
    board[row][col] = { type, color };
  }
  return board;
}

function createMetBoard(): Board {
  const board = createEmptyBoard();
  return place(board, [
    [0, 4, 'K', 'white'],
    [7, 4, 'K', 'black'],
    [3, 3, 'M', 'white'],
  ]);
}

function createKhonBoard(): Board {
  const board = createEmptyBoard();
  return place(board, [
    [0, 4, 'K', 'white'],
    [7, 6, 'K', 'black'],
    [3, 4, 'S', 'white'],
    [4, 4, 'P', 'black'],
  ]);
}

function createPawnBoard(): Board {
  const board = createEmptyBoard();
  return place(board, [
    [0, 4, 'K', 'white'],
    [7, 7, 'K', 'black'],
    [4, 3, 'P', 'white'],
  ]);
}

export const GUIDE_PIECE_TRANSLATIONS: PieceTranslation[] = [
  {
    from: { en: 'Queen', th: 'ควีน' },
    to: { en: 'Met', th: 'เม็ด' },
    piece: 'M',
    move: { en: '1 square diagonally', th: 'ทแยง 1 ช่อง' },
  },
  {
    from: { en: 'Bishop', th: 'บิชอป' },
    to: { en: 'Khon', th: 'โคน' },
    piece: 'S',
    move: { en: '1 diagonal or 1 forward', th: 'ทแยง 1 ช่อง หรือหน้าตรง 1 ช่อง' },
  },
  {
    from: { en: 'Pawn', th: 'เบี้ย' },
    to: { en: 'Bia', th: 'เบี้ย' },
    piece: 'P',
    move: { en: 'Promotes to Met on rank 6', th: 'หงายเป็นเม็ดที่แถว 6' },
  },
  {
    from: { en: 'King', th: 'คิง' },
    to: { en: 'Khun', th: 'ขุน' },
    piece: 'K',
    move: { en: 'Same as chess', th: 'เหมือนหมากรุกสากล' },
  },
  {
    from: { en: 'Rook', th: 'รูค' },
    to: { en: 'Ruea', th: 'เรือ' },
    piece: 'R',
    move: { en: 'Same as chess', th: 'เหมือนหมากรุกสากล' },
  },
  {
    from: { en: 'Knight', th: 'ไนต์' },
    to: { en: 'Ma', th: 'ม้า' },
    piece: 'N',
    move: { en: 'Same as chess', th: 'เหมือนหมากรุกสากล' },
  },
];

export const GUIDE_QUIZ_OPTIONS: Localized[] = [
  { en: 'Castling', th: 'การเข้าป้อม (Castling)' },
  { en: 'En passant', th: 'การกินผ่าน (En passant)' },
  { en: 'Double-square first pawn move', th: 'เดินเบี้ย 2 ช่องในตาแรก' },
  { en: 'Knight fork', th: 'ส้อมม้า (Knight fork)' },
  { en: 'Diagonal pawn capture', th: 'เบี้ยกินทแยงหน้า' },
];

export const GUIDE_QUIZ_CORRECT = new Set([0, 1, 2]);

export const GUIDE_COUNTING_LIMITS: Array<{ pieces: Localized; moves: number }> = [
  { pieces: { en: '2 Ruea', th: '2 เรือ' }, moves: 8 },
  { pieces: { en: '1 Ruea', th: '1 เรือ' }, moves: 16 },
  { pieces: { en: '2 Khon', th: '2 โคน' }, moves: 22 },
  { pieces: { en: '2 Ma', th: '2 ม้า' }, moves: 32 },
  { pieces: { en: '1 Khon', th: '1 โคน' }, moves: 44 },
  { pieces: { en: '1 Ma or 1 Met', th: '1 ม้า หรือ 1 เม็ด' }, moves: 64 },
];

export const GUIDE_STEPS: GuideStep[] = [
  {
    id: 'intro',
    rail: { en: 'Overview', th: 'ภาพรวม' },
    title: { en: 'Same board. Different game.', th: 'กระดานเดิม แต่คนละเกม' },
    body: [
      {
        en: 'You already know the 8×8 board, alternating turns, check, and checkmate. Makruk keeps all of that. Three back-rank pieces move differently, pawns start one rank earlier, and there is a countdown rule in the endgame.',
        th: 'คุณรู้จักกระดาน 8×8 การผลัดตา การรุกจน และการป้องกันการถูกกินอยู่แล้ว หมากรุกไทยยังใช้ทั้งหมดนั้น แต่หมากหลังบ้านสามตัวเดินต่างไป เบี้ยเริ่มเร็วขึ้นหนึ่งแถว และมีกฎนับถอยหลังในเอ็นด์เกม',
      },
    ],
    bullets: [
      {
        en: 'Khun (King) and Ruea (Rook) move exactly as you remember.',
        th: 'ขุน (King) และเรือ (Rook) เดินเหมือนเดิมทุกอย่าง',
      },
      {
        en: 'Ma (Knight) is still an L-shaped jumper.',
        th: 'ม้า (Knight) ยังเดินเป็นตัว L และกระโดดข้ามหมากได้เหมือนเดิม',
      },
      {
        en: 'Met, Khon, and the pawn are the three pieces you need to relearn.',
        th: 'เม็ด โคน และเบี้ย คือสามตัวที่ต้องเรียนใหม่',
      },
      {
        en: 'No castling, no en passant, and no double-square first pawn move.',
        th: 'ไม่มีการเข้าป้อม ไม่มี en passant และไม่มีการเดินเบี้ยสองช่องในตาแรก',
      },
    ],
    tip: {
      en: 'Everything that changes fits on this page. Click through the seven short steps and try each move on the board.',
      th: 'ความต่างทั้งหมดสรุปอยู่ในหน้านี้แล้ว คลิกผ่านหกขั้นสั้น ๆ และลองเดินแต่ละหมากบนกระดานดู',
    },
  },
  {
    id: 'met',
    rail: { en: 'Met', th: 'เม็ด' },
    title: { en: 'Your queen is a Met.', th: 'ควีนของคุณคือเม็ด' },
    body: [
      {
        en: 'The Met is the queen’s counterpart, but she moves only one square diagonally. No long diagonals, no ranks, no files.',
        th: 'เม็ดคือหมากที่เทียบได้กับควีน แต่เดินทแยงได้เพียง 1 ช่องเท่านั้น ไม่มีเดินไกลทั้งแนวทแยง แถว หรือคอลัมน์',
      },
      {
        en: 'Think of her as a short-range coordinator rather than a one-piece attacking force. In Makruk you rarely win by attacking with the Met alone.',
        th: 'มองเม็ดเป็นหมากระยะสั้นที่ช่วยประสานงาน มากกว่าตัวโจมตีหลัก ในหมากรุกไทยคุณแทบไม่เคยชนะด้วยการบุกด้วยเม็ดตัวเดียวเหมือนควีน',
      },
    ],
    tip: {
      en: 'A one-square diagonal also means the Met cannot be chased away like a queen. Keep her close to the action.',
      th: 'การเดินทแยงช่องเดียวทำให้เม็ดไม่ถูกขับไล่เหมือนควีน ควรวางเม็ดไว้ใกล้สมรภูมิ',
    },
    challenge: {
      board: createMetBoard(),
      target: { from: { row: 3, col: 3 }, type: 'M' },
      highlight: { row: 3, col: 3 },
      hint: {
        en: 'Click the Met on d4, then make any legal move.',
        th: 'คลิกที่เม็ดบนช่อง d4 แล้วเดินได้หนึ่งช่องตามกฎ',
      },
      success: {
        en: 'That is a Met move: one diagonal step. That is the whole piece.',
        th: 'ถูกต้อง นั่นคือการเดินของเม็ด — ทแยงหนึ่งช่องเท่านั้น และนั่นคือทั้งหมดของหมากตัวนี้',
      },
      error: {
        en: 'Pick the Met on the highlighted square d4 and move it one square diagonally.',
        th: 'เลือกเม็ดที่ช่องไฮไลต์ d4 แล้วเดินทแยงหนึ่งช่อง',
      },
    },
  },
  {
    id: 'khon',
    rail: { en: 'Khon', th: 'โคน' },
    title: { en: 'Your bishop is a Khon.', th: 'บิชอปของคุณคือโคน' },
    body: [
      {
        en: 'The Khon keeps the bishop’s diagonal step, but only one square. It can also move and capture one square straight forward.',
        th: 'โคนยังเดินทแยงและกินแบบบิชอป แต่เดินได้แค่ 1 ช่อง และเพิ่มการเดินหน้าตรงได้ 1 ช่อง โดยกินได้ด้วย',
      },
      {
        en: 'It can step diagonally in any direction, including backward, or one square straight forward — but never straight backward or sideways. That makes it a short-range piece that controls the squares right around it instead of long diagonals.',
        th: 'โคนเดินทแยงได้ทุกทิศ รวมถึงถอยหลัง หรือเดินหน้าตรงได้หนึ่งช่อง แต่ถอยหลังตรง ๆ หรือเดินด้านข้างไม่ได้ จึงเป็นหมากระยะใกล้ที่คุมช่องรอบตัว แทนที่จะวิ่งไปตามแนวทแยงยาว ๆ',
      },
    ],
    tip: {
      en: 'The forward step is easy to forget. It is often the Khon’s most useful move when pieces crowd the diagonals.',
      th: 'การเดินหน้าตรงเป็นกฎที่ลืมง่าย แต่บ่อยครั้งเป็นตาเดินที่มีประโยชน์ที่สุดเมื่อแนวทแยงแน่นไปด้วยหมาก',
    },
    challenge: {
      board: createKhonBoard(),
      target: {
        from: { row: 3, col: 4 },
        type: 'S',
        to: { row: 4, col: 4 },
      },
      highlight: { row: 3, col: 4 },
      hint: {
        en: 'Use the Khon on e4 to capture the black pawn straight ahead on e5.',
        th: 'ใช้โคนที่ e4 กินเบี้ยดำที่อยู่ตรงหน้าบน e5',
      },
      success: {
        en: 'Correct. The Khon captured straight forward. Remember it also handles one-square diagonals.',
        th: 'ถูกต้อง — โคนกินตรงหน้าได้ และยังเดินทแยงได้หนึ่งช่องด้วย',
      },
      error: {
        en: 'Select the Khon on e4 and capture the pawn directly in front of it on e5.',
        th: 'เลือกโคนที่ e4 แล้วเดินหน้าตรงไปกินเบี้ยที่ e5',
      },
    },
  },
  {
    id: 'pawn',
    rail: { en: 'Pawn', th: 'เบี้ย' },
    title: { en: 'Pawns start on rank 3 and promote on rank 6.', th: 'เบี้ยเริ่มแถว 3 และหงายแถว 6' },
    body: [
      {
        en: 'Bia pawns begin on the third rank, so the armies meet sooner. They move one square forward and capture one square diagonally forward, with no two-square first move.',
        th: 'เบี้ยเริ่มที่แถว 3 ไม่ใช่แถว 2 ทำให้ปะทะกันเร็วขึ้น เบี้ยเดินหน้าตรง 1 ช่องและกินทแยงหน้า 1 ช่อง ไม่มีเดิน 2 ช่องในตาแรก',
      },
      {
        en: 'Reach the sixth rank and the pawn becomes a Bia Ngai, which moves exactly like a Met. Promotion is useful, but it does not create a queen.',
        th: 'เมื่อเบี้ยไปถึงแถว 6 จะหงายเป็นเบี้ยหงาย ซึ่งเดินเหมือนเม็ดทุกประการ การหงายมีประโยชน์ แต่ไม่ได้สร้างควีนขึ้นมาใหม่',
      },
    ],
    tip: {
      en: 'Pawns are the reason most Makruk games stay tense. They are closer to each other, so every advance matters.',
      th: 'เบี้ยคือเหตุผลที่เกมหมากรุกไทยส่วนใหญ่ยังตึงตัว เพราะเบี้ยอยู่ใกล้กันมาก ทุกการเดินหน้าจึงมีความหมาย',
    },
    challenge: {
      board: createPawnBoard(),
      target: {
        from: { row: 4, col: 3 },
        type: 'P',
        to: { row: 5, col: 3 },
      },
      highlight: { row: 4, col: 3 },
      hint: {
        en: 'Move the pawn from d5 to d6 to promote it.',
        th: 'เดินเบี้ยจาก d5 ไป d6 เพื่อหงาย',
      },
      success: {
        en: 'Promoted! The pawn is now a Bia Ngai, which moves like a Met.',
        th: 'หงายแล้ว! เบี้ยกลายเป็นเบี้ยหงาย ซึ่งเดินเหมือนเม็ดทุกประการ',
      },
      error: {
        en: 'Advance the white pawn on d5 one square to d6.',
        th: 'เดินเบี้ยขาวที่ d5 ไป d6 หนึ่งช่อง',
      },
    },
  },
  {
    id: 'quiz',
    rail: { en: 'Unlearn', th: 'ลืมเดิม' },
    title: { en: 'Unlearn three chess habits.', th: 'ลืมนิสัยเดิมสามอย่าง' },
    body: [
      {
        en: 'Makruk looks so familiar that chess reflexes sneak back in. Select the three moves that do not exist in Makruk.',
        th: 'หน้าตาของหมากรุกไทยคุ้นเคยจนนิสัยจากหมากรุกสากลแอบกลับมาได้ง่าย ๆ เลือกสามอย่างที่ไม่มีในหมากรุกไทย',
      },
    ],
    tip: {
      en: 'If you ever try one of them in a game, the board simply will not offer the move.',
      th: 'ถ้าเผลอคิดจะใช้กฎเหล่านี้ในเกม กระดานจะไม่ยอมให้เดินตามกฎนั้นอยู่แล้ว',
    },
  },
  {
    id: 'counting',
    rail: { en: 'Counting', th: 'การนับ' },
    title: { en: 'The endgame counting rule.', th: 'กฎการนับในเอ็นด์เกม' },
    body: [
      {
        en: 'Once no unpromoted Bia remain, counting starts on its own. Board honor counts 64 moves; pieces honor counts 8 to 64 depending on the stronger side pieces. If the count runs out without checkmate, the game is drawn.',
        th: 'เมื่อไม่มีเบี้ยคว่ำเหลืออยู่บนกระดาน การนับจะเริ่มขึ้นเอง ศักดิ์กระดานนับ 64 ที ส่วนศักดิ์หมากนับ 8 ถึง 64 ทีตามตัวหมากของฝ่ายที่ได้เปรียบ หากนับครบแล้วไม่มีการรุกจน เกมจะเสมอ',
      },
      {
        en: 'This is why converting an advantage is a real skill in Makruk. Winning a piece is not the same as winning the game. Board honor (ศักดิ์กระดาน, Sak Kradan) is the 64-move count while both sides still have pieces; pieces honor (ศักดิ์หมาก, Sak Mak) is the shorter 8-to-64 count once one side is left with a bare Khun.',
        th: 'นี่คือเหตุผลที่การเปลี่ยนความได้เปรียบเป็นชัยชนะเป็นทักษะสำคัญในหมากรุกไทย การกินหมากได้ไม่เท่ากับชนะเกม การนับศักดิ์กระดาน (Sak Kradan) คือนับ 64 ทีเมื่อทั้งสองฝ่ายยังมีตัวหมากอื่นนอกจากขุน ส่วนการนับศักดิ์หมาก (Sak Mak) คือนับ 8 ถึง 64 ทีเมื่อฝ่ายใดฝ่ายหนึ่งเหลือขุนตัวเดียว',
      },
    ],
    tip: {
      en: 'Do not memorize the whole table today. Just remember that the clock starts when the pawns are gone.',
      th: 'วันนี้ยังไม่ต้องจำตัวเลขทั้งหมด แค่จำว่าเมื่อเบี้ยหมด นาฬิกานับถอยหลังจะเริ่มทำงาน',
    },
  },
  {
    id: 'ready',
    rail: { en: 'Play', th: 'ลงเล่น' },
    title: { en: 'You are ready to play Makruk.', th: 'พร้อมลงกระดานแล้ว' },
    body: [
      {
        en: 'That is everything you need for your first game. Start against a bot or jump into a short lesson; the board enforces legal moves, promotion, and counting for you.',
        th: 'นี่คือทุกอย่างที่ต้องใช้ในเกมแรก เริ่มจากเล่นกับบอทหรือเข้าสู่บทเรียนสั้น ๆ ระบบจะบังคับตาเดินที่ถูกต้อง การหงาย และกฎการนับให้เอง',
      },
    ],
    bullets: [
      { en: 'Met = 1 square diagonally only.', th: 'เม็ด = ทแยง 1 ช่องเท่านั้น' },
      { en: 'Khon = 1 diagonal or 1 forward.', th: 'โคน = ทแยง 1 ช่อง หรือหน้าตรง 1 ช่อง' },
      { en: 'Pawns start on rank 3 and promote to Met on rank 6.', th: 'เบี้ยเริ่มแถว 3 และหงายเป็นเม็ดที่แถว 6' },
      { en: 'No castling, en passant, or double-square pawn move.', th: 'ไม่มีการเข้าป้อม, en passant หรือเบี้ยเดินสองช่อง' },
      { en: 'When the pawns are gone, watch the counting rule.', th: 'เมื่อเบี้ยหมด ต้องระวังกฎการนับ' },
    ],
  },
];

export function getGuideInitialBoard(): Board {
  return createInitialBoard();
}
