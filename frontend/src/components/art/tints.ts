import type { ProjectArtKind } from '@/types/content';

const tints: Record<ProjectArtKind, string> = {
  intersection: 'tint-blue',
  modules: 'tint-teal',
  river: 'tint-indigo',
  market: 'tint-amber',
  chat: 'tint-blue',
  fidel: 'tint-indigo',
  transit: 'tint-teal',
  tokens: 'tint-indigo',
  board: 'tint-slate',
  match: 'tint-slate',
};

/** The background tint for a project, shared by its illustration and its device frames. */
export const tintOf = (kind: ProjectArtKind) => tints[kind] ?? 'tint-blue';
