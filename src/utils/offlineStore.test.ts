import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Volume } from '../types/library';
import {
  computeCachedVolumesBytes,
  migrateReaderRecord,
  STORE_SCHEMA_VERSION,
  type PersistedReaderRecord,
} from './offlineStore';

const DEFAULTS: Omit<PersistedReaderRecord, 'schemaVersion' | 'updatedAt'> = {
  bookmarks: [],
  highlights: [],
  notes: [],
  lastRead: null,
  progressByBook: {},
  progressByChapter: {},
  offlineVolumeIds: ['vol-default-1'],
};

test('migrateReaderRecord returns clean v2 defaults for invalid input', () => {
  const result = migrateReaderRecord(null, DEFAULTS);
  assert.equal(result.schemaVersion, STORE_SCHEMA_VERSION);
  assert.deepEqual(result.offlineVolumeIds, ['vol-default-1']);
  assert.deepEqual(result.progressByBook, {});
  assert.equal(result.lastRead, null);
});

test('migrateReaderRecord upgrades legacy v1 record with books & lastRead into progressByBook', () => {
  const legacyV1 = {
    bookmarks: [
      {
        id: 'bm-1',
        bookId: 'book-1',
        volumeId: 'vol-1',
        chapterId: 'ch-1',
        paragraphId: 'p-1',
        language: 'ar',
        snippet: 'الرَّحْمَةُ',
        createdAt: '2026-01-01T00:00:00.000Z',
      },
    ],
    notes: [
      {
        id: 'note-1',
        bookId: 'book-1',
        volumeId: 'vol-1',
        chapterId: 'ch-1',
        paragraphId: 'p-1',
        language: 'en',
        quote: 'Mercy',
        note: 'Key reflection',
        createdAt: '2026-01-01T00:00:00.000Z',
      },
    ],
    lastRead: {
      bookId: 'book-1',
      volumeId: 'vol-1',
      chapterId: 'ch-2',
      paragraphIndex: 4,
      percent: 62,
      language: 'en',
      updatedAt: '2026-02-01T00:00:00.000Z',
    },
    progressByChapter: { 'ch-2': 62 },
    books: [
      {
        volumes: [
          { id: 'vol-1', downloadedOffline: true },
          { id: 'vol-2', downloadedOffline: false },
          { id: 'vol-3', downloadedOffline: true },
        ],
      },
    ],
  };

  const migrated = migrateReaderRecord(legacyV1, DEFAULTS);
  assert.equal(migrated.schemaVersion, STORE_SCHEMA_VERSION);
  assert.equal(migrated.bookmarks.length, 1);
  assert.equal(migrated.notes.length, 1);
  assert.deepEqual(migrated.offlineVolumeIds, ['vol-1', 'vol-3']);
  assert.equal(migrated.progressByBook['book-1']?.paragraphIndex, 4);
  assert.equal(migrated.progressByBook['book-1']?.chapterId, 'ch-2');
  assert.equal(migrated.progressByChapter['ch-2'], 62);
});

test('migrateReaderRecord preserves existing per-book progress entries', () => {
  const v2Input = {
    schemaVersion: 2,
    progressByBook: {
      'book-a': {
        bookId: 'book-a',
        volumeId: 'vol-a',
        chapterId: 'ch-a',
        paragraphIndex: 3,
        percent: 50,
        language: 'en',
        updatedAt: '2026-03-01T00:00:00.000Z',
      },
    },
    lastRead: {
      bookId: 'book-a',
      volumeId: 'vol-a',
      chapterId: 'ch-a',
      paragraphIndex: 1,
      percent: 20,
      language: 'en',
      updatedAt: '2026-02-01T00:00:00.000Z',
    },
    offlineVolumeIds: ['vol-a'],
  };

  const migrated = migrateReaderRecord(v2Input, DEFAULTS);
  assert.equal(migrated.progressByBook['book-a']?.paragraphIndex, 3);
  assert.deepEqual(migrated.offlineVolumeIds, ['vol-a']);
});

test('computeCachedVolumesBytes counts UTF-8 size across multilingual volumes', () => {
  const sampleVolumes: Volume[] = [
    {
      id: 'vol-ar',
      bookId: 'book-1',
      number: 1,
      title: 'المجلد الأول',
      language: 'ar',
      sizeLabel: '1 KB',
      downloadedOffline: true,
      chapters: [
        {
          id: 'ch-1',
          number: 1,
          title: 'الفاتحة',
          estimatedMinutes: 3,
          blocks: [{ id: 'p-1', type: 'verse', text: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ' }],
          footnotes: [],
        },
      ],
    },
    {
      id: 'vol-en',
      bookId: 'book-1',
      number: 1,
      title: 'Volume 1',
      language: 'en',
      sizeLabel: '1 KB',
      downloadedOffline: true,
      chapters: [],
    },
  ];

  const singleSize = computeCachedVolumesBytes([sampleVolumes[0]]);
  const totalSize = computeCachedVolumesBytes(sampleVolumes);
  assert.ok(singleSize > 100);
  assert.ok(totalSize > singleSize);
  assert.equal(computeCachedVolumesBytes([]), 0);
});


test('migrateReaderRecord removes only the former starter annotations and progress', () => {
  const seeded = {
    bookmarks: [
      { id: 'bm-seed-1', bookId: 'book-demo' },
      { id: 'bm-1700000000000', bookId: 'book-user' },
    ],
    highlights: [{ id: 'hl-seed-1' }, { id: 'hl-1700000000001' }],
    notes: [{ id: 'note-seed-1' }, { id: 'note-1700000000002' }],
    lastRead: {
      bookId: 'book-al-mizan',
      volumeId: 'vol-mizan-en-1',
      chapterId: 'ch-fatiha-1',
      paragraphIndex: 2,
      percent: 42,
      language: 'en',
      updatedAt: '2026-12-23T11:20:00.000Z',
    },
    progressByBook: {
      'book-al-mizan': {
        bookId: 'book-al-mizan',
        volumeId: 'vol-mizan-en-1',
        chapterId: 'ch-fatiha-1',
        paragraphIndex: 2,
        percent: 42,
        language: 'en',
        updatedAt: '2026-12-23T11:20:00.000Z',
      },
    },
    progressByChapter: {
      'ch-fatiha-1': 42,
      'ch-fatiha-ar-1': 65,
      'ch-nahj-en-1': 18,
      'ch-user': 37,
    },
  };

  const migrated = migrateReaderRecord(seeded, DEFAULTS);
  assert.deepEqual(migrated.bookmarks.map((item) => item.id), ['bm-1700000000000']);
  assert.deepEqual(migrated.highlights.map((item) => item.id), ['hl-1700000000001']);
  assert.deepEqual(migrated.notes.map((item) => item.id), ['note-1700000000002']);
  assert.equal(migrated.lastRead, null);
  assert.deepEqual(migrated.progressByBook, {});
  assert.deepEqual(migrated.progressByChapter, { 'ch-user': 37 });
});
