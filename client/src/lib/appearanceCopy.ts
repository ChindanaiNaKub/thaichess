interface ThemeCopy {
  label: string;
  description: string;
}

const BOARD_THEME_COPY_TH: Record<string, ThemeCopy> = {
  'classic-wood': {
    label: 'ไม้คลาสสิก',
    description: 'ไม้สีน้ำตาลอ่อน ตารางสลักเรียบ ๆ',
  },
  'dark-wood': {
    label: 'ไม้เข้ม',
    description: 'แลกเกอร์น้ำตาลเข้ม เส้นตารางสีทองนุ่ม ๆ',
  },
  jade: {
    label: 'หยก',
    description: 'แลกเกอร์เขียวหม่น โครงสร้างเรียบง่าย',
  },
  ivory: {
    label: 'งาช้าง',
    description: 'กระดานครีมอุ่น เส้นไกด์สีน้ำตาลประณีต',
  },
  slate: {
    label: 'หินชนวน',
    description: 'หินสีเทาเข้ม เส้นตารางคมชัดแบบนุ่มนวล',
  },
};

const PIECE_THEME_COPY_TH: Record<string, ThemeCopy> = {
  'classic-ivory-ink': {
    label: 'งาช้าง-หมึกคลาสสิก',
    description: 'ลุคหมากรุกไทยดั้งเดิมที่ชัดที่สุด งาช้างอุ่นตัดกับหมึกดำถ่าน',
  },
  'obsidian-pearl': {
    label: 'อนิเมะน่ารัก',
    description: 'ตัวหมากฟิกเกอร์จิบิ หน้าน่ารัก โทนพาสเทลอุ่น บุคลิกชัด',
  },
  'gold-ebony': {
    label: 'นีออนไซเบอร์',
    description: 'หมากรุกไทยแนวไซไฟอาร์เคด ตัวหมากโฮโลแกรมโลหะแก้วเรืองแสง',
  },
  'jade-bone': {
    label: 'นิทานกระดาษตัด',
    description: 'ตัวหมากคอลลาจแบบบรรณาธิการ ซ้อนชั้น ขอบประณีต สีพื้นบ้านจัดจ้าน',
  },
  'crimson-sand': {
    label: 'แคปซูลของเล่น',
    description: 'ตัวหมากไวนิลมนแบบของสะสม ให้ความรู้สึกเป็นของเล่นดีไซเนอร์สีสันสดใส',
  },
  'temple-lacquer': {
    label: 'แลกเกอร์วัด',
    description: 'ภาพตัวหมากหมากรุกไทยแลกเกอร์ทองที่สร้างด้วย AI เงารูปประดับรุ่มรวยขึ้น',
  },
  'stone-relief': {
    label: 'หินแกะสลัก',
    description: 'ภาพตัวหมากหินทรายและถ่านหินที่สร้างด้วย AI ให้ความรู้สึกแบนคล้ายของในพิพิธภัณฑ์',
  },
};

export function getBoardThemeLabel(theme: { id: string; label: string }, lang: string): string {
  if (lang !== 'th') return theme.label;
  return BOARD_THEME_COPY_TH[theme.id]?.label ?? theme.label;
}

export function getBoardThemeDescription(theme: { id: string; description: string }, lang: string): string {
  if (lang !== 'th') return theme.description;
  return BOARD_THEME_COPY_TH[theme.id]?.description ?? theme.description;
}

export function getPieceThemeLabel(theme: { id: string; label: string }, lang: string): string {
  if (lang !== 'th') return theme.label;
  return PIECE_THEME_COPY_TH[theme.id]?.label ?? theme.label;
}

export function getPieceThemeDescription(theme: { id: string; description: string }, lang: string): string {
  if (lang !== 'th') return theme.description;
  return PIECE_THEME_COPY_TH[theme.id]?.description ?? theme.description;
}
