# Classic Makruk games

Annotated PGNs adapted (paraphrased, not copied) from Dr. René Gralla's article
*Kramnik plays Makruk Thai* on The Chess Variant Pages:
https://www.chessvariants.com/oriental.dir/thaikramnik.html

| File | Contents |
| --- | --- |
| `kramnik-gralla-2004.pgn` | Kramnik–Gralla, Bonn 2004: opening fragment plus the critical position (with the `1...Sh4!` defence as a variation). |
| `great-blockade-2004.pgn` | Mendel–Gralla, Hamburg 2004: "The Great Blockade" in full, ending in total paralysis. |

Both files are checked against the Makruk rule engine by
`server/src/test/classicGames.test.ts`, which imports them through
`parseStudyPgn`. Ambiguous pawn captures and knight moves use coordinate
(UCI) notation (for example `h3g4`) so the parser resolves the intended piece.

## Publishing as studies

1. Open `/studies` and create a study (for example *Classic Makruk: Kramnik
   plays Makruk*).
2. Add a chapter and paste the PGN from one file — each PGN game becomes one
   chapter with its comments and variations.
3. Keep the study public.

## Credits

Games and commentary: Dr. René Gralla, Hamburg, 2004 (webpage January 2005).
The article is copyrighted; keep annotations paraphrased and credit the
source.
