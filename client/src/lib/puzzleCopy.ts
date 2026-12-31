type Translate = (key: string, vars?: Record<string, string | number>) => string;

const UUID_SUFFIX = /\s*\([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\)$/i;
const SHORT_ID_SUFFIX = /\s*\(([0-9a-f]{8,})\)$/i;

function sideLabel(side: string, t: Translate): string {
  return side.toLowerCase() === 'black' ? t('common.black') : t('common.white');
}

function stripPuzzleIds(text: string): string {
  return text.replace(UUID_SUFFIX, '').replace(SHORT_ID_SUFFIX, '').trim();
}

export function shouldTranslateGeneratedPuzzleCopy(t: Translate): boolean {
  return t('common.white') === 'ขาว';
}

export function translateGeneratedPuzzleText(text: string, t: Translate): string | null {
  if (!shouldTranslateGeneratedPuzzleCopy(t)) return null;

  const cleaned = stripPuzzleIds(text);

  const mateTitle = cleaned.match(/^Game-Blunder Mate in (\d+)$/i);
  if (mateTitle) {
    return t('puzzleCopy.game_blunder_mate', { n: mateTitle[1] });
  }

  if (/^Game-Blunder Promotion$/i.test(cleaned)) {
    return t('puzzleCopy.game_blunder_promotion');
  }

  if (/^Game-Blunder Tactic$/i.test(cleaned)) {
    return t('puzzleCopy.game_blunder_tactic');
  }

  const mateDesc = cleaned.match(/^(White|Black) to move\. Find the checkmate in (\d+)\.$/i);
  if (mateDesc) {
    return t('puzzleCopy.find_mate_in', { side: sideLabel(mateDesc[1], t), n: mateDesc[2] });
  }

  const promotionDesc = cleaned.match(/^(White|Black) to move\. Force the bia through to promotion\.$/i);
  if (promotionDesc) {
    return t('puzzleCopy.force_promotion', { side: sideLabel(promotionDesc[1], t) });
  }

  const tacticDesc = cleaned.match(/^(White|Black) to move\. Win a full piece with the only winning tactic\.$/i);
  if (tacticDesc) {
    return t('puzzleCopy.win_full_piece', { side: sideLabel(tacticDesc[1], t) });
  }

  const mateObjective = cleaned.match(/^(White|Black) to move\. Force checkmate in (\d+) with the only winning line\.$/i);
  if (mateObjective) {
    return t('puzzleCopy.force_mate_objective', { side: sideLabel(mateObjective[1], t), n: mateObjective[2] });
  }

  const promotionObjective = cleaned.match(/^(White|Black) to move\. Promote the bia with the only winning continuation\.$/i);
  if (promotionObjective) {
    return t('puzzleCopy.promote_objective', { side: sideLabel(promotionObjective[1], t) });
  }

  const tacticObjective = cleaned.match(/^(White|Black) to move\. Win a full piece with the only winning tactic in the position\.$/i);
  if (tacticObjective) {
    return t('puzzleCopy.win_piece_objective', { side: sideLabel(tacticObjective[1], t) });
  }

  const mateMotif = cleaned.match(/^Mined from a real game blunder: forced mate in (\d+)$/i);
  if (mateMotif) {
    return t('puzzleCopy.mined_mate', { n: mateMotif[1] });
  }

  if (/^Mined from a real game blunder: forced promotion$/i.test(cleaned)) {
    return t('puzzleCopy.mined_promotion');
  }

  if (/^Mined from a real game blunder: decisive material win$/i.test(cleaned)) {
    return t('puzzleCopy.mined_material');
  }

  const onlyMate = cleaned.match(/^(White|Black) to move\. (Deliver|Find) the only checkmate\.$/i);
  if (onlyMate) {
    return t('puzzleCopy.only_checkmate', { side: sideLabel(onlyMate[1], t) });
  }

  const finishMate = cleaned.match(/^(White|Black) to move\. Finish the attack with the only checkmate\.$/i);
  if (finishMate) {
    return t('puzzleCopy.finish_only_checkmate', { side: sideLabel(finishMate[1], t) });
  }

  const firstRankMate = cleaned.match(/^(White|Black) to move\. Finish with the mate on the first rank\.$/i);
  if (firstRankMate) {
    return t('puzzleCopy.first_rank_mate', { side: sideLabel(firstRankMate[1], t) });
  }

  const rookCutoff = cleaned.match(/^Checkmate (Black|White) with the rook cut-off\.$/i);
  if (rookCutoff) {
    return t('puzzleCopy.rook_cutoff_objective', { side: sideLabel(rookCutoff[1], t) });
  }

  const checkmateLine = cleaned.match(/^Checkmate (White|Black) in (\d+) moves? with the only forcing line\.$/i);
  if (checkmateLine) {
    const n = checkmateLine[2];
    return t(n === '1' ? 'puzzleCopy.checkmate_in_1_forcing_line' : 'puzzleCopy.checkmate_in_n_forcing_line', {
      side: sideLabel(checkmateLine[1], t),
      n,
    });
  }

  if (/^Derived from the canonical solution line\.$/i.test(cleaned)) {
    return t('puzzleCopy.derived_canonical');
  }

  const blunderMate = cleaned.match(/^The real game blunder ([a-h][1-8])-([a-h][1-8]) left a mating net\. The forcing line starting with ([a-h][1-8])-([a-h][1-8]) checkmates (White|Black)\.$/i);
  if (blunderMate) {
    return t('puzzleCopy.real_blunder_mating_net', {
      blunder: `${blunderMate[1]}-${blunderMate[2]}`,
      line: `${blunderMate[3]}-${blunderMate[4]}`,
      side: sideLabel(blunderMate[5], t),
    });
  }

  const blunderTactic = cleaned.match(/^The real game blunder ([a-h][1-8])-([a-h][1-8]) left a decisive tactic\. The line starting with ([a-h][1-8])-([a-h][1-8]) wins material for (White|Black)\.$/i);
  if (blunderTactic) {
    return t('puzzleCopy.real_blunder_decisive_tactic', {
      blunder: `${blunderTactic[1]}-${blunderTactic[2]}`,
      line: `${blunderTactic[3]}-${blunderTactic[4]}`,
      side: sideLabel(blunderTactic[5], t),
    });
  }

  const blunderPromotion = cleaned.match(/^After the real game blunder ([a-h][1-8])-([a-h][1-8]), the line starting with ([a-h][1-8])-([a-h][1-8]) clears the promotion path for the bia\.$/i);
  if (blunderPromotion) {
    return t('puzzleCopy.real_blunder_promotion_path', {
      blunder: `${blunderPromotion[1]}-${blunderPromotion[2]}`,
      line: `${blunderPromotion[3]}-${blunderPromotion[4]}`,
    });
  }

  return null;
}
