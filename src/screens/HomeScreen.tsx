import {
  ArrowRight,
  BookOpen,
  Clock,
  Compass,
  Feather,
  History,
  Landmark,
  Layers,
  Scale,
  ScrollText,
} from 'lucide-react';
import { BookCover } from '../components/BookCover';
import { BrandMark } from '../components/BrandMark';
import { LANGUAGE_LABELS, SUBJECT_CATEGORIES } from '../types/library';
import type { Book, LibraryState, SubjectCategory } from '../types/library';
import { computeLibraryStats } from '../utils/arabicSearch';

interface HomeScreenProps {
  state: LibraryState;
  onSelectSubject: (subject: SubjectCategory) => void;
  onOpenBook: (bookId: string) => void;
  onResumeReading: () => void;
}

const SUBJECT_ICONS: Record<SubjectCategory, typeof BookOpen> = {
  Tafsir: BookOpen,
  Hadith: ScrollText,
  Fiqh: Scale,
  Philosophy: Compass,
  History: History,
  Seerah: Landmark,
  Theology: Layers,
  Literature: Feather,
};

export function HomeScreen({
  state,
  onSelectSubject,
  onOpenBook,
  onResumeReading,
}: HomeScreenProps) {
  const stats = computeLibraryStats(state);

  const lastReadInfo = (() => {
    if (!state.lastRead) return null;
    const book = state.books.find((b) => b.id === state.lastRead!.bookId);
    if (!book) return null;
    const volume = book.volumes.find((v) => v.id === state.lastRead!.volumeId) ?? book.volumes[0];
    if (!volume) return null;
    const chapter = volume.chapters.find((c) => c.id === state.lastRead!.chapterId) ?? volume.chapters[0];
    if (!chapter) return null;
    return { book, volume, chapter, progress: state.lastRead };
  })();

  const recentBooks: Book[] = [...state.books]
    .sort((a, b) => b.addedAt.localeCompare(a.addedAt))
    .slice(0, 8);

  return (
    <div className="space-y-8 lg:space-y-10">
      {/* Centered Library Emblem & Complete Wordmark */}
      <section className="flex flex-col items-center justify-center text-center pt-1 pb-2 sm:py-3 gap-3.5">
        <BrandMark size="lg" />
        <h1 className="font-reading-en text-[26px] sm:text-4xl font-semibold tracking-tight text-[var(--heading-color)] leading-tight whitespace-nowrap">
          The Monotheist Library
        </h1>
      </section>

      {/* Continue Reading + Compact Stats Row */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-8 bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-5 sm:p-6 flex flex-col justify-between">
          {lastReadInfo ? (
            <div className="flex flex-col sm:flex-row gap-5 items-start sm:items-center h-full">
              <button
                type="button"
                onClick={onResumeReading}
                className="shrink-0 cursor-pointer rounded-lg focus-visible:outline-2"
                aria-label={`Resume ${lastReadInfo.book.titleEn}`}
              >
                <BookCover book={lastReadInfo.book} size="sm" className="w-20 h-28" />
              </button>
              <div className="flex-1 min-w-0 w-full space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-medium tracking-wider uppercase text-[var(--accent-gold)]">
                    Continue Reading
                  </span>
                  <span className="text-xs text-[var(--text-muted)] flex items-center gap-1 tabular-nums">
                    <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                    {lastReadInfo.chapter.estimatedMinutes} min left
                  </span>
                </div>

                <div>
                  <h2 className="font-reading-en text-xl font-semibold text-[var(--text-primary)] leading-snug">
                    {lastReadInfo.book.titleEn}
                  </h2>
                  <p className="text-sm text-[var(--text-secondary)] mt-0.5 truncate">
                    {lastReadInfo.volume.title} · {lastReadInfo.chapter.title}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-[var(--text-muted)] tabular-nums">
                    <span>Resumes at paragraph {lastReadInfo.progress.paragraphIndex + 1}</span>
                    <span>{lastReadInfo.progress.percent}% complete</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.max(4, Math.min(100, lastReadInfo.progress.percent))}%`,
                        backgroundColor: 'var(--accent-primary)',
                      }}
                    />
                  </div>
                </div>

                <div className="pt-1">
                  <button
                    type="button"
                    onClick={onResumeReading}
                    className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
                    style={{
                      backgroundColor: 'var(--accent-primary)',
                      color: 'var(--accent-primary-text)',
                    }}
                  >
                    Resume Reading
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-start justify-center py-4 space-y-2">
              <p className="text-xs font-medium tracking-wider uppercase text-[var(--accent-gold)]">
                Continue Reading
              </p>
              <h2 className="font-reading-en text-xl font-semibold">Begin your first quiet session</h2>
              <p className="text-sm text-[var(--text-secondary)]">
                Choose any volume below to start reading in distraction-free Unicode typography.
              </p>
            </div>
          )}
        </div>

        {/* Compact Stats Grid — matches Saved badge count (Bookmarks + Highlights + Notes) */}
        <div className="lg:col-span-4 bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-3 content-center">
          {[
            { label: 'Books', value: stats.books },
            { label: 'Volumes', value: stats.volumes },
            { label: 'Bookmarks', value: stats.bookmarks },
            { label: 'Highlights', value: stats.highlights },
            { label: 'Notes', value: stats.notes },
          ].map((item, idx) => (
            <div
              key={item.label}
              className={`p-3 rounded-xl bg-[var(--bg-subtle)]/70 flex flex-col justify-between ${
                idx === 4 ? 'col-span-2 sm:col-span-1 lg:col-span-2 flex-row items-center' : ''
              }`}
            >
              <span className="text-xs text-[var(--text-muted)]">{item.label}</span>
              <span
                className={`font-reading-en text-2xl font-semibold text-[var(--text-primary)] tabular-nums ${
                  idx === 4 ? 'mt-0' : 'mt-1'
                }`}
              >
                {item.value}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Subject Category Grid */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-reading-en text-2xl font-semibold text-[var(--heading-color)]">
            Explore by Subject
          </h2>
          <span className="text-xs text-[var(--text-muted)]">{SUBJECT_CATEGORIES.length} classical disciplines</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
          {SUBJECT_CATEGORIES.map((subject) => {
            const Icon = SUBJECT_ICONS[subject];
            const count = state.books.filter((b) => b.category === subject).length;
            return (
              <button
                key={subject}
                type="button"
                onClick={() => onSelectSubject(subject)}
                className="min-h-[76px] p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] hover:border-[var(--accent-primary)] text-left flex flex-col justify-between gap-2 transition-colors cursor-pointer group"
              >
                <div className="flex items-center justify-between w-full">
                  <Icon
                    className="w-[18px] h-[18px] text-[var(--accent-primary)] transition-transform group-hover:translate-x-0.5"
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />
                  <span className="text-xs text-[var(--text-muted)] tabular-nums">{count}</span>
                </div>
                <span className="text-sm font-medium text-[var(--text-primary)]">{subject}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Recently Added Bookshelf */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-reading-en text-2xl font-semibold text-[var(--heading-color)]">
            Recently Added
          </h2>
          <span className="text-xs text-[var(--text-muted)]">Pure Unicode editions</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
          {recentBooks.map((book) => (
            <button
              key={book.id}
              type="button"
              onClick={() => onOpenBook(book.id)}
              className="group text-left bg-[var(--bg-surface)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] rounded-2xl p-3 flex flex-col gap-3 transition-colors cursor-pointer"
            >
              <BookCover book={book} size="md" />
              <div className="space-y-1 min-w-0 px-0.5">
                <h3 className="font-reading-en text-[16px] font-semibold leading-snug text-[var(--text-primary)] line-clamp-2 group-hover:text-[var(--accent-primary)] transition-colors">
                  {book.titleEn}
                </h3>
                <p className="text-xs text-[var(--text-secondary)] truncate">{book.author}</p>
                <p className="text-[11px] text-[var(--text-muted)] pt-1 tabular-nums">
                  {book.languages.map((l) => LANGUAGE_LABELS[l].short).join(' · ')}
                  <span aria-hidden="true"> · </span>
                  {book.volumes.length} {book.volumes.length === 1 ? 'vol' : 'vols'}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
