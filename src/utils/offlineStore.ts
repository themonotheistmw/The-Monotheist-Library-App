import type {
  BookmarkItem,
  HighlightItem,
  LibraryState,
  ReaderSettings,
  ReadingProgress,
  StudyNoteItem,
  Volume,
} from '../types/library';
import { computeUtf8Bytes } from './arabicSearch';

export const STORE_SCHEMA_VERSION = 2;
export const PREFS_STORAGE_KEY = 'monotheist_library_prefs_v2';
const LEGACY_V2_KEY = 'monotheist_library_reader_v2';
const LEGACY_V1_KEY = 'monotheist_library_state_v1';
const DB_NAME = 'monotheist_library_db';
const DB_VERSION = 1;
const STORE_META = 'meta';
const STORE_VOLUMES = 'offline_volumes';

export interface PersistedReaderRecord {
  schemaVersion: number;
  bookmarks: BookmarkItem[];
  highlights: HighlightItem[];
  notes: StudyNoteItem[];
  lastRead: ReadingProgress | null;
  progressByBook: Record<string, ReadingProgress>;
  progressByChapter: Record<string, number>;
  offlineVolumeIds: string[];
  updatedAt: string;
}

// Graceful in-memory fallback when IndexedDB is unavailable or restricted (e.g. private mode / Node tests)
let memoryRecord: PersistedReaderRecord | null = null;
const memoryVolumes = new Map<string, Volume>();

export function savePrefsToLocalStorage(settings: ReaderSettings): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota / privacy restrictions
  }
}

function validateReaderSettings(
  value: unknown,
  fallback: ReaderSettings
): ReaderSettings {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return fallback;
  const candidate = value as Partial<ReaderSettings>;
  const fontSize = Number(candidate.fontSizePx);
  const lineHeight = Number(candidate.urduLineHeight);
  return {
    theme:
      candidate.theme === 'day' || candidate.theme === 'sepia' || candidate.theme === 'night'
        ? candidate.theme
        : fallback.theme,
    fontSizePx: Number.isFinite(fontSize)
      ? Math.min(28, Math.max(15, fontSize))
      : fallback.fontSizePx,
    urduLineHeight: Number.isFinite(lineHeight)
      ? Math.min(3, Math.max(1.9, lineHeight))
      : fallback.urduLineHeight,
    smartSearchEnabled:
      typeof candidate.smartSearchEnabled === 'boolean'
        ? candidate.smartSearchEnabled
        : fallback.smartSearchEnabled,
  };
}

export function loadPrefsFromLocalStorage(fallback: ReaderSettings): ReaderSettings {
  try {
    if (typeof localStorage === 'undefined') return fallback;
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (raw) return validateReaderSettings(JSON.parse(raw), fallback);

    // Check legacy keys for saved reader theme/font preferences.
    const legacy = localStorage.getItem(LEGACY_V2_KEY) ?? localStorage.getItem(LEGACY_V1_KEY);
    if (legacy) {
      const parsed = JSON.parse(legacy) as { settings?: unknown };
      if (parsed.settings) return validateReaderSettings(parsed.settings, fallback);
    }
  } catch {
    // Ignore malformed or unavailable storage and retain safe defaults.
  }
  return fallback;
}

/**
 * Pure schema migration helper so v1/v2 records upgrade safely without
 * losing reader bookmarks, highlights, study notes, or progress.
 */
