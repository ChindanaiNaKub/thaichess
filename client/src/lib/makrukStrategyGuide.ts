import type { PieceColor, PieceType, Position } from '@shared/types';

import type { Localized } from './localized';

export type { Localized };

export type LocalizedText = string | Localized;

export interface MoveTileCopy {
  piece: PieceType;
  name: Localized;
  desc: Localized;
}

export interface ValueRow {
  name: Localized;
  note: Localized;
  value: number;
}

export interface StrategyCopy {
  eyebrow: LocalizedText;
  title: LocalizedText;
  intro: LocalizedText;
  badges: LocalizedText[];
  toc: Array<{ id: string; label: LocalizedText }>;
  shift: {
    title: LocalizedText;
    intro: LocalizedText;
    paragraphs: LocalizedText[];
    stats: Array<{ label: LocalizedText; value: LocalizedText; delta: LocalizedText }>;
  };
  pieces: {
    title: LocalizedText;
    intro: LocalizedText;
    tiles: MoveTileCopy[];
    valuesTitle: LocalizedText;
    valuesIntro: LocalizedText;
    values: ValueRow[];
    noteTitle: LocalizedText;
    note: LocalizedText;
  };
  opening: {
    title: LocalizedText;
    intro: LocalizedText;
    paragraph: LocalizedText;
    formations: Array<{ name: LocalizedText; moves: LocalizedText; desc: LocalizedText }>;
    frontTitle: LocalizedText;
    frontIntro: LocalizedText;
    structures: Array<{ name: LocalizedText; desc: LocalizedText }>;
    avoidTitle: LocalizedText;
    avoid: LocalizedText;
  };
  middlegame: {
    title: LocalizedText;
    intro: LocalizedText;
    caption: LocalizedText;
    paragraph1: LocalizedText;
    paragraph2: LocalizedText;
    plansTitle: LocalizedText;
    plans: LocalizedText[];
    tacticsTitle: LocalizedText;
    tactics: LocalizedText;
  };
  endgame: {
    title: LocalizedText;
    intro: LocalizedText;
    boardTitle: LocalizedText;
    boardText: LocalizedText;
    piecesTitle: LocalizedText;
    piecesText: LocalizedText;
    materialHead: LocalizedText;
    limitHead: LocalizedText;
    limits: LocalizedText[];
    exampleTitle: LocalizedText;
    example: LocalizedText;
    chaseCaption: LocalizedText;
    bullets: LocalizedText[];
  };
  translation: {
    title: LocalizedText;
    intro: LocalizedText;
    chessHead: LocalizedText;
    makrukHead: LocalizedText;
    rows: Array<{ chess: LocalizedText; makruk: LocalizedText }>;
  };
  phases: Array<{ title: LocalizedText; desc: LocalizedText }>;
  ctaTitle: LocalizedText;
  ctaDesc: LocalizedText;
  ctaPlay: LocalizedText;
  ctaPuzzles: LocalizedText;
  ctaRules: LocalizedText;
  sources: LocalizedText;
}

