import { SEO_PUZZLES, findSeoPuzzleById, getSeoPuzzlePaths, isIndexableSeoPuzzle } from './seoPuzzleManifest';
import type { SeoPuzzleSource } from './seo';

export const seoPuzzleSource: SeoPuzzleSource = {
  entries: SEO_PUZZLES,
  findById: findSeoPuzzleById,
  isIndexable: isIndexableSeoPuzzle,
  paths: getSeoPuzzlePaths,
};