export function migrateReaderRecord(
  raw: unknown,
  defaults: Omit<PersistedReaderRecord, 'schemaVersion' | 'updatedAt'>
): PersistedReaderRecord {
  if (!raw || typeof raw !== 'object') {
    return {
      schemaVersion: STORE_SCHEMA_VERSION,
      ...defaults,
      updatedAt: new Date().toISOString(),
    };
  }

  const input = raw as Partial<PersistedReaderRecord> & {
    books?: Array<{ volumes?: Array<{ id: string; downloadedOffline?: boolean }> }>;
  };

  // Remove only the fixed demo records shipped by the earlier starter state.
  // User-created records use timestamp-based IDs and are preserved.
  const isUserRecord = (item: unknown): boolean =>
    Boolean(item && typeof item === 'object' && !String((item as { id?: unknown }).id ?? '').includes('-seed-'));
  const bookmarks = Array.isArray(input.bookmarks) ? input.bookmarks.filter(isUserRecord) : defaults.bookmarks;
  const highlights = Array.isArray(input.highlights) ? input.highlights.filter(isUserRecord) : defaults.highlights;
  const notes = Array.isArray(input.notes) ? input.notes.filter(isUserRecord) : defaults.notes;

  const seededProgressTimestamp = '2026-12-23T11:20:00.000Z';
  const lastRead =
    input.lastRead && input.lastRead.updatedAt !== seededProgressTimestamp
      ? input.lastRead
      : defaults.lastRead;
  const progressByBook: Record<string, ReadingProgress> = { ...(defaults.progressByBook ?? {}) };
  if (input.progressByBook && typeof input.progressByBook === 'object' && !Array.isArray(input.progressByBook)) {
    for (const [bookId, progress] of Object.entries(input.progressByBook)) {
      if (progress && progress.updatedAt !== seededProgressTimestamp) {
        progressByBook[bookId] = progress;
      }
    }
  }

  // Backfill per-book progress from legacy single lastRead when upgrading from v1.
  if (lastRead && lastRead.bookId && !progressByBook[lastRead.bookId]) {
    progressByBook[lastRead.bookId] = lastRead;
  }

  let offlineVolumeIds = Array.isArray(input.offlineVolumeIds)
    ? input.offlineVolumeIds.filter((id): id is string => typeof id === 'string')
    : undefined;

  if (!offlineVolumeIds && Array.isArray(input.books)) {
    offlineVolumeIds = input.books.flatMap((b) =>
      (b.volumes ?? []).filter((v) => v.downloadedOffline).map((v) => v.id)
    );
  }

  return {
    schemaVersion: STORE_SCHEMA_VERSION,
    bookmarks,
    highlights,
    notes,
    lastRead,
    progressByBook,
    progressByChapter:
      input.progressByChapter && typeof input.progressByChapter === 'object' && !Array.isArray(input.progressByChapter)
        ? Object.fromEntries(
            Object.entries(input.progressByChapter).filter(([chapterId, value]) => {
              if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 100) return false;
              const seededValues: Record<string, number> = {
                'ch-fatiha-1': 42,
                'ch-fatiha-ar-1': 65,
                'ch-nahj-en-1': 18,
              };
              return seededValues[chapterId] !== value;
            })
          )
        : defaults.progressByChapter,
    offlineVolumeIds: offlineVolumeIds ?? defaults.offlineVolumeIds,
    updatedAt: typeof input.updatedAt === 'string' ? input.updatedAt : new Date().toISOString(),
  };
}

export function extractReaderRecord(state: LibraryState): PersistedReaderRecord {
  const offlineVolumeIds = state.books.flatMap((book) =>
    book.volumes.filter((v) => v.downloadedOffline).map((v) => v.id)
  );
  return {
    schemaVersion: STORE_SCHEMA_VERSION,
    bookmarks: state.bookmarks,
    highlights: state.highlights,
    notes: state.notes,
    lastRead: state.lastRead,
    progressByBook: state.progressByBook,
    progressByChapter: state.progressByChapter,
    offlineVolumeIds,
    updatedAt: new Date().toISOString(),
  };
}

export function computeCachedVolumesBytes(volumes: Iterable<Volume>): number {
  let total = 0;
  for (const vol of volumes) {
    total += computeUtf8Bytes(vol);
  }
  return total;
}