export const MAKRUK_STRATEGY_COPY: Record<'en' | 'th', StrategyCopy> = {
  en: {
    eyebrow: 'Strategy guide',
    title: 'Makruk strategy: a chess player’s guide to winning',
    intro: 'Makruk is not slower chess — it is a formation game with an endgame clock. Only the rook attacks at distance, pawns promote on rank 6, and the bare king comes with a move limit. Here is what to aim for in every phase.',
    badges: ['Piece values from the ThaiChess engine', 'Illustrated with board diagrams', 'For players coming from chess'],
    toc: [
      { id: 'shift', label: { en: 'The one big shift', th: 'จุดเปลี่ยนสำคัญ' } },
      { id: 'pieces', label: { en: 'Know the pieces', th: 'รู้จักตัวหมาก' } },
      { id: 'opening', label: { en: 'Opening: build a formation', th: 'เปิดเกม: สร้างรูปหมาก' } },
      { id: 'middlegame', label: { en: 'Middlegame: cramp and convert', th: 'กลางเกม: กดพื้นที่แล้วปิดเกม' } },
      { id: 'endgame', label: { en: 'Endgame: the counting clock', th: 'ท้ายเกม: นาฬิกาการนับ' } },
      { id: 'translation', label: { en: 'Chess concepts, translated', th: 'แปลแนวคิดจากหมากรุกสากล' } },
    ],
    shift: {
      title: 'The one big shift',
      intro: 'Kramnik called Makruk “an anticipated endgame of International Chess.” Everything else follows from that.',
      paragraphs: [
        'In chess, a queen can attack from across the board and a game can end in twenty moves of fireworks. In Makruk the met is a one-square ferz and the khon is a silver general; only knights and rooks feel like chess. Pieces are short-range, pawns meet in the centre within a few moves, and nobody can castle to safety.',
        'So the goal is not a lightning attack. You win by building a better formation — a connected pawn front, big pieces placed behind it, and lanes to expand — then squeezing the opponent out of their good squares until a pawn breaks through or a rook invades. Thai coaching texts define advantage exactly that way: pawn front structure, big-piece placement, and lanes to expand.',
      ],
      stats: [
        { label: { en: 'Pawn start → promotion', th: 'เบี้ยเริ่ม → หงาย' }, value: { en: 'Rank 3 → 6', th: 'แถว 3 → 6' }, delta: { en: 'Three moves to become a met', th: 'สามตาเป็นเม็ด' } },
        { label: { en: 'Long-range pieces per side', th: 'ตัวเดินไกลต่อฝ่าย' }, value: { en: '1', th: '1' }, delta: { en: 'The rook — everything else is short-range', th: 'เรือเท่านั้น' } },
        { label: { en: 'Pawnless draw clock', th: 'นาฬิกาเมื่อไม่มีเบี้ย' }, value: { en: '64 moves', th: '64 ตา' }, delta: { en: 'Shorter once only a bare king remains', th: 'สั้นลงเมื่อเหลือขุนเดี่ยว' } },
      ],
    },
    pieces: {
      title: 'Know the pieces',
      intro: 'Two chess instincts to unlearn: knights are not minor pieces you trade off, and a khon is not a bishop.',
      tiles: [
        { piece: 'M', name: { en: 'Met — เม็ด', th: 'เม็ด' }, desc: { en: 'One square diagonally. A support piece; promoted pawns move the same way.', th: 'เดิน diagonally หนึ่งช่อง เป็นตัวสนับสนุน และเป็นท่าเดินของเบี้ยหงาย' } },
        { piece: 'S', name: { en: 'Khon — โคน', th: 'โคน' }, desc: { en: 'One square forward or diagonally. Never sideways or straight back, so it traps easily.', th: 'เดินหนึ่งช่องหรือไปข้างหน้า หนึ่งช่อง ถอยหลังตรง ๆ หรือ sideways ไม่ได้ จึงติดกับง่าย' } },
        { piece: 'N', name: { en: 'Ma — ม้า', th: 'ม้า' }, desc: { en: 'The chess knight — your strongest attacker and main forking piece.', th: 'เหมือนม้าในหมากรุกสากล เป็นตัวรุกที่แข็งแรงที่สุดและเป็นตัวหลักในการแยกกิน' } },
        { piece: 'R', name: { en: 'Ruea (Rook) — เรือ', th: 'เรือ' }, desc: { en: 'The rook: the only long-range piece, and the one that delivers most mates.', th: 'ตัวเดินไกลตัวเดียว และเป็นตัวที่ปิดเกมส่วนใหญ่' } },
        { piece: 'K', name: { en: 'Khun — ขุน', th: 'ขุน' }, desc: { en: 'King — one square any direction. No castling; it hides behind khon, met and pawns.', th: 'เดินหนึ่งช่องทุกทิศ ไม่มีการเข้าป้อม ขุนจะซ่อนอยู่หลังโคน เม็ด และแผงเบี้ย' } },
        { piece: 'P', name: { en: 'Bia — เบี้ย', th: 'เบี้ย' }, desc: { en: 'One step forward, captures diagonally forward. Promotes on rank 6.', th: 'เดินหน้าหนึ่งช่อง กินทแยงหน้า หงายที่แถว 6' } },
      ],
      valuesTitle: 'What each piece is worth',
      valuesIntro: 'Pawn = 100. These are the values the ThaiChess engine evaluates with; they rank pieces the way Thai players describe them.',
      values: [
        { name: { en: 'Rook — เรือ', th: 'เรือ' }, note: { en: 'Only long-range piece; the mating machine', th: 'ตัวเดินไกลตัวเดียว ตัวปิดเกม' }, value: 500 },
        { name: { en: 'Knight — ม้า', th: 'ม้า' }, note: { en: 'Strongest attacker; fork machine', th: 'ตัวรุกที่แข็งแรงที่สุด และเป็นตัวแยกกิน' }, value: 300 },
        { name: { en: 'Khon — โคน', th: 'โคน' }, note: { en: 'Forward or diagonal; traps easily', th: 'ไปข้างหน้าหรือทแยง แต่ติดกับง่าย' }, value: 250 },
        { name: { en: 'Met — เม็ด', th: 'เม็ด' }, note: { en: 'One-square support piece', th: 'ตัวสนับสนุนระยะประชิด' }, value: 200 },
        { name: { en: 'Promoted pawn — เบี้ยหงาย', th: 'เบี้ยหงาย' }, note: { en: 'Same move as the met', th: 'เดินเหมือนเม็ดทุกอย่าง' }, value: 200 },
        { name: { en: 'Pawn — เบี้ย', th: 'เบี้ย' }, note: { en: 'Promotes in three moves', th: 'หงายได้ในสามตา' }, value: 100 },
      ],
      noteTitle: 'Why this matters',
      note: 'A knight outranks a khon, which outranks a met. The rook carries your mating ability, and a lone knight or two knights alone cannot force mate — the counting table gives you a clock, not a guarantee.',
    },
    opening: {
      title: 'Opening: build a formation',
      intro: 'The opening is a race to a good setup (รูปหมาก), not a race to attack. Thai theory names openings by where the knights go.',
      paragraph: 'These names hide simple principles: pick a connected pawn front, bring the knights to active squares first, sit the khon and met with the pawns, and keep the king behind its wall. Rooks wait until files open. The one chess rule that transfers untouched is knights before rooks.',
      formations: [
        { name: { en: 'Ma yong khwa — ม้าโยงขวา', th: 'ม้าโยงขวา' }, moves: { en: 'Ng1–f3, Nb1–d2', th: 'ม้า g1–f3, b1–d2' }, desc: { en: 'The classical best all-round formation; the one to learn first.', th: 'รูปมาตรฐานที่ครบที่สุด เรียนรูปนี้ก่อน' } },
        { name: { en: 'Ma thiam — ม้าเทียม', th: 'ม้าเทียม' }, moves: { en: 'Ng1–e2, Nb1–d2', th: 'ม้า g1–e2, b1–d2' }, desc: { en: 'The universal defensive setup: it can meet any formation.', th: 'รูปตั้งรับที่กันได้ทุกรูป' } },
        { name: { en: 'Ma sai — ม้าซ้าย', th: 'ม้าซ้าย' }, moves: { en: 'Nb1–c3, Ng1–e2', th: 'ม้า b1–c3, g1–e2' }, desc: { en: 'A sharp left-wing attack. Tough to meet if you have not prepared.', th: 'รูปบุกปีกซ้ายที่อันตราย ถ้าไม่รู้วิธีรับจะเสียเปรียบ' } },
        { name: { en: 'Ma mangkorn — ม้ามังกร', th: 'ม้ามังกร' }, moves: { en: 'Nb1–c3, Ng1–f3', th: 'ม้า b1–c3, g1–f3' }, desc: { en: 'Double-edged and aggressive, favoured by attacking players.', th: 'ม้าคู่ รูปบุกที่รุนแรง ชอบใช้กันในกลุ่มนักบุก' } },
      ],
      frontTitle: 'Pawn front first',
      frontIntro: 'Your pawns are the skeleton of the formation. Connected pawns make a wall; separated pawns are targets.',
      structures: [
        { name: { en: 'Good: connected pairs', th: 'ดี: เบี้ยคู่ติดกัน' }, desc: { en: 'Pawns side by side (เบี้ยคู่) support each other and stop knights and khons from landing.', th: 'เบี้ยที่อยู่ติดกันค้ำกันและกัน และกันม้ากับโคนไม่ให้ลงช่อง' } },
        { name: { en: 'Bad: isolated', th: 'แย่: เบี้ยลอย' }, desc: { en: 'A lone pawn (เบี้ยลอย) cannot be defended by its neighbours and gives the enemy free squares.', th: 'เบี้ยเดี่ยวที่เพื่อนข้าง ๆ ค้ำไม่ได้ เปิดช่องให้ฝ่ายตรงข้ามเข้ามา' } },
        { name: { en: 'Bad: doubled', th: 'แย่: เบี้ยซ้อน' }, desc: { en: 'Two pawns on one file (เบี้ยซ้อน): one of them is out of the game.', th: 'เบี้ยสองตัวในแถวตั้งเดียวกัน ตัวหนึ่งใช้ประโยชน์ไม่ได้' } },
      ],
      avoidTitle: 'Also avoid',
      avoid: 'Pushing a pawn onto a square that blocks your own khon, met or knight (เบี้ยขัดตาเดิน), and remember that central pawns matter more than rim pawns (เบี้ยนอกเบี้ยใน).',
    },
    middlegame: {
      title: 'Middlegame: cramp and convert',
      intro: 'When the fronts meet, the player whose pieces can still move usually wins. The main tool is the high pawn.',
      caption: 'White’s f5 pawn is a high pawn (เบี้ยสูง): it takes the squares in front of the black khon and freezes it.',
      paragraph1: 'The cramping value of a rank-5 pawn, from best to worst, is: in front of a khon, then a met, then the king, then a knight, then a rook or the rim. A pawn in front of a khon can take it out of the game. The standard answer for the defender is to attack the pawn with a knight or met — the “fixing the high pawn” motif.',
      paragraph2: 'Because the khon cannot step sideways or straight back, it is the piece most easily trapped. Cutting it off from its diagonals is your “attack the bishop pair.”',
      plansTitle: 'The plans, in order of priority',
      plans: [
        { en: 'Cramp. Push a connected front on one wing and plant a high pawn in front of the opponent’s khon or met. Deny them the fifth rank before winning anything.', th: 'กดพื้นที่: ดันแผงเบี้ยที่ติดกันไปปีกเดียว แล้วทิ่มเบี้ยขึ้นแถว 5 หน้าโคนหรือเม็ดของอีกฝ่าย'},
        { en: 'Attack the clumsy piece. Cut off the khon, force it to the rim, and make it spend three moves coming back.', th: 'ตีตัวที่เดินอึดอัด: ตัดทางโคน บังคับให้ไปติดขอบกระดาน แล้วให้เสียตากลับหลายตา'},
        { en: 'Siege one wing, not the whole board. Gather khon, met and knight around the cramped front. Sacrifice the met for the pawns that shield the king and open a lane.', th: 'ล้อมปีกเดียว ไม่ต้องเปิดทุกด้าน: รวมโคน เม็ด ม้า ไว้ที่ปีกที่กดอยู่ และยอมเสียเม็ดเพื่อเปิดแผงเบี้ยหน้าโคน'},
        { en: 'Wake the rooks. Once a file opens, the rook belongs on the 6th or 7th rank — it is the only piece that checks from a distance.', th: 'ปลุกเรือ: เมื่อมีแถวตั้งเปิด เรือไปอยู่แถว 6 หรือ 7 เพราะเป็นตัวเดียวที่รุกจากระยะไกลได้'},
        { en: 'Trade only with the clock in mind. Every exchange simplifies toward a counting endgame — good only if the force you keep can actually mate in time.', th: 'เดินกินเมื่อคิดเรื่องนาฬิกาแล้วเท่านั้น: การกินทุกครั้งพาไปสู่เกมนับ ถ้าตัวที่เหลือรุกจนไม่ทันก็คือเสมอ'},
      ],
      tacticsTitle: 'Typical tactics',
      tactics: 'Knights fork; rooks pin and skewer and give lateral checks; khons get trapped; high pawns cramp. There is no queen to launch a mating attack from nowhere.',
    },
    endgame: {
      title: 'Endgame: the counting clock',
      intro: 'Two Thai rules turn the ending into a pursuit game. Learn both before you trade down.',
      boardTitle: 'Board’s honor',
      boardText: 'Once no unpromoted pawns remain, the weaker side may count up to 64 moves. No mate by then, and the game is drawn. The counting player may stop at any time; if they checkmate while still counting, the game is a draw.',
      piecesTitle: 'Pieces’ honor',
      piecesText: 'Once a side has only a bare king (and no unpromoted pawns), the count restarts from the number of pieces on the board, with a limit set by the attacker’s material below. The stronger side must mate before the count reaches it.',
      materialHead: 'Attacker’s material',
      limitHead: 'Move limit',
      limits: [
        { en: 'Two rooks', th: 'สองเรือ' },
        { en: 'One rook', th: 'หนึ่งเรือ' },
        { en: 'Two khons', th: 'สองโคน' },
        { en: 'Two knights', th: 'สองม้า' },
        { en: 'One khon', th: 'หนึ่งโคน' },
        { en: 'One knight', th: 'หนึ่งม้า' },
        { en: 'Only mets or promoted pawns', th: 'เหลือแต่เม็ดหรือเบี้ยหงาย' },
      ],
      exampleTitle: 'Worked example',
      example: 'Attacker has king, rook and khon against the bare king: the limit for one rook is 16, and the board holds 4 pieces including both kings, so the count starts at 5 — the attacker has about 11 moves to mate.',
      chaseCaption: 'The rook on a7 cuts the seventh rank and boxes the king into rank 8 — drive it to the edge, then bring your king.',
      bullets: [
        { en: 'Keep mating material. A rook is the surest converter; a khon plus a promoted pawn, or a knight plus a promoted pawn, are the standard combinations.', th: 'เก็บตัวสำหรับรุกจนไว้: เรือคือคำตอบที่แน่นอน ส่วนโคนกับเบี้ยหงาย หรือม้ากับเบี้ยหงาย คือคู่มาตรฐาน'},
        { en: 'Learn the chases. Drive the king to the edge with the rook, or into the corner your khon or promoted pawn controls (the “in the corner” rule) — then mate with your king in support.', th: 'เรียนกลไล่: ใช้เรือไล่ขุนไปติดขอบ หรือไล่เข้าไปมุมที่โคนหรือเบี้ยหงายคุมอยู่ (กลถูกมุม) แล้วรุกจนโดยมีขุนค้ำ'},
        { en: 'When ahead, simplify quickly and count before each trade: limit minus pieces on board.', th: 'เมื่อเป็นต่อ: ถอดหมากให้เร็ว และนับก่อนกินทุกครั้ง (limit ลบจำนวนตัวหมากบนกระดาน)'},
        { en: 'When behind, trade down, keep your king away from the corner your opponent’s helper controls, and remember that sacrificing your last piece can trigger a fresh, shorter clock.', th: 'เมื่อเป็นรอง: ถอดหมาก อย่าให้ขุนไปอยู่ในมุมที่ตัวช่วยของคู่ต่อสู้คุม และจำไว้ว่าการยอมเสียตัวสุดท้ายอาจเริ่มนาฬิกาใหม่ที่สั้นลง'},
      ],
    },
    translation: {
      title: 'Chess concepts, translated',
      intro: 'Most of what you already know survives — it just points at different things.',
      chessHead: 'Chess idea',
      makrukHead: 'In Makruk',
      rows: [
        { chess: { en: 'Control the centre', th: 'คุมกลางกระดาน' }, makruk: { en: 'Central squares your short-range pieces can occupy: a knight on 5–6, a khon on 4–5.', th: 'ช่องกลางที่ตัวเดินสั้นของคุณลงได้ เช่นม้าที่แถว 5–6 โคนที่แถว 4–5' } },
        { chess: { en: 'Develop, then castle', th: 'ขึ้นหมาก แล้วกรอก' }, makruk: { en: 'Knights out, khon and met with the pawn front. King safety is the wall itself; stepping the king out (ขุนวังนอก) is a real commitment.', th: 'ม้าออกก่อน โคนกับเม็ดอยู่กับแผงเบี้ย ความปลอดภัยของขุนคือแนวเบี้ย ขุนวังนอกเป็นการตัดสินใจที่หนักแน่น' } },
        { chess: { en: 'Attack weak pawns', th: 'ตีเบี้ยอ่อน' }, makruk: { en: 'Connected front versus isolated and doubled pawns — and above all, blockade the enemy high pawn on rank 5.', th: 'แผงเบี้ยติดกันกับเบี้ยลอย/เบี้ยซ้อน และที่สำคัญที่สุดคือสกัดเบี้ยสูงแถว 5 ของอีกฝ่าย' } },
        { chess: { en: 'Piece activity', th: 'ความคล่องตัวของหมาก' }, makruk: { en: 'How many useful squares a piece has inside the formation. A khon on the rim is close to dead.', th: 'จำนวนช่องที่มีประโยชน์ของแต่ละตัวในรูปหมาก โคนที่ไปติดขอบกระดานแทบไม่เหลือบทบาท' } },
        { chess: { en: 'Open files for rooks', th: 'เปิดแถวตั้งให้เรือ' }, makruk: { en: 'Same, once you can contest them: rook to the 6th–7th rank and lateral checks.', th: 'เหมือนกัน แต่ต้องแย่งแถวตั้งให้ได้ เรือขึ้นแถว 6–7 และรุกจากด้านข้าง' } },
        { chess: { en: 'Promote pawns', th: 'ดันเบี้ยหงาย' }, makruk: { en: 'A three-move sprint to a second met — and the moment the last pawn promotes, the draw clock becomes relevant.', th: 'ใช้สามตาถึงเป็นเม็ดตัวที่สอง และทันทีที่เบี้ยตัวสุดท้ายหงาย นาฬิกาการนับก็เริ่มมีความหมาย' } },
        { chess: { en: 'Trade into a won ending', th: 'กินเพื่อเข้าสู่เกมท้ายที่ชนะ' }, makruk: { en: 'Only after checking the counting table. Simplifying into a mate you cannot deliver is a draw.', th: 'ต้องเช็กตารางการนับก่อน ถ้าถอดหมากแล้วรุกจนไม่ทัน ก็กลายเป็นเสมอ' } },
      ],
    },
    phases: [
      { title: { en: 'Opening', th: 'เปิดเกม' }, desc: { en: 'Get a formation: pawns connected, knights active, khon and met supporting.', th: 'สร้างรูปหมาก: เบี้ยติดกัน ม้าออก โคนและเม็ดค้ำอยู่' } },
      { title: { en: 'Middlegame', th: 'กลางเกม' }, desc: { en: 'Cramp with a high pawn, trap the khon, open one file for the rook.', th: 'กดด้วยเบี้ยสูง ตีโคน และเปิดแถวตั้งให้เรือ' } },
      { title: { en: 'Endgame', th: 'ท้ายเกม' }, desc: { en: 'Count before trading; keep the material that mates.', th: 'นับก่อนกิน และเก็บตัวที่รุกจนได้ไว้' } },
      { title: { en: 'Finish', th: 'ปิดเกม' }, desc: { en: 'Drive the king to the edge or a corner and deliver the standard mate.', th: 'ไล่ขุนไปติดขอบหรือเข้ามุม แล้วรุกจนตามกลมาตรฐาน' } },
    ],
    ctaTitle: 'Practise the ideas',
    ctaDesc: 'Take a bot game and try one idea at a time: build the formation, push a high pawn, then count before you trade.',
    ctaPlay: 'Play vs bot',
    ctaPuzzles: 'Solve puzzles',
    ctaRules: 'How to play Makruk',
    sources: 'Sources: Wikipedia “Makruk”; AncientChess “How to Play Thai Chess”; PyChess Makruk guide (Kramnik quote, piece roles); René Gralla “Kramnik plays Makruk Thai” on The Chess Variant Pages (annotated games); ChessSiam classical opening theory; the makrukthai.blogspot.com coaching archive on pawn structure, advantage and endgame chases. Piece values follow the ThaiChess engine evaluation. Board diagrams are schematic.',
  },
  th: {
    eyebrow: 'คู่มือกลยุทธ์',
    title: 'กลยุทธ์หมากรุกไทย: คู่มือเอาชนะสำหรับนักหมากรุกสากล',
    intro: 'หมากรุกไทยไม่ใช่หมากรุกที่เล่นช้ากว่า แต่เป็นเกมที่ชนะด้วยรูปหมากและมีนาฬิกาการนับในเกมท้าย เรือเป็นตัวเดียวที่รุกได้ไกล เบี้ยหงายที่แถว 6 และเมื่อเหลือขุนเดี่ยวก็มีกติกาจำกัดจำนวนตา นี่คือสิ่งที่ต้องมุ่งไปในแต่ละช่วงของเกม',
    badges: ['ค่าหมากตามเอนจิน ThaiChess', 'มีแผนภาพกระดานประกอบ', 'สำหรับคนที่เล่นหมากรุกสากลมาก่อน'],
    toc: [
      { id: 'shift', label: { en: 'The one big shift', th: 'จุดเปลี่ยนสำคัญ' } },
      { id: 'pieces', label: { en: 'Know the pieces', th: 'รู้จักตัวหมาก' } },
      { id: 'opening', label: { en: 'Opening: build a formation', th: 'เปิดเกม: สร้างรูปหมาก' } },
      { id: 'middlegame', label: { en: 'Middlegame: cramp and convert', th: 'กลางเกม: กดพื้นที่แล้วปิดเกม' } },
      { id: 'endgame', label: { en: 'Endgame: the counting clock', th: 'ท้ายเกม: นาฬิกาการนับ' } },
      { id: 'translation', label: { en: 'Chess concepts, translated', th: 'แปลแนวคิดจากหมากรุกสากล' } },
    ],
    shift: {
      title: 'จุดเปลี่ยนสำคัญ',
      intro: 'ครัมนิก (Kramnik) เคยกล่าวว่าหมากรุกไทยเทียบได้กับ “เกมท้ายของหมากรุกสากลที่ต้องวางแผนอย่างรอบคอบ” ทุกอย่างในเกมนี้ตามมาจากแนวคิดนั้น',
      paragraphs: [
        'ในหมากรุกสากล ควีนโจมตีจากคนละฟากกระดานได้ และเกมอาจจบในยี่สิบตา แต่ในหมากรุกไทย เม็ดเดินได้ครั้งละหนึ่งช่อง โคนเดินได้หนึ่งช่องหรือไปข้างหน้า มีแต่ม้ากับเรือที่ให้ความรู้สึกเหมือนหมากรุกสากล เบี้ยปะทะกันในไม่กี่ตา และไม่มีการเข้าป้อมเพื่อหนีการโจมตี',
        'เป้าหมายจึงไม่ใช่การบุกเร็ว แต่คือการสร้างรูปหมากที่ดีกว่า — แผงเบี้ยที่ติดกัน ตำแหน่งหมากใหญ่ที่วางอยู่ข้างหลัง และช่องทางขยายตัว — แล้วบีบคู่ต่อสู้ให้ออกจากช่องที่ดี จนเบี้ยทะลุหรือเรือบุกเข้าไปได้ ตำราหมากรุกไทยนิยามความได้เปรียบไว้แบบนี้เหมือนกัน: โครงสร้างหน้าเบี้ย ตำแหน่งหมากใหญ่ และแนวทางการขยายตัว',
      ],
      stats: [
        { label: { en: 'Pawn start → promotion', th: 'เบี้ยเริ่ม → หงาย' }, value: { en: 'Rank 3 → 6', th: 'แถว 3 → 6' }, delta: { en: 'Three moves to become a met', th: 'สามตาเป็นเม็ด' } },
        { label: { en: 'Long-range pieces per side', th: 'ตัวเดินไกลต่อฝ่าย' }, value: { en: '1', th: '1' }, delta: { en: 'The rook — everything else is short-range', th: 'เรือเท่านั้น' } },
        { label: { en: 'Pawnless draw clock', th: 'นาฬิกาเมื่อไม่มีเบี้ย' }, value: { en: '64 moves', th: '64 ตา' }, delta: { en: 'Shorter once only a bare king remains', th: 'สั้นลงเมื่อเหลือขุนเดี่ยว' } },
      ],
    },
    pieces: {
      title: 'รู้จักตัวหมาก',
      intro: 'สองความเคยชินจากหมากรุกสากลที่ต้องลืม: ม้าไม่ใช่หมากเล็กที่กินทิ้งได้ง่าย ๆ และโคนไม่ใช่บิชอป',
      tiles: [
        { piece: 'M', name: { en: 'Met — เม็ด', th: 'เม็ด' }, desc: { en: 'One square diagonally. A support piece; promoted pawns move the same way.', th: 'เดินทแยงหนึ่งช่อง เป็นตัวสนับสนุน และเป็นท่าเดินของเบี้ยหงาย' } },
        { piece: 'S', name: { en: 'Khon — โคน', th: 'โคน' }, desc: { en: 'One square forward or diagonally. Never sideways or straight back, so it traps easily.', th: 'เดินหนึ่งช่องหรือไปข้างหน้า ถอยหลังตรง ๆ หรือด้านข้างไม่ได้ จึงติดกับง่าย' } },
        { piece: 'N', name: { en: 'Ma — ม้า', th: 'ม้า' }, desc: { en: 'The chess knight — your strongest attacker and main forking piece.', th: 'เหมือนม้าในหมากรุกสากล เป็นตัวรุกที่แข็งแรงที่สุดและเป็นตัวหลักในการแยกกิน' } },
        { piece: 'R', name: { en: 'Ruea (Rook) — เรือ', th: 'เรือ' }, desc: { en: 'The rook: the only long-range piece, and the one that delivers most mates.', th: 'ตัวเดินไกลตัวเดียว และเป็นตัวที่ปิดเกมส่วนใหญ่' } },
        { piece: 'K', name: { en: 'Khun — ขุน', th: 'ขุน' }, desc: { en: 'King — one square any direction. No castling; it hides behind khon, met and pawns.', th: 'เดินหนึ่งช่องทุกทิศ ไม่มีการเข้าป้อม ขุนจะซ่อนอยู่หลังโคน เม็ด และแผงเบี้ย' } },
        { piece: 'P', name: { en: 'Bia — เบี้ย', th: 'เบี้ย' }, desc: { en: 'One step forward, captures diagonally forward. Promotes on rank 6.', th: 'เดินหน้าหนึ่งช่อง กินทแยงหน้า หงายที่แถว 6' } },
      ],
      valuesTitle: 'ค่าของตัวหมากแต่ละตัว',
      valuesIntro: 'เบี้ย = 100 นี่คือค่าที่เอนจิน ThaiChess ใช้ประเมิน และเรียงลำดับความสำคัญแบบเดียวกับที่นักหมากรุกไทยพูดถึง',
      values: [
        { name: { en: 'Rook — เรือ', th: 'เรือ' }, note: { en: 'Only long-range piece; the mating machine', th: 'ตัวเดินไกลตัวเดียว ตัวปิดเกม' }, value: 500 },
        { name: { en: 'Knight — ม้า', th: 'ม้า' }, note: { en: 'Strongest attacker; fork machine', th: 'ตัวรุกที่แข็งแรงที่สุด และเป็นตัวแยกกิน' }, value: 300 },
        { name: { en: 'Khon — โคน', th: 'โคน' }, note: { en: 'Forward or diagonal; traps easily', th: 'ไปข้างหน้าหรือทแยง แต่ติดกับง่าย' }, value: 250 },
        { name: { en: 'Met — เม็ด', th: 'เม็ด' }, note: { en: 'One-square support piece', th: 'ตัวสนับสนุนระยะประชิด' }, value: 200 },
        { name: { en: 'Promoted pawn — เบี้ยหงาย', th: 'เบี้ยหงาย' }, note: { en: 'Same move as the met', th: 'เดินเหมือนเม็ดทุกอย่าง' }, value: 200 },
        { name: { en: 'Pawn — เบี้ย', th: 'เบี้ย' }, note: { en: 'Promotes in three moves', th: 'หงายได้ในสามตา' }, value: 100 },
      ],
      noteTitle: 'ทำไมเรื่องนี้สำคัญ',
      note: 'ม้ามีค่ามากกว่าโคน และโคนมากกว่าเม็ด เรือคือตัวที่ทำให้คุณรุกจนได้ ส่วนม้าเดี่ยวหรือม้าสองตัวล้วน ๆ รุกจนไม่ได้ ตารางการนับเป็นเพียงนาฬิกา ไม่ใช่การรับประกันว่าจะรุกจนได้',
    },
    opening: {
      title: 'เปิดเกม: สร้างรูปหมาก',
      intro: 'การเปิดเกมคือการแข่งกันสร้างรูปหมากที่ดี ไม่ใช่การแข่งกันบุก ตามตำราหมากรุกไทยจะเรียกรูปเปิดตามตำแหน่งของม้า',
      paragraph: 'ชื่อรูปแบบต่าง ๆ ซ่อนหลักการง่าย ๆ ไว้: เลือกแผงเบี้ยที่ติดกันก่อน ขึ้นม้าไปช่องที่ได้เปรียบก่อน วางโคนกับเม็ดค้ำอยู่กับแผงเบี้ย และให้ขุนอยู่หลังกำแพง เรือจะรอจนกว่าแถวตั้งจะเปิด หลักเดียวจากหมากรุกสากลที่ใช้ได้ตรง ๆ คือขึ้นม้าก่อนเรือ',
      formations: [
        { name: { en: 'Ma yong khwa — ม้าโยงขวา', th: 'ม้าโยงขวา' }, moves: { en: 'Ng1–f3, Nb1–d2', th: 'ม้า g1–f3, b1–d2' }, desc: { en: 'The classical best all-round formation; the one to learn first.', th: 'รูปมาตรฐานที่ครบที่สุด เรียนรูปนี้ก่อน' } },
        { name: { en: 'Ma thiam — ม้าเทียม', th: 'ม้าเทียม' }, moves: { en: 'Ng1–e2, Nb1–d2', th: 'ม้า g1–e2, b1–d2' }, desc: { en: 'The universal defensive setup: it can meet any formation.', th: 'รูปตั้งรับที่กันได้ทุกรูป' } },
        { name: { en: 'Ma sai — ม้าซ้าย', th: 'ม้าซ้าย' }, moves: { en: 'Nb1–c3, Ng1–e2', th: 'ม้า b1–c3, g1–e2' }, desc: { en: 'A sharp left-wing attack. Tough to meet if you have not prepared.', th: 'รูปบุกปีกซ้ายที่อันตราย ถ้าไม่รู้วิธีรับจะเสียเปรียบ' } },
        { name: { en: 'Ma mangkorn — ม้ามังกร', th: 'ม้ามังกร' }, moves: { en: 'Nb1–c3, Ng1–f3', th: 'ม้า b1–c3, g1–f3' }, desc: { en: 'Double-edged and aggressive, favoured by attacking players.', th: 'ม้าคู่ รูปบุกที่รุนแรง ชอบใช้กันในกลุ่มนักบุก' } },
      ],
      frontTitle: 'แผงเบี้ยมาก่อน',
      frontIntro: 'เบี้ยคือโครงกระดูกของรูปหมาก เบี้ยที่ติดกันเป็นกำแพง เบี้ยที่แยกกันเป็นเป้าให้อีกฝ่าย',
      structures: [
        { name: { en: 'Good: connected pairs', th: 'ดี: เบี้ยคู่ติดกัน' }, desc: { en: 'Pawns side by side (เบี้ยคู่) support each other and stop knights and khons from landing.', th: 'เบี้ยที่อยู่ติดกันค้ำกันและกัน และกันม้ากับโคนไม่ให้ลงช่อง' } },
        { name: { en: 'Bad: isolated', th: 'แย่: เบี้ยลอย' }, desc: { en: 'A lone pawn (เบี้ยลอย) cannot be defended by its neighbours and gives the enemy free squares.', th: 'เบี้ยเดี่ยวที่เพื่อนข้าง ๆ ค้ำไม่ได้ เปิดช่องให้ฝ่ายตรงข้ามเข้ามา' } },
        { name: { en: 'Bad: doubled', th: 'แย่: เบี้ยซ้อน' }, desc: { en: 'Two pawns on one file (เบี้ยซ้อน): one of them is out of the game.', th: 'เบี้ยสองตัวในแถวตั้งเดียวกัน ตัวหนึ่งใช้ประโยชน์ไม่ได้' } },
      ],
      avoidTitle: 'เรื่องที่ควรเลี่ยง',
      avoid: 'อย่าดันเบี้ยไปขวางทางโคน เม็ด หรือม้าของตัวเอง (เบี้ยขัดตาเดิน) และจำไว้ว่าเบี้ยกลางกระดานมีค่ามากกว่าเบี้ยริม (เบี้ยนอกเบี้ยใน)',
    },
    middlegame: {
      title: 'กลางเกม: กดพื้นที่แล้วปิดเกม',
      intro: 'เมื่อแนวเบี้ยปะทะกัน ฝ่ายที่ตัวหมากยังเดินได้มักเป็นฝ่ายชนะ เครื่องมือหลักคือเบี้ยสูง',
      caption: 'เบี้ย f5 ของฝ่ายขาวคือเบี้ยสูง (เบี้ยสูง) ที่ยึดช่องหน้าโคนของฝ่ายดำและทำให้โคนเดินไม่ได้',
      paragraph1: 'คุณค่าของเบี้ยแถว 5 เรียงจากมากไปน้อยคือ หน้าโคน หน้าเม็ด หน้าขุน หน้าม้า หน้าเรือหรือริมกระดาน เบี้ยหน้าโคนทำให้โคนแทบออกจากเกม วิธีแก้มาตรฐานของฝ่ายป้องกันคือใช้ม้าหรือเม็ดเข้าตีเบี้ยนั้น — กลแก้เบี้ยสูง',
      paragraph2: 'เพราะโคนถอยหลังตรง ๆ หรือเดินด้านข้างไม่ได้ มันจึงเป็นตัวที่ติดกับง่ายที่สุด การตัดทางทแยงของโคนก็คือ “การตีบิชอป” ของหมากรุกไทย',
      plansTitle: 'แผนการเล่น เรียงตามความสำคัญ',
      plans: [
        { en: 'Cramp. Push a connected front on one wing and plant a high pawn in front of the opponent’s khon or met. Deny them the fifth rank before winning anything.', th: 'กดพื้นที่: ดันแผงเบี้ยที่ติดกันไปปีกเดียว แล้วทิ่มเบี้ยขึ้นแถว 5 หน้าโคนหรือเม็ดของอีกฝ่าย'},
        { en: 'Attack the clumsy piece. Cut off the khon, force it to the rim, and make it spend three moves coming back.', th: 'ตีตัวที่เดินอึดอัด: ตัดทางโคน บังคับให้ไปติดขอบกระดาน แล้วให้เสียตากลับหลายตา'},
        { en: 'Siege one wing, not the whole board. Gather khon, met and knight around the cramped front. Sacrifice the met for the pawns that shield the king and open a lane.', th: 'ล้อมปีกเดียว ไม่ต้องเปิดทุกด้าน: รวมโคน เม็ด ม้า ไว้ที่ปีกที่กดอยู่ และยอมเสียเม็ดเพื่อเปิดแผงเบี้ยหน้าโคน'},
        { en: 'Wake the rooks. Once a file opens, the rook belongs on the 6th or 7th rank — it is the only piece that checks from a distance.', th: 'ปลุกเรือ: เมื่อมีแถวตั้งเปิด เรือไปอยู่แถว 6 หรือ 7 เพราะเป็นตัวเดียวที่รุกจากระยะไกลได้'},
        { en: 'Trade only with the clock in mind. Every exchange simplifies toward a counting endgame — good only if the force you keep can actually mate in time.', th: 'เดินกินเมื่อคิดเรื่องนาฬิกาแล้วเท่านั้น: การกินทุกครั้งพาไปสู่เกมนับ ถ้าตัวที่เหลือรุกจนไม่ทันก็คือเสมอ'},
      ],
      tacticsTitle: 'แทกติกที่พบบ่อย',
      tactics: 'ม้าแยกกิน เรือปักหมุดและรุกจากด้านข้าง โคนติดกับ เบี้ยสูงกดพื้นที่ — ไม่มีควีนที่จะสร้างการบุกจนจากอากาศแบบหมากรุกสากล',
    },
    endgame: {
      title: 'ท้ายเกม: นาฬิกาการนับ',
      intro: 'กฎไทยสองข้อเปลี่ยนเกมท้ายให้เป็นการไล่ล่า เรียนทั้งสองข้อก่อนถอดหมาก',
      boardTitle: 'กฎนับกระดาน',
      boardText: 'เมื่อไม่มีเบี้ยที่ยังไม่หงายเหลืออยู่ ฝ่ายที่เสียเปรียบสามารถเริ่มนับได้ถึง 64 ตา ถ้าถึงแล้วยังไม่ถูกรุกจน เกมจะเสมอ ผู้ที่นับหยุดนับเมื่อไหร่ก็ได้ และถ้านับอยู่แล้วกลับรุกจนคู่ต่อสู้ได้ เกมจะถือว่าเสมอ',
      piecesTitle: 'กฎนับตัวหมาก',
      piecesText: 'เมื่อฝ่ายหนึ่งเหลือแต่ขุนเดี่ยว (และไม่มีเบี้ยที่ยังไม่หงาย) การนับจะเริ่มใหม่จากจำนวนตัวหมากบนกระดาน โดยมีเพดานจำนวนตาตามตัวหมากของฝ่ายที่เป็นต่อตามตารางด้านล่าง ฝ่ายที่เหนือกว่าต้องรุกจนให้ได้ก่อนถึงจำนวนนั้น',
      materialHead: 'ตัวหมากของฝ่ายที่เป็นต่อ',
      limitHead: 'จำนวนตาสูงสุด',
      limits: [
        { en: 'Two rooks', th: 'สองเรือ' },
        { en: 'One rook', th: 'หนึ่งเรือ' },
        { en: 'Two khons', th: 'สองโคน' },
        { en: 'Two knights', th: 'สองม้า' },
        { en: 'One khon', th: 'หนึ่งโคน' },
        { en: 'One knight', th: 'หนึ่งม้า' },
        { en: 'Only mets or promoted pawns', th: 'เหลือแต่เม็ดหรือเบี้ยหงาย' },
      ],
      exampleTitle: 'ตัวอย่างการคิด',
      example: 'ฝ่ายที่เป็นต่อเหลือขุน เรือ และโคน ในขณะที่อีกฝ่ายเหลือขุนเดี่ยว เพดานของเรือหนึ่งตัวคือ 16 และบนกระดานมีหมาก 4 ตัวรวมขุนทั้งสองฝ่าย การนับจึงเริ่มที่ 5 เท่ากับว่าฝ่ายที่เป็นต่อมีเวลารุกจนประมาณ 11 ตา',
      chaseCaption: 'เรือที่ a7 ตัดแถว 7 และกักขุนไว้บนแถว 8 — ไล่ขุนไปติดขอบ แล้วจึงนำขุนเข้ามาช่วย',
      bullets: [
        { en: 'Keep mating material. A rook is the surest converter; a khon plus a promoted pawn, or a knight plus a promoted pawn, are the standard combinations.', th: 'เก็บตัวสำหรับรุกจนไว้: เรือคือคำตอบที่แน่นอน ส่วนโคนกับเบี้ยหงาย หรือม้ากับเบี้ยหงาย คือคู่มาตรฐาน'},
        { en: 'Learn the chases. Drive the king to the edge with the rook, or into the corner your khon or promoted pawn controls (the “in the corner” rule) — then mate with your king in support.', th: 'เรียนกลไล่: ใช้เรือไล่ขุนไปติดขอบ หรือไล่เข้าไปมุมที่โคนหรือเบี้ยหงายคุมอยู่ (กลถูกมุม) แล้วรุกจนโดยมีขุนค้ำ'},
        { en: 'When ahead, simplify quickly and count before each trade: limit minus pieces on board.', th: 'เมื่อเป็นต่อ: ถอดหมากให้เร็ว และนับก่อนกินทุกครั้ง (เพดานลบจำนวนตัวหมากบนกระดาน)'},
        { en: 'When behind, trade down, keep your king away from the corner your opponent’s helper controls, and remember that sacrificing your last piece can trigger a fresh, shorter clock.', th: 'เมื่อเป็นรอง: ถอดหมาก อย่าให้ขุนไปอยู่ในมุมที่ตัวช่วยของคู่ต่อสู้คุม และจำไว้ว่าการยอมเสียตัวสุดท้ายอาจเริ่มนาฬิกาใหม่ที่สั้นลง'},
      ],
    },
    translation: {
      title: 'แปลแนวคิดจากหมากรุกสากล',
      intro: 'สิ่งที่คุณรู้อยู่แล้วส่วนใหญ่ยังใช้ได้ เพียงแต่ชี้ไปที่สิ่งอื่น',
      chessHead: 'แนวคิดในหมากรุกสากล',
      makrukHead: 'ในหมากรุกไทย',
      rows: [
        { chess: { en: 'Control the centre', th: 'คุมกลางกระดาน' }, makruk: { en: 'Central squares your short-range pieces can occupy: a knight on 5–6, a khon on 4–5.', th: 'ช่องกลางที่ตัวเดินสั้นของคุณลงได้ เช่นม้าที่แถว 5–6 โคนที่แถว 4–5' } },
        { chess: { en: 'Develop, then castle', th: 'ขึ้นหมาก แล้วกรอก' }, makruk: { en: 'Knights out, khon and met with the pawn front. King safety is the wall itself; stepping the king out (ขุนวังนอก) is a real commitment.', th: 'ม้าออกก่อน โคนกับเม็ดอยู่กับแผงเบี้ย ความปลอดภัยของขุนคือแนวเบี้ย ขุนวังนอกเป็นการตัดสินใจที่หนักแน่น' } },
        { chess: { en: 'Attack weak pawns', th: 'ตีเบี้ยอ่อน' }, makruk: { en: 'Connected front versus isolated and doubled pawns — and above all, blockade the enemy high pawn on rank 5.', th: 'แผงเบี้ยติดกันกับเบี้ยลอย/เบี้ยซ้อน และที่สำคัญที่สุดคือสกัดเบี้ยสูงแถว 5 ของอีกฝ่าย' } },
        { chess: { en: 'Piece activity', th: 'ความคล่องตัวของหมาก' }, makruk: { en: 'How many useful squares a piece has inside the formation. A khon on the rim is close to dead.', th: 'จำนวนช่องที่มีประโยชน์ของแต่ละตัวในรูปหมาก โคนที่ไปติดขอบกระดานแทบไม่เหลือบทบาท' } },
        { chess: { en: 'Open files for rooks', th: 'เปิดแถวตั้งให้เรือ' }, makruk: { en: 'Same, once you can contest them: rook to the 6th–7th rank and lateral checks.', th: 'เหมือนกัน แต่ต้องแย่งแถวตั้งให้ได้ เรือขึ้นแถว 6–7 และรุกจากด้านข้าง' } },
        { chess: { en: 'Promote pawns', th: 'ดันเบี้ยหงาย' }, makruk: { en: 'A three-move sprint to a second met — and the moment the last pawn promotes, the draw clock becomes relevant.', th: 'ใช้สามตาถึงเป็นเม็ดตัวที่สอง และทันทีที่เบี้ยตัวสุดท้ายหงาย นาฬิกาการนับก็เริ่มมีความหมาย' } },
        { chess: { en: 'Trade into a won ending', th: 'กินเพื่อเข้าสู่เกมท้ายที่ชนะ' }, makruk: { en: 'Only after checking the counting table. Simplifying into a mate you cannot deliver is a draw.', th: 'ต้องเช็กตารางการนับก่อน ถ้าถอดหมากแล้วรุกจนไม่ทัน ก็กลายเป็นเสมอ' } },
      ],
    },
    phases: [
      { title: { en: 'Opening', th: 'เปิดเกม' }, desc: { en: 'Get a formation: pawns connected, knights active, khon and met supporting.', th: 'สร้างรูปหมาก: เบี้ยติดกัน ม้าออก โคนและเม็ดค้ำอยู่' } },
      { title: { en: 'Middlegame', th: 'กลางเกม' }, desc: { en: 'Cramp with a high pawn, trap the khon, open one file for the rook.', th: 'กดด้วยเบี้ยสูง ตีโคน และเปิดแถวตั้งให้เรือ' } },
      { title: { en: 'Endgame', th: 'ท้ายเกม' }, desc: { en: 'Count before trading; keep the material that mates.', th: 'นับก่อนกิน และเก็บตัวที่รุกจนได้ไว้' } },
      { title: { en: 'Finish', th: 'ปิดเกม' }, desc: { en: 'Drive the king to the edge or a corner and deliver the standard mate.', th: 'ไล่ขุนไปติดขอบหรือเข้ามุม แล้วรุกจนตามกลมาตรฐาน' } },
    ],
    ctaTitle: 'ลงมือฝึกตามแนวคิดนี้',
    ctaDesc: 'ลองเล่นกับบอททีละแนวคิด: สร้างรูปหมาก ทิ่มเบี้ยสูง แล้วนับก่อนกินหมาก',
    ctaPlay: 'เล่นกับบอท',
    ctaPuzzles: 'แก้โจทย์',
    ctaRules: 'วิธีเล่นหมากรุกไทย',
    sources: 'แหล่งอ้างอิง: Wikipedia “Makruk”; AncientChess “How to Play Thai Chess”; PyChess Makruk guide (คำกล่าวของ Kramnik และบทบาทของตัวหมาก); René Gralla “Kramnik plays Makruk Thai” จาก The Chess Variant Pages (เกมที่มีคำบรรยาย); ตำราการเปิดเกมคลาสสิกของ ChessSiam; บทความสอนของ makrukthai.blogspot.com เรื่องโครงสร้างหน้าเบี้ย ความได้เปรียบ และกลไล่ในเกมท้าย ค่าหมากอ้างอิงการประเมินของเอนจิน ThaiChess แผนภาพกระดานเป็นภาพประกอบเชิงหลักการ',
  },
};

