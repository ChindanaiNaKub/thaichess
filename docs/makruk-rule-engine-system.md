# Makruk Rule Engine System

This document converts the Gameindy Makruk manuals into product and engine structure. It does not copy the manual text. It extracts the rule system and turns it into code-oriented architecture.

Authoritative references:

- [กติกาการแข่งขันหมากรุกไทย สมาคมกีฬากีฬาไทยแห่งประเทศไทย ในพระบรมราชูปถัมภ์ พ.ศ. ๒๕๖๙](https://thaisports.org/wp-content/uploads/2026/10/%E0%B8%81%E0%B8%95%E0%B8%B4%E0%B8%81%E0%B8%B2%E0%B8%AB%E0%B8%A1%E0%B8%B2%E0%B8%81%E0%B8%A3%E0%B8%B8%E0%B8%81%E0%B9%84%E0%B8%97%E0%B8%A2_2569-final_A1.pdf) (current edition, announced 28 July 2569)
- [Basics of playing Thai chess](https://makruk.gameindy.com/manual/lets-get-to-know-basics-of-playing-thai-chess)
- [Difference between Sak Kradan and Sak Mak](https://makruk.gameindy.com/manual/what-is-the-difference-between-counting-sak-kradan-and-sak-mak)
- [Draw rules in Thai chess](https://makruk.gameindy.com/manual/what-are-the-rules-for-drawing-in-thai-chess)
- [Winning and losing decisions in Thai chess competitions](https://makruk.gameindy.com/manual/winning-and-losing-decisions-in-thai-chess-competitions-what-are-they)

## Rule Engine Structure

Shared rule source:

- [makrukRules.ts](../shared/makrukRules.ts)

Responsibilities:

- define piece movement facts and rule references
- expose authoritative counting helpers
- expose Makruk timeout-material evaluation
- keep rule logic reusable across engine, puzzles, and lessons

Engine integration:

- [engine.ts](../shared/engine.ts)

Makruk-native behaviors now centered in the engine (กติกา ๒๕๖๙ ข้อ ก ๕.๑–๕.๓):

- counting starts automatically as soon as no unpromoted pawns remain: board honor when both sides still have pieces besides the Khun, pieces honor when one side is a bare Khun
- counting continues through captures: it never restarts, and the pieces-honor limit is fixed when it begins
- board honor switches to pieces honor when one side is reduced to a bare Khun before the count completes
- counting is mandatory: there is no manual start or stop, so the count cannot be reset mid-game
- competition rule ข ๔.๒: with under five minutes on the clock and a Bia formation that cannot move, the player to move may request the 64-move board-honor count
- threefold repetition of the same position (board + side to move) is an automatic draw (ก ๔.๕), including รุกล้อ
- `Sak Mak` limits follow the Gameindy table:
  - 2 Rua: 8
  - 1 Rua: 16
  - 2 Khon: 22
  - 2 Ma: 32
  - 1 Khon: 44
  - 1 Ma, Met, or any number of Bia Ngai: 64
- immediate `Sak Mak` draw is detected when the starting count is already beyond the limit
- timeout resolution checks the winning material list of ข้อ ข ๑.๓: Khun + Ma/Khon + Met or Bia, Khun + Rua, or Khun + 3 Bia that can still promote

## Puzzle System Design

Shared design module:

- [makrukRulePuzzles.ts](../shared/makrukRulePuzzles.ts)

System shape:

- board position
- side to move
- counting context
- goal type
- expected action
- rule-native evaluation

Supported puzzle goals:

- force mate
- win before the count expires
- hold a draw
- evaluate a counting outcome
- choose the correct counting action

This lets the product support unique Makruk puzzles such as:

- immediate `Sak Mak` draw recognition
- choosing `Sak Kradan` instead of a move
- finishing before the count closes

Example puzzle:

- `sak-mak-immediate-draw` in [makrukRulePuzzles.ts](../shared/makrukRulePuzzles.ts)
- lesson-style answer: draw immediately, because the start count is already beyond the two-Rua `Sak Mak` limit

## Lesson Structure

Client lesson module:

- [makrukRuleLessons.ts](../client/src/lib/makrukRuleLessons.ts)

Lesson pattern:

- coach explains one rule
- board shows one rule state
- learner answers one decision question or plays one move
- feedback explains the Makruk rule behind the answer

Tracks:

- movement and results
- counting decisions

Example lesson:

- `when-sak-mak-starts` in [makrukRuleLessons.ts](../client/src/lib/makrukRuleLessons.ts)

It teaches:

- `Sak Mak` is automatic
- it needs no unpromoted pawns
- it needs one side to be bare king
- the entry position itself can already be a draw

## Notes

- I kept the system centered on counting instead of western defaults like the 50-move rule.
- `รุกล้อ` / threefold repetition is now enforced by the engine: each game state carries the position keys it has visited, and a third occurrence of the same board with the same side to move ends the game as `threefold_repetition`. The search does not track repetition, so it evaluates counting draws but not repetition draws.
- The timeout clause `ขุน + เบี้ย ๓ ตัว และต้องมีอย่างน้อย ๑ ตัวที่เมื่อหงายแล้ว จะต้องเดินไม่ตรงช่องเดียวกันกับเบี้ยอีก ๒ ตัวที่เหลือ` is not formalized by the association. Code reads it as the formation not being dead: three unpromoted Bia where at least one can still advance.
- The special count of ข้อ ข ๔.๒ is gated on the side to move being under five minutes with no legal Bia move available, which is how the rules describe a frozen position.
