import type { Language } from './i18nRuntime';

export interface ChessToMakrukCopy {
  eyebrow: string;
  title: string;
  intro: string;
  badges: string[];
  progress: string;
  stepLabel: string;
  boardTitle: string;
  boardWhite: string;
  boardDone: string;
  reset: string;
  back: string;
  next: string;
  refTitle: string;
  refNote: string;
  introCaption: string;
  quizTitle: string;
  quizSelected: string;
  quizCheck: string;
  quizCorrect: string;
  quizWrong: string;
  quizTryAgain: string;
  countingTableTitle: string;
  countingTableNote: string;
  countingStart: string;
  countingDemoText: string;
  countingRunning: string;
  countingDone: string;
  countingAgain: string;
  completed: string;
  readyPlayBot: string;
  readyLessons: string;
  readyOnline: string;
  readyProgress: string;
}

export const CHESS_TO_MAKRUK_COPY: Record<Language, ChessToMakrukCopy> = {
  en: {
    eyebrow: 'Chess → Makruk',
    title: 'From chess to Thai chess',
    intro:
      'You already know most of this game. This interactive guide skips the basics you bring from chess and teaches only what changes in Makruk, with a board to try each piece.',
    badges: ['Interactive board', '6 short steps', 'About 6 minutes'],
    progress: 'Guide progress',
    stepLabel: 'Step {current} of {total}',
    boardTitle: 'Try it on the board',
    boardWhite: 'You are White',
    boardDone: 'Move played',
    reset: 'Reset position',
    back: 'Back',
    next: 'Next step',
    refTitle: 'Chess → Makruk cheat sheet',
    refNote: 'Everything that changes, on one card.',
    introCaption: 'Starting position — pawns on rank 3',
    quizTitle: 'Which three do not exist in Makruk?',
    quizSelected: '{count} selected',
    quizCheck: 'Check answer',
    quizCorrect: 'Exactly. No castling, no en passant, no two-square pawn leaps.',
    quizWrong: 'Not quite. Three of the five are chess-only moves.',
    quizTryAgain: 'Choose again',
    countingTableTitle: 'Maximum moves for the stronger side',
    countingTableNote: 'Counting starts when no pawns remain on the board.',
    countingStart: 'Start 16-move countdown',
    countingDemoText: 'One rook gives the stronger side 16 moves. Press start to watch the clock run.',
    countingRunning: '{moves} moves left',
    countingDone: 'Count expired — if there is no checkmate, the game is a draw.',
    countingAgain: 'Run it again',
    completed: 'Completed',
    readyPlayBot: 'Play vs bot',
    readyLessons: 'Try the lesson course',
    readyOnline: 'Play online',
    readyProgress: '{done} of {total} guide steps completed',
  },
  th: {
    eyebrow: 'หมากรุกสากล → หมากรุกไทย',
    title: 'จากหมากรุกสากลสู่หมากรุกไทย',
    intro:
      'คุณรู้จักเกมนี้ไปแล้วเกือบทั้งหมด หน้านี้จะข้ามพื้นฐานที่คุณมีอยู่แล้ว และสอนเฉพาะสิ่งที่เปลี่ยนไปในหมากรุกไทย พร้อมกระดานให้ลองเดินจริงทุกตัว',
    badges: ['กระดานแบบโต้ตอบ', '6 ขั้นสั้น ๆ', 'ประมาณ 6 นาที'],
    progress: 'ความคืบหน้าของคู่มือ',
    stepLabel: 'ขั้น {current} จาก {total}',
    boardTitle: 'ลองเดินบนกระดาน',
    boardWhite: 'คุณเล่นฝ่ายขาว',
    boardDone: 'เดินแล้ว',
    reset: 'เริ่มตำแหน่งใหม่',
    back: 'ย้อนกลับ',
    next: 'ขั้นถัดไป',
    refTitle: 'สรุป หมากรุกสากล → หมากรุกไทย',
    refNote: 'ทุกความต่างที่ต้องรู้ ในการ์ดเดียว',
    introCaption: 'ตำแหน่งเริ่มต้น — เบี้ยอยู่แถว 3',
    quizTitle: 'ข้อไหนไม่มีในหมากรุกไทย เลือก 3 ข้อ',
    quizSelected: 'เลือกแล้ว {count} ข้อ',
    quizCheck: 'ตรวจคำตอบ',
    quizCorrect: 'ถูกต้อง ไม่มีการเข้าป้อม ไม่มี en passant และไม่มีเบี้ยเดินสองช่อง',
    quizWrong: 'ยังไม่ถูก — ในห้าข้อนี้มีสามอย่างที่ไม่มีในหมากรุกไทย',
    quizTryAgain: 'เลือกใหม่อีกครั้ง',
    countingTableTitle: 'จำนวนตาเดินสูงสุดของฝ่ายที่แข็งกว่า',
    countingTableNote: 'การนับเริ่มเมื่อไม่มีเบี้ยเหลือบนกระดาน',
    countingStart: 'เริ่มนับถอยหลัง 16 ตา',
    countingDemoText: 'เรือหนึ่งตัวให้ฝ่ายที่แข็งกว่าเดินได้ 16 ตา กดเริ่มเพื่อดูการนับถอยหลัง',
    countingRunning: 'เหลือ {moves} ตา',
    countingDone: 'ครบ 16 ตาแล้ว — ถ้ายังไม่รุกจน เกมจะเสมอ',
    countingAgain: 'ลองอีกครั้ง',
    completed: 'ผ่านแล้ว',
    readyPlayBot: 'เล่นกับบอท',
    readyLessons: 'เข้าสู่บทเรียน',
    readyOnline: 'เล่นออนไลน์',
    readyProgress: 'ผ่านแล้ว {done} จาก {total} ขั้นของคู่มือ',
  },
};

export function interpolateGuideCopy(template: string, params: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(params[key] ?? ''));
}