// --- Diagram data ---------------------------------------------------------

export type SquareMark = 'accent' | 'good' | 'bad';

export interface DiagramSpec {
  pieces: Record<string, string>;
  marks?: Record<string, SquareMark>;
  shade?: string[];
}

const FILES = 'abcdefgh';

export function diagramToBoard(spec: DiagramSpec): Array<Array<{ type: PieceType; color: PieceColor } | null>> {
  const board = Array.from({ length: 8 }, () =>
    Array.from({ length: 8 }, () => null as { type: PieceType; color: PieceColor } | null),
  );
  for (const [cell, value] of Object.entries(spec.pieces)) {
    const col = FILES.indexOf(cell[0]);
    const row = Number(cell.slice(1)) - 1;
    if (col < 0 || row < 0 || row > 7) continue;
    board[row][col] = { type: value[1] as PieceType, color: value[0] === 'w' ? 'white' : 'black' };
  }
  return board;
}

export function squareToPosition(cell: string): Position {
  return { row: Number(cell.slice(1)) - 1, col: FILES.indexOf(cell[0]) };
}

function whiteBackRankWithoutKnights(): Record<string, string> {
  const back = ['wR', 'wN', 'wS', 'wK', 'wM', 'wS', 'wN', 'wR'];
  const pieces: Record<string, string> = {};
  FILES.split('').forEach((file, index) => {
    if (back[index][1] !== 'N') pieces[`${file}1`] = back[index];
    pieces[`${file}3`] = 'wP';
  });
  return pieces;
}

