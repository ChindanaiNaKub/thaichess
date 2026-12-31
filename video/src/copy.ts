export type Lang = "en" | "th";

export type WayCard = {
  title: string;
  desc: string;
  piece: "K" | "M" | "S" | "R" | "N" | "P";
  solved?: boolean;
};

export type PromoCopy = {
  heroEyebrow: string;
  heroLine1: string;
  heroLine2a: string;
  heroLine2b: string;
  heroSub: string;
  heroCaption: string;
  gameEyebrow: string;
  gameTitleLine1: string;
  gameTitleLine2: string;
  gameBody: string;
  waysEyebrow: string;
  waysTitle: string;
  ways: WayCard[];
  solvedLabel: string;
  ctaBrand: string;
  ctaUrl: string;
  ctaSub: string;
  ctaFree: string;
  ctaPlay: string;
  ctaBot: string;
};

// Copy mirrors client/src/lib/i18n.en.ts and i18n.th.ts (hero, ways, quick play, bot, puzzle).
export const COPY: Record<Lang, PromoCopy> = {
  en: {
    heroEyebrow: "Makruk · Thai chess",
    heroLine1: "Play Makruk",
    heroLine2a: "Thai chess, ",
    heroLine2b: "right now",
    heroSub: "หมากรุกไทย เล่นออนไลน์ได้ทันที",
    heroCaption: "Free to play · No signup",
    gameEyebrow: "The game",
    gameTitleLine1: "Same 8×8 board.",
    gameTitleLine2: "Shorter steps.",
    gameBody: "Thailand's own chess — a counting race to finish.",
    waysEyebrow: "Ways to play",
    waysTitle: "More ways to play",
    ways: [
      { title: "Play vs Bot", desc: "No signup · starts instantly", piece: "N" },
      { title: "Puzzle Streak", desc: "Tactical puzzles, one after another", piece: "S", solved: true },
      { title: "Lessons", desc: "Structured Makruk course", piece: "R" },
      { title: "Play a Friend", desc: "Share a link and play", piece: "M" },
    ],
    solvedLabel: "Solved",
    ctaBrand: "ThaiChess",
    ctaUrl: "thaichess.dev",
    ctaSub: "Play Makruk — Thai chess, right now",
    ctaFree: "Free · No signup",
    ctaPlay: "Play now",
    ctaBot: "Play vs Bot",
  },
  th: {
    heroEyebrow: "หมากรุกไทย · Makruk",
    heroLine1: "หมากรุกไทย",
    heroLine2a: "เล่นออนไลน์",
    heroLine2b: "ได้ทันที",
    heroSub: "Play Makruk — Thai chess, right now",
    heroCaption: "เล่นฟรี · ไม่ต้องสมัคร",
    gameEyebrow: "ตัวเกม",
    gameTitleLine1: "กระดาน 8×8 เดิม",
    gameTitleLine2: "แต่หมากเดินสั้นกว่า",
    gameBody: "หมากรุกดั้งเดิมของไทย — ปิดท้ายเกมด้วยการนับ",
    waysEyebrow: "วิธีเล่น",
    waysTitle: "วิธีเล่นอื่น ๆ",
    ways: [
      { title: "เล่นกับบอท", desc: "ไม่ต้องสมัคร · เริ่มได้ทันที", piece: "N" },
      { title: "สตรีคปริศนา", desc: "เล่นปริศนาต่อเนื่อง เก็บคะแนน", piece: "S", solved: true },
      { title: "บทเรียน", desc: "คอร์สหมากรุกไทยแบบเป็นลำดับ", piece: "R" },
      { title: "เล่นกับเพื่อน", desc: "แชร์ลิงก์แล้วเล่นด้วยกัน", piece: "M" },
    ],
    solvedLabel: "แก้แล้ว",
    ctaBrand: "ThaiChess",
    ctaUrl: "thaichess.dev",
    ctaSub: "หมากรุกไทย เล่นออนไลน์ได้ทันที",
    ctaFree: "เล่นฟรี · ไม่ต้องสมัคร",
    ctaPlay: "เล่นเลย",
    ctaBot: "เล่นกับบอท",
  },
};
