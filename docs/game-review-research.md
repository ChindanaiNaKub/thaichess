# Game Review research and ThaiChess adaptation

## Goal

Give players a satisfying after-game review in ThaiChess: something that answers
"how did I play?" in one glance, then helps them understand the one or two
moments that decided the game.

The experience is inspired by established review products, but uses ThaiChess's
own cloth-and-Bia visual system and explains positions in Makruk language.

## What established review products do well

### 1. Win probability is more useful than raw centipawns

Lichess converts centipawn evaluation to win percentage before judging a move:

```
Win% = 50 + 50 * (2 / (1 + exp(-0.00368208 * centipawns)) - 1)
```

Move accuracy is then derived from the drop in win percentage. This makes a
300-centipawn loss mean much more in a balanced position than when one side is
already completely winning. ThaiChess already uses this model in
`shared/analysis.ts` and `shared/botCalibration.ts`.

Chess.com's current Classification V2 also uses an Expected Points model based
on win chances, with rating-aware adjustments. Its published base bands are:
Best 0.00, Excellent up to 0.02, Good up to 0.05, Inaccuracy up to 0.10,
Mistake up to 0.20, and Blunder above 0.20 expected points lost.

**ThaiChess choice:** keep the existing win-probability accuracy model so the
review agrees with the existing analysis page, bot calibration, and share card.
Do not introduce a second accuracy number.

### 2. Special labels need a human story, not just lower accuracy

Chess.com treats Great as a critical turning point (for example, turning an
equal position into a winning one or finding the only good move) and Brilliant
as a best or nearly best move with a special idea, such as a sound piece
sacrifice. A Miss is when a player fails to punish an opponent's mistake and
lets a winning chance slip. These labels are not merely stricter accuracy
thresholds.

**ThaiChess choice:**

| Label | Shared rule in `shared/analysis.ts` |
| --- | --- |
| Brilliant | Existing unique quiet sacrifice that stays winning while being the only winning continuation |
| Great | Exact best move that turns a non-winning position (≤ 55% win chance) into a clearly winning one (≥ 75%, swing ≥ 20 points) |
| Best | Exact match with the engine's top move |
| Excellent / Good | High move accuracy, with no special context |
| Inaccuracy / Mistake / Blunder | Increasing loss of move accuracy, as before |
| Miss | Not the top move; the best continuation held at least 70% win chance but the played move left at most 55% and lost at least 15 points |

The same `refineMoveClassification` helper is used by local, browser, and
server analysis so the review does not change depending on where it ran.

### 3. The summary is the hook; the walkthrough is the lesson

Chess.com's review puts the headline information up front: accuracy, game graph,
and classification counts. Its revised coach also surfaces a short story and
makes it easy to jump back to the key moment. A common UX criticism of
review screens is excessive eye movement between separated panels; keeping the
story, graph, and move list in one rail keeps the context together.

**ThaiChess choice:** the post-game Game Review opens directly to a compact
report in the existing side rail:

1. **Coach card** — a plain-language summary of the game's defining moment.
2. **Accuracy duel** — two player cards using the existing accuracy engine.
3. **Momentum graph** — win probability over time; tapping jumps to a position.
4. **Key moments** — up to three turning points with classification and swing.
5. **Move quality** — only qualities that actually occurred, with counts per side.
6. **Walkthrough** — selecting a move turns the coach card into a move-specific
   explanation; the existing "Enter Analysis" action still opens the full
   variation sandbox.

### 4. Visual inspiration without copying

The reference uses a familiar six-row icon table, bright saturated badges, and
Western chess-piece imagery. ThaiChess should not clone that look.

**ThaiChess choice — “The Royal Ledger”:**

- Treat the report as a page from a hand-bound Makruk ledger, not a stack of
  SaaS cards: cloth-dark felt, gold hairlines, lotus dividers, and kanok corner
  flourishes frame the content.
- Use the existing traditional Makruk piece art as a brass-toned watermark and
  the coach's seal, so the artwork belongs to this product rather than a stock
  dashboard icon set.
- Player identities use twelve-petal crests with woven monograms instead of
  generic avatar circles.
- Move qualities are presented as physical-looking seals in an illuminated
  ledger grid, with a two-thread quality bar for White and Black.
- The momentum graph is a smooth luminous tide with diamond markers at key
  moments; the warm-over-cool split (White above, Black below) is our own
  reading, not the reference product's graph styling.
- Bilingual copy is written as an encouraging Kru (teacher), not as a judgment
  of the player's intelligence or rating.

## Deliberate limits

- The review is not a rating estimate. Accuracy measures closeness to engine
  choices, not playing strength.
- Great and Miss are heuristics based on the single best continuation returned
  by review analysis. There is no multi-PV "only move" check in this pass.
- Book/opening classification is intentionally left to the full Analysis page,
  which owns openings and the move tree.
- The fast post-game review can differ from a deeper analysis run. The engine
  metadata and provisional-review messaging are surfaced in the existing
  engine section.

## Sources

- Chess.com Help Center, "How are moves classified? What is a 'blunder' or
  'brilliant,' etc.?" — Expected Points bands and special labels:
  <https://support.chess.com/en/articles/8572705-how-are-moves-classified-what-is-a-blunder-or-brilliant-etc>
- Chess.com Help Center, "How does Game Review work?" — highlights, accuracy,
  move classifications, fast-vs-full review:
  <https://support.chess.com/en/articles/8584089-how-does-game-review-work>
- Lichess, "Accuracy" — win-percentage formula and accuracy derivation:
  <https://lichess.org/page/accuracy>
- Lichess source, `AccuracyPercent.scala`:
  <https://github.com/lichess-org/lila/blob/master/modules/analyse/src/main/AccuracyPercent.scala>
- Greg Gunn, "Game Review" UX case study — fun, encouragement, and key-moment
  guidance as product goals:
  <https://www.ggunn.com/work/chesscom-game-review/>
- Chess.com, "Game Review Now Even More Fun And Helpful With Updated Design" —
  summary-first layout and coach placement:
  <https://www.chess.com/news/view/game-review-design-update>
