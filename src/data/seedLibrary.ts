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
  },
  bookmarks: [
    {
      id: 'bm-seed-1',
      bookId: 'book-al-mizan',
      volumeId: 'vol-mizan-ar-1',
      chapterId: 'ch-fatiha-ar-1',
      paragraphId: 'p-ar-2',
      language: 'ar',
      snippet: 'الرَّحْمَةُ فِي اللُّغَةِ تَأَثُّرُ الْقَلْبِ عِنْدَ مُشَاهَدَةِ مَنْ يُرْجَى لَهُ الْخَيْرُ، وَإِذَا نُسِبَتْ إِلَى اللَّهِ تَعَالَى فَهِيَ إِرَادَةُ الْإِحْسَانِ.',
      createdAt: '2026-12-21T09:15:00.000Z',
    },
    {
      id: 'bm-seed-2',
      bookId: 'book-ihya',
      volumeId: 'vol-ihya-en-1',
      chapterId: 'ch-ihya-en-1',
      paragraphId: 'p-ihya-1',
      language: 'en',
      snippet: 'Knowledge that illuminates the heart differs from mere ornament of the tongue; the former draws its bearer toward humility and constancy.',
      createdAt: '2026-12-22T17:40:00.000Z',
    },
  ],
  highlights: [
    {
      id: 'hl-seed-1',
      bookId: 'book-al-mizan',
      volumeId: 'vol-mizan-en-1',
      chapterId: 'ch-fatiha-1',
      paragraphId: 'p-en-2',
      language: 'en',
      quote: 'Ar-Rahman denotes the all-embracing mercy that encompasses every existent thing without exception, while Ar-Rahim signifies enduring mercy reserved for those who turn inward toward truth.',
      color: 'gold',
      createdAt: '2026-12-22T08:05:00.000Z',
    },
  ],
  notes: [
    {
      id: 'note-seed-1',
      bookId: 'book-al-mizan',
      volumeId: 'vol-mizan-en-1',
      chapterId: 'ch-fatiha-1',
      paragraphId: 'p-en-3',
      language: 'en',
      quote: 'All praise belongs exclusively to God, Lord of the worlds.',
      note: 'Compare the linguistic shift from universal mercy (al-Rahman) to lasting guardianship (Rabb al-Alamin). Cross-reference Surah Ta-Ha 20:50 on creative guidance.',
      createdAt: '2026-12-23T07:50:00.000Z',
    },
  ],
  books: getCatalogBooks(),
};
