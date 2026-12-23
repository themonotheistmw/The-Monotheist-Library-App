import rawCatalog from './catalog.json';
import type { Book, LibraryCatalog } from '../types/library';

/**
 * Pure read-only catalog source for The Monotheist Library public reader.
 * To connect a separate private Admin app or cloud database later, replace
 * this loader with a remote JSON fetch or database query matching LibraryCatalog
 * — no reader UI components need to change.
 */
export const LIBRARY_CATALOG = rawCatalog as LibraryCatalog;

export function getCatalogBooks(): Book[] {
  return LIBRARY_CATALOG.books;
}

export function getInitialOfflineVolumeIds(books: Book[] = LIBRARY_CATALOG.books): string[] {
  const ids: string[] = [];
  for (const book of books) {
    for (const volume of book.volumes) {
      if (volume.downloadedOffline) ids.push(volume.id);
    }
  }
  return ids;
}
