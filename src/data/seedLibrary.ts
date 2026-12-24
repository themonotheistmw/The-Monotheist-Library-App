import { getCatalogBooks } from './catalog';
import type { LibraryState } from '../types/library';

export const SEED_LIBRARY_STATE: LibraryState = {
  schemaVersion: 2,
  settings: {
    theme: 'day',
    fontSizePx: 19,
    urduLineHeight: 2.35,
    smartSearchEnabled: true,
  },
  // Personal reading data is intentionally empty for every new installation.
  lastRead: null,
  progressByBook: {},
  progressByChapter: {},
  bookmarks: [],
  highlights: [],
  notes: [],
  books: getCatalogBooks(),
};
