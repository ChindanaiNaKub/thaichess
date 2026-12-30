import type { LessonModule, MakrukLesson } from './lessons';

const MODULE_COPY_TH: Record<string, { title: string; description: string }> = {
  'beginner-foundations': {
    title: 'พื้นฐานมือใหม่',
    description: 'เรียนรู้กระดาน การเดินของตัวหมาก การดูแลหมากให้ปลอดภัย และรูปแบบรุกจนพื้นฐาน',
  },
  'intermediate-principles': {
    title: 'หลักการระดับกลาง',
    description: 'ต่อจากกติกาการเดิน ไปสู่แนวคิดที่ใช้จริง ทั้งการพัฒนาตัวหมาก การประสานงาน แท็กติก และความมีวินัย',
  },
  'advanced-strategy': {
    title: 'กลยุทธ์ขั้นสูง',
    description: 'เปลี่ยนการเดินที่มั่นคงให้เป็นแผนระยะยาว โครงสร้างหมากที่ดีขึ้น และการเล่นช่วงท้ายเกมที่ชัดขึ้น',
  },
};

const LESSON_COPY_TH: Record<string, { title: string; objective: string }> = {
  'board-and-battlefield': {
    title: 'กระดานและสนามรบ',
    objective: 'ดูว่าหมากรุกเริ่มอย่างไร และทำไมศูนย์กลางจึงสำคัญตั้งแต่ตาแรก',
  },
  'pawn-basics': {
    title: 'พื้นฐานเบี้ย',
    objective: 'เรียนรู้การเดิน การกิน และการช่วยสร้างหมากเปิดของเบี้ย',
  },
  'knight-basics': {
    title: 'รูปแบบม้าและการคิดแบบตัวแอล',
    objective: 'มองม้าเป็นตัวที่กระโดด และเริ่มจำช่องที่ม้าลงได้',
  },
  'rook-basics': {
    title: 'เรือกับแนวเปิด',
    objective: 'ใช้เรือเป็นตัวบุกและปิดเกมที่แข็งที่สุด',
  },
  'khon-basics': {
    title: 'โคนกับการคุมแนวทแยง',
    objective: 'เข้าใจโคนในฐานะตัวที่คุมแนวทแยงและช่องหน้าหนึ่งช่อง',
  },
  'met-basics': {
    title: 'บทบาทและข้อจำกัดของเม็ด',
    objective: 'ใช้เม็ดให้ดีโดยไม่คิดว่าเป็นควีนแบบหมากรุกฝรั่ง',
  },
  'values-captures-and-safety': {
    title: 'ค่าตัว การกิน และความปลอดภัย',
    objective: 'เรียนรู้ค่าตัวคร่าว ๆ และเลิกทิ้งตัวให้ถูกกินฟรี',
  },
  'check-and-checkmate': {
    title: 'รุก รุกจน และความปลอดภัยของขุน',
    objective: 'เข้าใจว่ารุกคืออะไร และเรือรุกจนแบบง่ายทำงานอย่างไร',
  },
  'opening-principles': {
    title: 'หลักการหมากเปิด',
    objective: 'ใช้กฎง่าย ๆ ในช่วงแรก: คุมศูนย์กลาง พัฒนาตัว และรักษาขุน',
  },
  'pawn-role-in-the-opening': {
    title: 'บทบาทเบี้ยในหมากเปิด',
    objective: 'ใช้เบี้ยยึดพื้นที่โดยไม่สร้างรูปทรงอ่อนเร็วเกินไป',
  },
  'piece-coordination': {
    title: 'การประสานตัวหมาก',
    objective: 'ให้ตัวหมากทำงานร่วมกัน แทนการบุกทีละตัว',
  },
  'knight-forks': {
    title: 'ม้าส้อม',
    objective: 'เปลี่ยนการจำรูปตัวแอลให้เป็นอาวุธทางแท็กติก',
  },
  'pins-traps-and-forcing': {
    title: 'การตรึง การดัก และตาบังคับ',
    objective: 'จำแนวคิดที่จำกัดคู่แข่งก่อนที่ตัวจะหลุด',
  },
  'common-mistakes': {
    title: 'ความผิดพลาดที่พบบ่อย',
    objective: 'จับนิสัยที่ทำให้แพ้เร็วในช่วงต้นเกม',
  },
  'positional-play': {
    title: 'การเล่นเชิงตำแหน่งและช่องที่ดี',
    objective: 'พัฒนาตัวไปยังช่องที่มั่นคงและมีประโยชน์ แทนการไล่ภัยระยะสั้น',
  },
  'pawn-structure': {
    title: 'โครงสร้างเบี้ย',
    objective: 'อ่านโซ่เบี้ยแล้วใช้เป็นแนวทางของแผน',
  },
  'expand-advantage-with-khon': {
    title: 'ขยายความได้เปรียบด้วยโคน',
    objective: 'เมื่อได้เปรียบนิดเดียว ให้เพิ่มแรงกดใส่สองจุดพร้อมกันก่อน ไม่ใช่รีบเปิดเกม',
  },
  'knight-clamps-met-escape': {
    title: 'ม้า ง2-ค4 จี้เม็ดและปิด ก5',
    objective: 'มองหาตาม้าที่ทำสองงานพร้อมกัน คือจี้เม็ดและตัดช่องหนี',
  },
  'endgame-fundamentals': {
    title: 'พื้นฐานหมากปลาย',
    objective: 'ใช้ขุนให้มีบทบาท เลื่อนเบี้ยอย่างระวัง และเข้าใจกฎการนับแบบดั้งเดิม',
  },
  'strategic-planning': {
    title: 'การวางแผนเชิงกลยุทธ์',
    objective: 'เปลี่ยนจุดเด่นบนกระดานให้เป็นตาเดินถัดไปที่ใช้ได้จริง',
  },
};

const LESSON_COPY_EN: Record<string, { title: string; objective: string }> = {
  'expand-advantage-with-khon': {
    title: 'Expand a small edge with the Khon',
    objective: 'When you are only slightly better, add pressure on two points before opening the game.',
  },
  'knight-clamps-met-escape': {
    title: 'Knight g2-c4 hits the Met and closes g5',
    objective: 'Look for a knight move that does two jobs: attack the Met and cut off escape.',
  },
};

export function getLocalizedLessonTitle(lesson: Pick<MakrukLesson, 'id' | 'title'>, lang: string): string {
  if (lang === 'th') return LESSON_COPY_TH[lesson.id]?.title ?? lesson.title;
  return LESSON_COPY_EN[lesson.id]?.title ?? lesson.title;
}

export function getLocalizedLessonObjective(lesson: Pick<MakrukLesson, 'id' | 'objective'>, lang: string): string {
  if (lang === 'th') return LESSON_COPY_TH[lesson.id]?.objective ?? lesson.objective;
  return LESSON_COPY_EN[lesson.id]?.objective ?? lesson.objective;
}

export function getLocalizedModuleTitle(module: Pick<LessonModule, 'id' | 'title'>, lang: string): string {
  if (lang === 'th') return MODULE_COPY_TH[module.id]?.title ?? module.title;
  return module.title;
}

export function getLocalizedModuleDescription(module: Pick<LessonModule, 'id' | 'description'>, lang: string): string {
  if (lang === 'th') return MODULE_COPY_TH[module.id]?.description ?? module.description;
  return module.description;
}
