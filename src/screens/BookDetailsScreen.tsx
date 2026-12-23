import { ArrowLeft, BookOpen, Check, ChevronDown, ChevronUp, Download } from 'lucide-react';
import { useState } from 'react';
import { BookCover } from '../components/BookCover';
import { LANGUAGE_LABELS } from '../types/library';
import type { Book, LanguageCode, ReadingProgress } from '../types/library';
import { estimateVolumeSizeLabel } from '../utils/arabicSearch';

interface BookDetailsScreenProps {
  book: Book;
  progressByChapter: Record<string, number>;
  bookProgress?: ReadingProgress;
  onBack: () => void;
  onToggleOffline: (bookId: string, volumeId: string) => void;
  onReadChapter: (params: {
    bookId: string;
    volumeId: string;
    chapterId: string;
    paragraphIndex?: number;
  }) => void;
}

export function BookDetailsScreen({
  book,
  progressByChapter,
  bookProgress,
  onBack,
  onToggleOffline,
  onReadChapter,
}: BookDetailsScreenProps) {
  const [selectedLang, setSelectedLang] = useState<LanguageCode>(book.languages[0] ?? 'en');
  const [expandedVolumes, setExpandedVolumes] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    const firstForLang = book.volumes.find((v) => v.language === (book.languages[0] ?? 'en')) ?? book.volumes[0];
    if (firstForLang) initial[firstForLang.id] = true;
    return initial;
  });

  const matchingVolumes = book.volumes.filter((v) => v.language === selectedLang);
  const editionCount = book.languages.length;
  const volSummary = `${book.volumes.length} ${book.volumes.length === 1 ? 'volume' : 'volumes'} across ${editionCount} ${editionCount === 1 ? 'edition' : 'editions'}`;

  const toggleVolume = (volId: string) => {
    setExpandedVolumes((prev) => ({ ...prev, [volId]: !prev[volId] }));
  };

  return (
    <div className="space-y-7">
      <button
        type="button"
        onClick={onBack}
        className="min-h-[44px] inline-flex items-center gap-2 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer -ml-1 px-1"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        Back to Library
      </button>

      {/* Book Header */}
      <section className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-5 sm:p-7 flex flex-col sm:flex-row gap-6 sm:gap-8 items-start">
        <BookCover book={book} size="lg" className="mx-auto sm:mx-0" />

        <div className="flex-1 min-w-0 space-y-4 w-full text-left">
          <div className="space-y-2.5">
            <p className="text-xs text-[var(--text-muted)]">
              {book.category}
              {book.century ? ` · ${book.century}` : ''}
              {' · '}
              {volSummary}
            </p>
            <h1 className="font-reading-en text-3xl sm:text-4xl font-semibold text-[var(--heading-color)] leading-tight">
              {book.titleEn}
            </h1>
            <p className="font-reading-ar text-2xl text-[var(--text-primary)] leading-relaxed text-left w-fit">
              {book.titleAr}
            </p>
            <p className="font-reading-ur text-xl text-[var(--text-secondary)] leading-[2.3] text-left w-fit pt-0.5">
              {book.titleUr}
            </p>
          </div>

          <p className="text-sm font-medium text-[var(--text-primary)]">{book.author}</p>
          <p className="text-[15px] leading-relaxed text-[var(--text-secondary)] max-w-2xl">
            {book.description}
          </p>

          <p className="text-xs text-[var(--text-muted)]">
            Editions: {book.languages.map((l) => `${LANGUAGE_LABELS[l].label} (${LANGUAGE_LABELS[l].short})`).join(' · ')}
          </p>

          {(() => {
            const resumeVol = bookProgress
              ? book.volumes.find((v) => v.id === bookProgress.volumeId)
              : undefined;
            const resumeCh = resumeVol && bookProgress
              ? resumeVol.chapters.find((c) => c.id === bookProgress.chapterId)
              : undefined;
            const targetVol = resumeVol ?? matchingVolumes[0];
            const targetCh = resumeCh ?? matchingVolumes[0]?.chapters[0];
            if (!targetVol || !targetCh) return null;
            const isResuming = Boolean(resumeVol && resumeCh && bookProgress);
            return (
              <div className="pt-1 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    onReadChapter({
                      bookId: book.id,
                      volumeId: targetVol.id,
                      chapterId: targetCh.id,
                      paragraphIndex: isResuming ? bookProgress!.paragraphIndex : 0,
                    })
                  }
                  className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium cursor-pointer transition-colors"
                  style={{
                    backgroundColor: 'var(--accent-primary)',
                    color: 'var(--accent-primary-text)',
                  }}
                >
                  <BookOpen className="w-4 h-4" aria-hidden="true" />
                  {isResuming
                    ? `Resume (${LANGUAGE_LABELS[targetVol.language].label} · ¶${bookProgress!.paragraphIndex + 1})`
                    : `Start Reading (${LANGUAGE_LABELS[selectedLang].label})`}
                </button>
              </div>
            );
          })()}
        </div>
      </section>

      {/* Language Switcher Tabs */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-reading-en text-2xl font-semibold text-[var(--heading-color)]">
            Volumes & Table of Contents
          </h2>

          <div
            className="inline-flex p-1 rounded-xl bg-[var(--bg-subtle)]"
            role="tablist"
            aria-label="Select edition language"
          >
            {book.languages.map((lang) => (
              <button
                key={lang}
                type="button"
                role="tab"
                aria-selected={selectedLang === lang}
                onClick={() => setSelectedLang(lang)}
                className={`min-h-[38px] px-4 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  selectedLang === lang
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {LANGUAGE_LABELS[lang].label}
              </button>
            ))}
          </div>
        </div>

        {matchingVolumes.length === 0 ? (
          <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-6 text-center space-y-2">
            <p className="font-reading-en text-lg font-semibold">
              No {LANGUAGE_LABELS[selectedLang].label} volumes uploaded yet
            </p>
            <p className="text-sm text-[var(--text-secondary)]">
              This edition is not yet available in the library. Please switch to another available edition tab above.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {matchingVolumes.map((volume) => {
              const isExpanded = Boolean(expandedVolumes[volume.id]);
              const isRtl = volume.language === 'ar' || volume.language === 'ur';
              const realSizeLabel = estimateVolumeSizeLabel(volume);

              return (
                <div
                  key={volume.id}
                  className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl overflow-hidden"
                >
                  <div className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => toggleVolume(volume.id)}
                      aria-expanded={isExpanded}
                      dir={isRtl ? 'rtl' : 'ltr'}
                      className={`flex-1 min-w-[200px] flex items-center gap-3 cursor-pointer ${
                        isRtl ? 'text-right' : 'text-left'
                      }`}
                    >
                      <span className="w-9 h-9 rounded-xl bg-[var(--bg-subtle)] flex items-center justify-center text-sm font-semibold text-[var(--accent-primary)] tabular-nums shrink-0">
                        {volume.number}
                      </span>
                      <div className="min-w-0 flex-1">
                        <h3
                          className={`font-semibold text-[var(--text-primary)] leading-snug ${
                            volume.language === 'ar'
                              ? 'font-reading-ar text-xl'
                              : volume.language === 'ur'
                              ? 'font-reading-ur text-lg leading-[2.25] py-0.5'
                              : 'font-reading-en text-lg'
                          }`}
                        >
                          {volume.title}
                        </h3>
                        <p className="text-xs text-[var(--text-muted)] tabular-nums mt-0.5" dir="ltr" style={{ textAlign: isRtl ? 'right' : 'left' }}>
                          {volume.chapters.length} {volume.chapters.length === 1 ? 'chapter' : 'chapters'} · {realSizeLabel}
                        </p>
                      </div>
                    </button>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onToggleOffline(book.id, volume.id)}
                        className={`min-h-[40px] px-3.5 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                          volume.downloadedOffline
                            ? 'bg-[var(--accent-primary-soft)] border-[var(--accent-primary)] text-[var(--accent-primary)]'
                            : 'bg-[var(--bg-canvas)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:border-[var(--accent-primary)]'
                        }`}
                        aria-label={
                          volume.downloadedOffline
                            ? `Remove ${volume.title} offline copy`
                            : `Download ${volume.title} for offline reading`
                        }
                      >
                        {volume.downloadedOffline ? (
                          <>
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            Saved Offline
                          </>
                        ) : (
                          <>
                            <Download className="w-3.5 h-3.5" aria-hidden="true" />
                            Download
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleVolume(volume.id)}
                        className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                        aria-label={isExpanded ? 'Collapse volume chapters' : 'Expand volume chapters'}
                      >
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="border-t border-[var(--border-hairline)] divide-y divide-[var(--border-hairline)]">
                      {volume.chapters.map((chapter) => {
                        const pct = progressByChapter[chapter.id] ?? 0;
                        return (
                          <div
                            key={chapter.id}
                            dir={isRtl ? 'rtl' : 'ltr'}
                            className="px-4 sm:px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-[var(--bg-subtle)]/40 transition-colors"
                          >
                            <div className={`min-w-0 flex-1 space-y-0.5 ${isRtl ? 'text-right' : 'text-left'}`}>
                              <p
                                className={`font-medium text-[var(--text-primary)] leading-snug ${
                                  volume.language === 'ar'
                                    ? 'font-reading-ar text-lg'
                                    : volume.language === 'ur'
                                    ? 'font-reading-ur text-base leading-[2.25] py-0.5'
                                    : 'text-[15px]'
                                }`}
                              >
                                {chapter.title}
                              </p>
                              <p
                                className="text-xs text-[var(--text-muted)] tabular-nums"
                                dir="ltr"
                                style={{ textAlign: isRtl ? 'right' : 'left' }}
                              >
                                {chapter.estimatedMinutes} min read
                                {pct > 0 ? ` · ${pct}% read` : ''}
                                {chapter.footnotes.length > 0
                                  ? ` · ${chapter.footnotes.length} ${chapter.footnotes.length === 1 ? 'footnote' : 'footnotes'}`
                                  : ''}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                onReadChapter({
                                  bookId: book.id,
                                  volumeId: volume.id,
                                  chapterId: chapter.id,
                                })
                              }
                              className="min-h-[40px] px-4 rounded-xl text-xs font-medium bg-[var(--bg-subtle)] hover:bg-[var(--accent-primary)] hover:text-[var(--accent-primary-text)] text-[var(--text-primary)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                            >
                              Read
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
