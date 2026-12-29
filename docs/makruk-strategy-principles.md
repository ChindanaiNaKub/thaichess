# Makruk Strategy Principles — Opening, Middlegame, Endgame

A practical guide for a Western-chess player learning Makruk (หมากรุกไทย). It covers what stays the same as chess, what changes, and — most importantly — what the winning goals actually are in each phase.

Sources are listed at the end. Everything about piece movement and counting matches the rules implemented in this repo (`shared/engine.ts`, `shared/makrukRules.ts`).

---

## 1. The one big mental shift

Kramnik's description of Makruk is the most useful frame: *"Makruk Thai is more strategic than International Chess. You have to plan your operations with total care since Makruk Thai can be compared to an anticipated endgame of International Chess."*

Why it feels like an endgame:

- **Only the rook is long-range.** The met (queen) is a ferz: one square diagonally. The khon (bishop) is a silver general: one square diagonally *or* one square forward. The knight and rook are standard chess pieces.
- **Pawns start on rank 3 and promote on rank 6.** They need only three pawn moves to become a met ("overturned cowrie", เบี้ยหงาย), which moves like a met. Pawns are not slow; they are a real, fast threat, but they are also only one square from contact.
- **No castling.** The king starts on d1 (white; e8 for black), the met on e1 (d8), and the kingside "castled" position is something you build with khon/pawn/met, not a special move.
- **The endgame is governed by a clock (counting rules).** The staring contest of who can force mate inside the limit shapes decisions long before the endgame arrives.

Consequence: you do not "win by a quick attack" the way chess sometimes does. You win by **building a better formation** (pawn front + big-piece placement + expansion lanes), then **cramping and choking the opponent's pieces**, and finally **converting into a mate that fits inside the counting limit**. Thai coaching texts define advantage exactly this way: "a pawn front structure + big-piece positions + lanes to expand for attack" (การได้เปรียบเสียเปรียบ).

---

## 2. Piece values and jobs

