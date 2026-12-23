export type LanguageCode = 'ar' | 'ur' | 'en';

export type ThemeMode = 'day' | 'sepia' | 'night';

export type SubjectCategory =
  | 'Tafsir'
  | 'Hadith'
  | 'Fiqh'
  | 'Philosophy'
  | 'History'
  | 'Seerah'
  | 'Theology'
  | 'Literature';

export interface Footnote {
  id: string;
  marker: string;
  text: string;
}

export interface ParagraphBlock {
  id: string;
  type: 'heading' | 'prose' | 'verse' | 'quote';
  text: string;
  verseArabic?: string;
  verseRef?: string;
  footnoteIds?: string[];
}

export interface Chapter {
  id: string;
  number: number;
  title: string;
  arabicTitle?: string;
  urduTitle?: string;
  subtitle?: string;
  estimatedMinutes: number;
  blocks: ParagraphBlock[];
  footnotes: Footnote[];
}

export interface Volume {
  id: string;
  bookId: string;
  number: number;
  title: string;
  language: LanguageCode;
  sizeLabel: string;
  downloadedOffline: boolean;
  chapters: Chapter[];
}

export interface Book {
  id: string;
  titleEn: string;
  titleAr: string;
  titleUr: string;
  author: string;
  authorAr?: string;
  century?: string;
  category: SubjectCategory;
  description: string;
  coverColor: string;
  coverAccent: string;
  languages: LanguageCode[];
  customCoverSvg?: string;
  addedAt: string;
  volumes: Volume[];
}

export interface BookmarkItem {
  id: string;
  bookId: string;
  volumeId: string;
  chapterId: string;
  paragraphId: string;
  language: LanguageCode;
  snippet: string;
  createdAt: string;
}

export interface HighlightItem {
  id: string;
  bookId: string;
  volumeId: string;
  chapterId: string;
  paragraphId: string;
  language: LanguageCode;
  quote: string;
  color: 'gold' | 'emerald' | 'clay';
  createdAt: string;
}

export interface StudyNoteItem {
  id: string;
  bookId: string;
  volumeId: string;
  chapterId: string;
  paragraphId: string;
  language: LanguageCode;
  quote: string;
  note: string;
  createdAt: string;
}

export interface ReadingProgress {
  bookId: string;
  volumeId: string;
  chapterId: string;
  paragraphIndex: number;
  percent: number;
  language: LanguageCode;
  updatedAt: string;
}

export interface ReaderSettings {
  theme: ThemeMode;
  fontSizePx: number;
  urduLineHeight: number;
  smartSearchEnabled: boolean;
}

export interface LibraryCatalog {
  schemaVersion: number;
  updatedAt: string;
  books: Book[];
}

export interface LibraryState {
  schemaVersion: number;
  books: Book[];
  bookmarks: BookmarkItem[];
  highlights: HighlightItem[];
  notes: StudyNoteItem[];
  lastRead: ReadingProgress | null;
  progressByBook: Record<string, ReadingProgress>;
  progressByChapter: Record<string, number>;
  settings: ReaderSettings;
}

export type AppScreen =
  | 'home'
  | 'library'
  | 'search'
  | 'book-details'
  | 'reader'
  | 'saved'
  | 'settings';

export const SUBJECT_CATEGORIES: SubjectCategory[] = [
  'Tafsir',
  'Hadith',
  'Fiqh',
  'Philosophy',
  'History',
  'Seerah',
  'Theology',
  'Literature',
];

export const LANGUAGE_LABELS: Record<LanguageCode, { short: string; label: string; native: string; dir: 'rtl' | 'ltr' }> = {
  ar: { short: 'AR', label: 'Arabic', native: 'العربية', dir: 'rtl' },
  ur: { short: 'UR', label: 'Urdu', native: 'اردو', dir: 'rtl' },
  en: { short: 'EN', label: 'English', native: 'English', dir: 'ltr' },
};
