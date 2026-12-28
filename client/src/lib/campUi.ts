import type { CampArchetypeId } from '@shared/campMode';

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