export function openingDiagram(knightSquares: [string, string]): DiagramSpec {
  const pieces = whiteBackRankWithoutKnights();
  pieces[knightSquares[0]] = 'wN';
  pieces[knightSquares[1]] = 'wN';
  return {
    pieces,
    marks: { [knightSquares[0]]: 'accent', [knightSquares[1]]: 'accent' },
  };
}

export const OPENING_DIAGRAMS: DiagramSpec[] = [
  openingDiagram(['d2', 'f3']),
  openingDiagram(['d2', 'e2']),
  openingDiagram(['c3', 'e2']),
  openingDiagram(['c3', 'f3']),
];

export const STRUCTURE_DIAGRAMS: DiagramSpec[] = [
  {
    pieces: { d4: 'wP', e4: 'wP', f4: 'wP', c5: 'bP', d6: 'bP', e6: 'bP' },
    marks: { d4: 'good', e4: 'good', f4: 'good' },
  },
  {
    pieces: { b4: 'wP', d4: 'wP', f4: 'wP' },
    marks: { b4: 'bad', d4: 'bad', f4: 'bad' },
  },
  {
    pieces: { g3: 'wP', g4: 'wP', c4: 'wP' },
    marks: { g3: 'bad', g4: 'bad' },
  },
];

export const HIGH_PAWN_DIAGRAM: DiagramSpec = {
  pieces: { d4: 'wP', e4: 'wP', f5: 'wP', d6: 'bP', e6: 'bP', f7: 'bS' },
  marks: { f5: 'accent', f7: 'bad' },
};

