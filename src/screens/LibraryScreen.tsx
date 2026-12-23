import { Grid2X2, List, Search, SlidersHorizontal, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { BookCover } from '../components/BookCover';
import { HighlightedText } from '../components/HighlightedText';
import { LANGUAGE_LABELS, SUBJECT_CATEGORIES } from '../types/library';
import type { Book, LanguageCode } from '../types/library';
import { searchLibraryContent } from '../utils/arabicSearch';

interface LibraryScreenProps {
  books: Book[];
  initialQuery: string;
  initialSubject: string;
  defaultScope?: 'titles' | 'inside';
  autoFocusSearch?: boolean;
  smartSearchEnabled: boolean;
  onToggleSmartSearch: (enabled: boolean) => void;
  onOpenBook: (bookId: string) => void;
  onOpenReader: (params: {
    bookId: string;
    volumeId: string;
    chapterId: string;
    paragraphIndex?: number;
  }) => void;
}

export function LibraryScreen({
  books,
  initialQuery,
  initialSubject,
  defaultScope,
  autoFocusSearch = false,
  smartSearchEnabled,
  onToggleSmartSearch,
  onOpenBook,
  onOpenReader,
}: LibraryScreenProps) {
  const [query, setQuery] = useState(initialQuery);
  const [scope, setScope] = useState<'titles' | 'inside'>(
    defaultScope ?? (initialQuery.trim() ? 'inside' : 'titles')
  );
  const [subject, setSubject] = useState(initialSubject || 'All');
  const [language, setLanguage] = useState<'all' | LanguageCode>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (autoFocusSearch) {
      searchInputRef.current?.focus();
    }
  }, [autoFocusSearch]);

  const trimmedQuery = query.trim();

  const searchHits = useMemo(() => {
    if (!trimmedQuery) return [];
    return searchLibraryContent(books, trimmedQuery, {
      scope,
      smartArabicUrdu: smartSearchEnabled,
      subject,
      language,
    });
  }, [books, trimmedQuery, scope, smartSearchEnabled, subject, language]);

  const filteredBooks = useMemo(() => {
    return books.filter((book) => {
      if (subject !== 'All' && book.category !== subject) return false;
      if (language !== 'all' && !book.languages.includes(language)) return false;
      return true;
    });
  }, [books, subject, language]);

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="font-reading-en text-3xl font-semibold text-[var(--heading-color)]">
          Library Catalog & Search
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Instant full-text Unicode search across every volume, chapter, verse, and footnote.
        </p>
      </header>

      {/* Search Bar & Smart Search Controls */}
      <section className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="relative">
          <Search
            className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none"
            aria-hidden="true"
          />
          <input
            ref={searchInputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search mercy, الرحمن, رحمت..."
            className="w-full min-h-[48px] pl-11 pr-11 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] text-[15px] focus:border-[var(--accent-primary)] focus:outline-none"
            aria-label="Search catalog and book text"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] cursor-pointer"
              aria-label="Clear search query"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Smart Arabic/Urdu Toggle */}
          <button
            type="button"
            onClick={() => onToggleSmartSearch(!smartSearchEnabled)}
            aria-pressed={smartSearchEnabled}
            className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-xs sm:text-[13px] font-medium inline-flex items-center gap-2 transition-colors cursor-pointer ${
              smartSearchEnabled
                ? 'bg-[var(--accent-primary-soft)] border-[var(--accent-primary)] text-[var(--accent-primary)]'
                : 'bg-[var(--bg-canvas)] border-[var(--border-hairline)] text-[var(--text-secondary)]'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Smart Arabic/Urdu Search (ignore diacritics & hamza)</span>
          </button>

          {/* Scope Toggle: Titles vs Inside Books */}
          <div
            className="inline-flex p-1 rounded-xl bg-[var(--bg-subtle)]"
            role="group"
            aria-label="Search scope"
          >
            {([
              { id: 'titles', label: 'Titles' },
              { id: 'inside', label: 'Inside Books' },
            ] as const).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setScope(item.id)}
                className={`min-h-[34px] px-3.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  scope === item.id
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Filters Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border-hairline)]">
          <div className="flex flex-wrap items-center gap-2.5">
            <label className="text-xs text-[var(--text-muted)] flex items-center gap-2">
              <span className="sr-only">Filter by subject</span>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="min-h-[40px] px-3 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-sm text-[var(--text-primary)] cursor-pointer"
                aria-label="Filter by subject"
              >
                <option value="All">All Subjects</option>
                {SUBJECT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </label>

            <div className="inline-flex p-1 rounded-xl bg-[var(--bg-subtle)]" role="group" aria-label="Filter by language">
              {(['all', 'ar', 'ur', 'en'] as const).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setLanguage(lang)}
                  className={`min-h-[34px] px-3 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    language === lang
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {lang === 'all' ? 'All' : LANGUAGE_LABELS[lang].label}
                </button>
              ))}
            </div>
          </div>

          {/* Grid / List View Switch */}
          <div className="inline-flex p-1 rounded-xl bg-[var(--bg-subtle)]" role="group" aria-label="View layout">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              aria-pressed={viewMode === 'grid'}
              className={`min-w-[38px] min-h-[34px] flex items-center justify-center rounded-lg cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              <Grid2X2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="List view"
              aria-pressed={viewMode === 'list'}
              className={`min-w-[38px] min-h-[34px] flex items-center justify-center rounded-lg cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Active Full-Text Search Results */}
      {trimmedQuery ? (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-reading-en text-xl font-semibold">
              {searchHits.length} {searchHits.length === 1 ? 'result' : 'results'} for “{trimmedQuery}”
            </h2>
            <span className="text-xs text-[var(--text-muted)]">
              Scope: {scope === 'inside' ? 'Inside Books' : 'Titles'}
            </span>
          </div>

          {searchHits.length === 0 ? (
            <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-8 text-center space-y-2">
              <p className="font-reading-en text-lg font-semibold">No matching Unicode passages found</p>
              <p className="text-sm text-[var(--text-secondary)]">
                {(() => {
                  const tips: string[] = [];
                  if (scope !== 'inside') tips.push('switch scope to “Inside Books”');
                  if (language !== 'all') tips.push('select “All” languages');
                  if (subject !== 'All') tips.push('clear the subject filter');
                  if (!smartSearchEnabled) tips.push('enable Smart Arabic/Urdu Search');
                  if (tips.length === 0) {
                    return 'Try a shorter root word, alternate spelling, or browse the complete catalog below.';
                  }
                  return `Try to ${tips.join(', or ')}.`;
                })()}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {searchHits.map((hit) => {
                const isRtl = hit.language === 'ar' || hit.language === 'ur';
                const textClass =
                  hit.language === 'ar'
                    ? 'font-reading-ar text-xl leading-[2]'
                    : hit.language === 'ur'
                    ? 'font-reading-ur text-lg leading-[2.3]'
                    : 'font-reading-en text-[16px] leading-relaxed';

                return (
                  <button
                    key={hit.id}
                    type="button"
                    onClick={() =>
                      onOpenReader({
                        bookId: hit.book.id,
                        volumeId: hit.volume.id,
                        chapterId: hit.chapter.id,
                        paragraphIndex: hit.paragraphIndex,
                      })
                    }
                    className="w-full text-left bg-[var(--bg-surface)] border border-[var(--border-hairline)] hover:border-[var(--accent-primary)] rounded-2xl p-4 sm:p-5 space-y-2.5 transition-colors cursor-pointer"
                  >
                    <p className="text-xs text-[var(--accent-primary)] font-medium">
                      {hit.book.titleEn} <span aria-hidden="true">→</span> {hit.volume.title}{' '}
                      <span aria-hidden="true">→</span> {hit.chapter.title}
                    </p>
                    <p
                      className={`text-[var(--text-primary)] ${textClass}`}
                      dir={isRtl ? 'rtl' : 'ltr'}
                    >
                      <HighlightedText
                        text={hit.snippet}
                        query={trimmedQuery}
                        smartArabicUrdu={smartSearchEnabled}
                      />
                    </p>
                    <p className="text-xs text-[var(--text-muted)]">
                      {hit.book.author} · {hit.book.category} · {LANGUAGE_LABELS[hit.language].label}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      ) : (
        /* Catalog Grid / List */
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-reading-en text-xl font-semibold">
              {subject === 'All' ? 'Complete Collection' : subject}
            </h2>
            <span className="text-xs text-[var(--text-muted)] tabular-nums">
              {filteredBooks.length} {filteredBooks.length === 1 ? 'book' : 'books'}
            </span>
          </div>

          {filteredBooks.length === 0 ? (
            <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-8 text-center space-y-2">
              <p className="font-reading-en text-lg font-semibold">No books match these filters</p>
              <p className="text-sm text-[var(--text-secondary)]">
                Clear the subject or language filter to view the rest of the catalog.
              </p>
            </div>
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
              {filteredBooks.map((book) => (
                <button
                  key={book.id}
                  type="button"
                  onClick={() => onOpenBook(book.id)}
                  className="group text-left bg-[var(--bg-surface)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] rounded-2xl p-3 flex flex-col gap-3 transition-colors cursor-pointer"
                >
                  <BookCover book={book} size="md" />
                  <div className="space-y-1 min-w-0 px-0.5">
                    <h3 className="font-reading-en text-[16px] font-semibold leading-snug line-clamp-2 group-hover:text-[var(--accent-primary)] transition-colors">
                      {book.titleEn}
                    </h3>
                    <p className="text-xs text-[var(--text-secondary)] truncate">{book.author}</p>
                    <p className="text-[11px] text-[var(--text-muted)] pt-0.5 tabular-nums">
                      {book.category} · {book.languages.map((l) => LANGUAGE_LABELS[l].short).join(' / ')}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl divide-y divide-[var(--border-hairline)]">
              {filteredBooks.map((book) => (
                <button
                  key={book.id}
                  type="button"
                  onClick={() => onOpenBook(book.id)}
                  className="w-full text-left p-4 flex items-center gap-4 hover:bg-[var(--bg-subtle)]/55 transition-colors cursor-pointer"
                >
                  <BookCover book={book} size="sm" />
                  <div className="flex-1 min-w-0 space-y-1">
                    <h3 className="font-reading-en text-lg font-semibold leading-tight truncate">
                      {book.titleEn}
                    </h3>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm text-[var(--text-secondary)]">
                      <span className="font-reading-ar">{book.titleAr}</span>
                      <span className="text-[var(--text-muted)]">·</span>
                      <span className="text-xs">{book.author}</span>
                    </div>
                    <p className="text-xs text-[var(--text-muted)] line-clamp-1">{book.description}</p>
                  </div>
                  <div className="hidden sm:block text-right shrink-0 text-xs text-[var(--text-muted)] tabular-nums">
                    <p>{book.volumes.length} {book.volumes.length === 1 ? 'volume' : 'volumes'}</p>
                    <p className="mt-0.5">{book.languages.map((l) => LANGUAGE_LABELS[l].short).join(' · ')}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
