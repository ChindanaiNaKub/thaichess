import type { CampArchetypeId, CampBoutOutcome } from '@shared/campMode';
import type { CampSpecializationId } from '@shared/campTraining';

export const SPECIALIZATION_NAME_KEY: Record<CampSpecializationId, string> = {
  opening: 'camp.specialization_opening_name',
  endgame: 'camp.specialization_endgame_name',
  tactics: 'camp.specialization_tactics_name',
};

export const SPECIALIZATION_DESC_KEY: Record<CampSpecializationId, string> = {
  opening: 'camp.specialization_opening_desc',
  endgame: 'camp.specialization_endgame_desc',
  tactics: 'camp.specialization_tactics_desc',
};

export const SPECIALIZATION_TRADEOFF_KEY: Record<CampSpecializationId, string> = {
  opening: 'camp.specialization_opening_tradeoff',
  endgame: 'camp.specialization_endgame_tradeoff',
  tactics: 'camp.specialization_tactics_tradeoff',
};

export const SPECIALIZATION_ACCENT: Record<CampSpecializationId, string> = {
  opening: 'border-primary/40 bg-primary/10 text-primary-light',
  endgame: 'border-accent/40 bg-accent/10 text-accent',
  tactics: 'border-danger/40 bg-danger/10 text-danger',
};

export const ARCHETYPE_NAME_KEY: Record<CampArchetypeId, string> = {
  mat: 'camp.archetype_mat_name',
  tae: 'camp.archetype_tae_name',
  khao: 'camp.archetype_khao_name',
  fimeu: 'camp.archetype_fimeu_name',
};

export const ARCHETYPE_TAGLINE_KEY: Record<CampArchetypeId, string> = {
  mat: 'camp.archetype_mat_tagline',
  tae: 'camp.archetype_tae_tagline',
  khao: 'camp.archetype_khao_tagline',
  fimeu: 'camp.archetype_fimeu_tagline',
};

export const ARCHETYPE_ACCENT: Record<CampArchetypeId, string> = {
  mat: 'bg-danger/15 text-danger border-danger/40',
  tae: 'bg-primary/15 text-primary-light border-primary/40',
  khao: 'bg-accent/15 text-accent border-accent/40',
  fimeu: 'bg-surface-hover text-text-bright border-border',
};

export function formatStyleValue(value: number): string {
  return value.toFixed(2);
}

export function campOutcomeLabelKey(outcome: CampBoutOutcome): string {
  if (outcome === 'win') return 'camp.bout_win';
  if (outcome === 'loss') return 'camp.bout_loss';
  return 'camp.bout_draw';
}

export function campOutcomeTone(outcome: CampBoutOutcome): string {
  if (outcome === 'win') return 'border-primary/40 bg-primary/10 text-primary-light';
  if (outcome === 'loss') return 'border-danger/40 bg-danger/10 text-danger';
  return 'border-border bg-surface text-text-dim';
}

export function formatRatingDelta(ratingBefore: number, ratingAfter: number): string {
  const delta = ratingAfter - ratingBefore;
  return `${delta >= 0 ? '+' : ''}${delta}`;
}