export const ROOK_CHASE_DIAGRAM: DiagramSpec = {
  pieces: { a7: 'wR', e6: 'wK', g8: 'bK' },
  marks: { g8: 'bad' },
  shade: ['a8', 'b8', 'c8', 'd8', 'e8', 'f8', 'g8', 'h8'],
};

export const MOVE_TILE_PATTERNS: Record<PieceType, { size: number; cells: Array<[number, number]> }> = {
  M: { size: 3, cells: [[0, 0], [0, 2], [2, 0], [2, 2]] },
  S: { size: 3, cells: [[0, 0], [0, 1], [0, 2], [2, 0], [2, 2]] },
  N: { size: 5, cells: [[0, 1], [0, 3], [1, 0], [1, 4], [3, 0], [3, 4], [4, 1], [4, 3]] },
  R: { size: 5, cells: [[0, 2], [1, 2], [2, 0], [2, 1], [2, 3], [2, 4], [3, 2], [4, 2]] },
  K: { size: 3, cells: [[0, 0], [0, 1], [0, 2], [1, 0], [1, 2], [2, 0], [2, 1], [2, 2]] },
  P: { size: 3, cells: [[0, 0], [0, 1], [0, 2]] },
  PM: { size: 3, cells: [[0, 0], [0, 2], [2, 0], [2, 2]] },
};