function openLibraryDb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    try {
      if (typeof indexedDB === 'undefined') {
        resolve(null);
        return;
      }
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_META)) {
          db.createObjectStore(STORE_META);
        }
        if (!db.objectStoreNames.contains(STORE_VOLUMES)) {
          db.createObjectStore(STORE_VOLUMES, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function loadReaderRecordFromDb(
  defaults: Omit<PersistedReaderRecord, 'schemaVersion' | 'updatedAt'>
): Promise<{ record: PersistedReaderRecord; cachedBytes: number; usingIndexedDb: boolean }> {
  const db = await openLibraryDb();
  if (!db) {
    if (memoryRecord) {
      return {
        record: memoryRecord,
        cachedBytes: computeCachedVolumesBytes(memoryVolumes.values()),
        usingIndexedDb: false,
      };
    }
    const legacy = readLegacyLocalStorage();
    const migrated = migrateReaderRecord(legacy, defaults);
    memoryRecord = migrated;
    return { record: migrated, cachedBytes: 0, usingIndexedDb: false };
  }

  return new Promise((resolve) => {
    try {
      const tx = db.transaction([STORE_META, STORE_VOLUMES], 'readonly');
      const metaReq = tx.objectStore(STORE_META).get('reader');
      const volReq = tx.objectStore(STORE_VOLUMES).getAll();

      tx.oncomplete = () => {
        const storedMeta = metaReq.result;
        const storedVolumes = Array.isArray(volReq.result) ? (volReq.result as Volume[]) : [];
        db.close();

        if (storedMeta) {
          const migrated = migrateReaderRecord(storedMeta, defaults);
          resolve({
            record: migrated,
            cachedBytes: computeCachedVolumesBytes(storedVolumes),
            usingIndexedDb: true,
          });
          return;
        }

        // One-time seamless migration from legacy localStorage
        const legacy = readLegacyLocalStorage();
        const migrated = migrateReaderRecord(legacy, defaults);
        resolve({
          record: migrated,
          cachedBytes: computeCachedVolumesBytes(storedVolumes),
          usingIndexedDb: true,
        });
      };

      tx.onerror = () => {
        db.close();
        const migrated = migrateReaderRecord(readLegacyLocalStorage(), defaults);
        resolve({ record: migrated, cachedBytes: 0, usingIndexedDb: false });
      };
    } catch {
      db.close();
      const migrated = migrateReaderRecord(readLegacyLocalStorage(), defaults);
      resolve({ record: migrated, cachedBytes: 0, usingIndexedDb: false });
    }
  });
}

function readLegacyLocalStorage(): unknown {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(LEGACY_V2_KEY) ?? localStorage.getItem(LEGACY_V1_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export async function saveReaderRecordToDb(record: PersistedReaderRecord): Promise<void> {
  memoryRecord = record;
  const db = await openLibraryDb();
  if (!db) return;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_META, 'readwrite');
      tx.objectStore(STORE_META).put(record, 'reader');
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

export async function syncOfflineVolumesInDb(offlineVolumes: Volume[]): Promise<number> {
  memoryVolumes.clear();
  for (const vol of offlineVolumes) memoryVolumes.set(vol.id, vol);
  const byteSize = computeCachedVolumesBytes(offlineVolumes);

  const db = await openLibraryDb();
  if (!db) return byteSize;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_VOLUMES, 'readwrite');
      const store = tx.objectStore(STORE_VOLUMES);
      store.clear();
      for (const vol of offlineVolumes) {
        store.put(vol);
      }
      tx.oncomplete = () => {
        db.close();
        resolve(byteSize);
      };
      tx.onerror = () => {
        db.close();
        resolve(byteSize);
      };
    } catch {
      db.close();
      resolve(byteSize);
    }
  });
}

export async function clearReaderDb(): Promise<void> {
  memoryRecord = null;
  memoryVolumes.clear();
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(PREFS_STORAGE_KEY);
      localStorage.removeItem(LEGACY_V2_KEY);
      localStorage.removeItem(LEGACY_V1_KEY);
    }
  } catch {
    // Ignore restricted storage
  }
  const db = await openLibraryDb();
  if (!db) return;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction([STORE_META, STORE_VOLUMES], 'readwrite');
      tx.objectStore(STORE_META).clear();
      tx.objectStore(STORE_VOLUMES).clear();
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}