Approximate values (the engine's `shared/makrukEval.ts` matches common Makruk consensus):

| Piece | Thai | Value (pawn = 100) | Job |
|---|---|---|---|
| Rook | เรือ | 500 | Only long-range piece. Open files, 6th–7th rank, lateral checks, drives the bare king to the edge. |
| Knight | ม้า | 300 | The real attacking minor/major piece. Fastest to the fight, forking machine, the piece you aim central. |
| Khon (silver general) | โคน | 250 | The workhorse. Attacks forward or diagonally but **cannot step back or sideways** — so it gets stuck when unsupported. Best attacker *and* best king defender. |
| Met (ferz) | เม็ด | 200 | One square diagonally. A support piece: blocks, defends, doubles with the khon, can be sacrificed to break a pawn wall. |
| Promoted pawn | เบี้ยหงาย | 200 | Same move as the met. The endgame decoy/blockader and the usual mate helper. |
| Pawn | เบี้ย | 100 | Promotes in 3 moves; the raw material of "pawn front" advantage. |

Notes that flip chess instinct:

- **Knights are not minor pieces you trade off early** — a centralised knight is your strongest attacker.
- **A khon is not a bishop.** It cannot retreat straight back and cannot move sideways. An advanced khon without a friend behind it is a liability ("โคนเซออกข้าง" — the khon drifting to the rim).
- **The met is not a queen.** Do not expect it to deliver the attack alone; use it with the pawn front and the khon.
- **The rook is worth more than everything** because nothing else attacks at distance. Trading the last rook for two minors is often giving up your ability to mate at all.

---

## 3. Opening — the goals

The opening is **not** a race to attack. It is a race to a good **formation** (รูปหมาก). Thai classical theory names openings by where the knights go (files from White's view, a=ก):

| Name | Knights | Character |
|---|---|---|
| ม้าโยงขวา (ma yong khwa) | d2 + f3 | The classic best all-round system; "best of the classics". |
| ม้าเทียม (ma thiam) | d2 + e2 | The universal defensive setup — can answer any formation. |
| ม้าซ้าย (ma sai) | c3 + e2 | Sharp, attacking (left wing). |
| ม้ามังกร (ma mangkorn) | c3 + f3 | Double-edge, aggressive. |
| ม้าอุปการซ้าย / ขวา | a3 + e2 / d2 + h3 | Rarer, surprise/defensive setups. |

What actually matters (the principles behind the names):

1. **Choose a pawn front first.** Both sides' pawn walls take a few moves to meet. Advance **connected** pawns (เบี้ยคู่ / เบี้ยผูก — pairs and chains). Avoid isolated pawns (เบี้ยลอย), doubled pawns (เบี้ยซ้อน), and pawn pushes that block your own khon/met/knight (เบี้ยขัดตาเดิน). Central pawns are worth more than rim pawns (เบี้ยนอกเบี้ยใน).
2. **Knights first, rooks last.** Knights are the fastest pieces to reach the fight; rooks do nothing until pawns trade and files open. This is the one opening rule that transfers unchanged from chess.
3. **Place khons and met with the pawn front.** The standard idea is a khon "tied to the met" (โคนผูกเม็ด) or a khon on the diagonal central square, with the met a step behind the front. A khon that stands *ahead* of the pawns can be pushed and cut off.
4. **King safety is positional, not urgent.** There is no castling; the king is already behind the pawn wall. Moving the king one square ("ขุนวังนอก" — stepping the king out of the inner palace) is a committed decision that changes which plans are safe (Thai coaching warns that "aggressive khon" plans are unsound once the king has stepped out).
5. **Don't open the game on several fronts.** Makruk rewards moving as one cluster ("กระบวนหมาก"). Slow, mutually supporting formations beat scattered activity.
6. **Aim to stop the opponent from getting to rank 5.** The first expansion goal is to deny the opponent's pieces the advanced squares (rank 5), not to win a pawn in the first ten moves.

---

## 4. Middlegame — the plans

Thai theory describes "expanding the advantage" as: (1) restrict the opponent's squares and lanes (stop them reaching rank 5), (2) reduce the opponent's active pieces, (3) win material, (4) keep them uncomfortable and always reacting, (5) get your big pieces and pawn front into better positions. Your checklist every move:

**A. Advance a "high pawn" (เบี้ยสูง — a pawn on rank 5) in front of the right enemy piece.**
Its cramping value ranks: **in front of a khon > in front of a met > in front of the king > in front of a knight > in front of a rook/edge.** A high pawn in front of a khon can freeze that khon out of the game. The standard defensive answer is a knight or met attack on the pawn (แก้เบี้ยสูง — "fixing the high pawn"), or exchanging it off.

**B. Attack the clumsy khon.**
Because the khon cannot move sideways or straight back, it is the piece most easily trapped. Cut it off from its diagonals, force it to the rim, and it needs several tempos to return. This is the Makruk equivalent of "attack the bishop pair" — but much more concrete.

**C. Build the siege on one wing.**
Where you have more pawns and better-placed khon/met, push the pawn front, take space, then bring up the khon/met/knight cluster. The final attack is short-range: a group of met + khon + knight against a cramped king, with the rook entering once a file opens. There is no queen sacrifice; the "met sacrifice" (giving the met for well-placed enemy pawns to open a lane) is the recurring breakthrough motif.

**D. Rooks wake up late.**
Bring rooks to open files and to the 6th–7th rank; lateral checks are the classic way to harass and win pawns. Do not count on rook activity early.

**E. Trade only with the count in mind.**
Every exchange simplifies toward the endgame — but in Makruk simplification is not automatically good. Before you trade, ask: *after this, what can I mate with, and inside what limit?* (Section 5.) Simplifying into a bare-king position with too little mate force is a draw, not a win.

**F. Typical tactical motifs** (much narrower than chess):
- Knight forks (the main tactical weapon).
- Rook pins/skewers and lateral checks (the rook is the only piece that can pin).
- Khon traps: attack a khon from the side/behind where it cannot retreat.
- High-pawn cramp: a pawn on 5th blocks their development; the counter-attack on that pawn is the standard response.
- Back-rank / palace checks against a king that has not moved its defenders.

---

## 5. Endgame — the counting rules and how they drive play

Two rules turn the endgame into a pursuit game with a clock.

### Rule 1 — Board's Honor (no unpromoted pawns left)
When **no unpromoted pawns remain** on the board, the disadvantaged player may start counting up to **64 moves**. If mate has not happened by then, it is a draw. The counter may stop counting at any time; the count restarts if either side asks for it again. If the counting player checkmates while still counting, the result is a draw.

### Rule 2 — Pieces' Honor (one side reduced to a bare king, no unpromoted pawns)
The count restarts from **the number of pieces on the board including both kings**, with a limit set by the attacker's material (take the first line that applies):

| Attacker has | Limit |
|---|---|
| 2 rooks | 8 |
| 1 rook | 16 |
| 2 khons | 22 |
| 2 knights | 32 |
| 1 khon | 44 |
| 1 knight | 64 |
| only met / promoted pawns | 64 |

The stronger side must mate before the weaker side's count reaches the limit; otherwise it is a draw. The limit is fixed once triggered — capturing more material does not reset or shorten it. So the defender's best trick is sometimes **sacrificing the last piece on purpose** to reach the bare-king count.

Practical consequences:

- **Keep mating material.** A single knight or two knights alone cannot force mate (Thai sources: "with only king and two knights you cannot finish — you need something else, a promoted pawn or a khon"). The table gives you the *clock*, not a proof of a mate.
- **A rook is the surest converter** (16). Khon+promoted pawn, knight+promoted pawn, khon+khon and the rest all have standard techniques (การไล่) that you should learn as patterns: **drive the king to the edge (rook) or into a corner where your khon/promoted pawn "sits in the corner" (ถูกมุม), then deliver mate.**
- **As the stronger side,** simplify quickly and count before each trade. Every quiet move is a move off your clock.
- **As the weaker side,** trade pieces, aim for the bare-king count, and keep your king near the corner that your remaining piece does *not* control (the classic escape rule: the escapee wants the corner where the promoted pawn "is not in the corner").
- **Promote with a purpose.** A promoted pawn is both an extra met and a clock-stopper: the moment the last pawn promotes, the countdown phase can begin.

---

## 6. Chess concept → Makruk equivalent

| Chess idea | What it becomes in Makruk |
|---|---|
| Control the centre | Same, but "centre" means central **squares your short-range pieces can occupy** (khon on 4th–5th, knight centralised). |
| Develop pieces, king safety | Develop knights → khons/met with the pawn front → rook when files open. King safety is the pawn front + khon/met, and king moves are a real positional choice ("inner/outer palace"). |
| Weak pawns | Connected pawn front (เบี้ยคู่/เบี้ยผูก) vs isolated/doubled (เบี้ยลอย/เบี้ยซ้อน). The *advanced* enemy pawn on 5th (เบี้ยสูง) is the pawn that hurts most; blockade and attack it. |
| Piece activity | How many useful squares a piece has inside the formation. A khon or knight on the 4th–5th rank in the enemy camp is "active"; a khon on the rim is a liability. |
| Open files for rooks | Same, but only when you can contest them: rooks on open files/7th, lateral checks. |
| Promote a pawn | A 3-move sprint; promoted pawn = second met. Promotion also flips the counting rule. |
| Trade into a won endgame | Check the counting table first: with R + something vs bare king you have 16 minus (pieces on board) moves. |
| King activity in the endgame | Valid, but the king is also the target; the count makes tempo critical. |

---

## 7. Training priorities

1. Play the standard formation ม้าโยงขวา or ม้าเทียม until it is automatic; then learn the main replies (ม้าซ้าย, ม้ามังกร).
2. Drill the pawn-structure vocabulary: connected pair (เบี้ยคู่), chain (เบี้ยผูก), isolated (เบี้ยลอย), doubled (เบี้ยซ้อน), high pawn (เบี้ยสูง).
3. Learn the standard mates by heart before trusting your endgame: rook alone, khon + promoted pawn, knight + promoted pawn, two khons.
4. Every time you consider a trade, count: limit − pieces on board.
5. Use the puzzle/analysis tools in this repo to check your games against the engine's evaluation (`shared/makrukEval.ts`) — but read its numbers as Makruk values, not chess values.

---

## Sources

- Wikipedia, *Makruk* — rules, counting table, Thai terminology. https://en.wikipedia.org/wiki/Makruk
- AncientChess, *How to Play Thai Chess (Makruk)* — counting rules explained from the traditional brochure. https://ancientchess.com/page/play-makruk.htm
- PyChess, *Makruk variant guide* — piece roles, counting rules, strategy notes, "Makruk compared to an anticipated endgame" (Kramnik quote). https://www.pychess.org/variants/makruk
- René Gralla, *Kramnik plays Makruk Thai* — two annotated games (Kramnik–Gralla 2004, "The Great Blockade"), imported as validated PGNs in `docs/classic-games/`. https://www.chessvariants.com/oriental.dir/thaikramnik.html
- ChessSiam (Thai classical theory), *การเปิดเกมหมากรุก 2* — named opening formations and their evaluation. https://www.geocities.ws/chesssiam/D_Opening1.html
- หมากรุกไทย (makrukthai.blogspot.com), *โครงสร้างหน้าเบี้ยที่ดี* — good/bad pawn structures and the high-pawn value ranking. http://makrukthai.blogspot.com/p/blog-page_30.html
- หมากรุกไทย, *การได้เปรียบเสียเปรียบ* and *มองการได้เปรียบให้เป็น* — the Thai definition of advantage and how to expand it. http://makrukthai.blogspot.com/2014/01/blog-post_2.html , http://makrukthai.blogspot.com/2014/01/blog-post_7417.html
- หมากรุกไทย, *การไล่ด้วยเรือ*, *การไล่ด้วยม้า*, *เทคนิคการรุกจน* — endgame chase/mate techniques (drive the king to the edge/corner, the "in the corner" promoted-pawn rule). http://makrukthai.blogspot.com/p/blog-page_7353.html , http://makrukthai.blogspot.com/p/blog-page_1404.html , http://makrukthai.blogspot.com/p/blog-page_8134.html
- This repo's rules and evaluation: `shared/engine.ts` (initial setup, move generation), `shared/makrukRules.ts` (counting state), `shared/makrukEval.ts` (piece values).
