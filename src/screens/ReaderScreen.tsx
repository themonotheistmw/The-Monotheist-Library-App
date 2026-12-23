import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  ChevronLeft,
  ChevronRight,
  Columns2,
  Copy,
  Highlighter,
  ListTree,
  MessageSquarePlus,
  Moon,
  Share2,
  Sun,
  Sunset,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Modal } from '../components/Modal';
import { QuoteCardModal } from '../components/QuoteCardModal';
import { LANGUAGE_LABELS } from '../types/library';
import type { Book, Chapter, Footnote, LanguageCode, ThemeMode, Volume } from '../types/library';
import { buildCitationText } from '../utils/arabicSearch';

interface ReaderScreenProps {
  book: Book;
  volume: Volume;
  chapter: Chapter;
  initialParagraphIndex?: number;
  theme: ThemeMode;
  fontSizePx: number;
  urduLineHeight: number;
  isBookmarked: boolean;
  highlightedParagraphIds: Set<string>;
  onBack: () => void;
  onChangeChapter: (volumeId: string, chapterId: string, paragraphIndex?: number) => void;
  onUpdateProgress: (params: {
    bookId: string;
    volumeId: string;
    chapterId: string;
    paragraphIndex: number;
    percent: number;
    language: LanguageCode;
  }) => void;
  onChangeFontSize: (nextPx: number) => void;
  onCycleTheme: () => void;
  onToggleBookmark: (snippet: string, paragraphId: string) => void;
  onAddHighlight: (quote: string, paragraphId: string) => void;
  onAddNote: (quote: string, note: string, paragraphId: string) => void;
  onNotify: (message: string) => void;
}

export function ReaderScreen({
  book,
  volume,
  chapter,
  initialParagraphIndex = 0,
  theme,
  fontSizePx,
  urduLineHeight,
  isBookmarked,
  highlightedParagraphIds,
  onBack,
  onChangeChapter,
  onUpdateProgress,
  onChangeFontSize,
  onCycleTheme,
  onToggleBookmark,
  onAddHighlight,
  onAddNote,
  onNotify,
}: ReaderScreenProps) {
  const [tocOpen, setTocOpen] = useState(false);
  const [activeFootnote, setActiveFootnote] = useState<Footnote | null>(null);
  const [noteModal, setNoteModal] = useState<{ open: boolean; quote: string; paragraphId: string }>({
    open: false,
    quote: '',
    paragraphId: chapter.blocks[0]?.id ?? 'p0',
  });
  const [quoteModal, setQuoteModal] = useState<{ open: boolean; quote: string }>({
    open: false,
    quote: '',
  });
  const [noteDraft, setNoteDraft] = useState('');
  const [compareEnabled, setCompareEnabled] = useState(false);
  const [compareVolumeId, setCompareVolumeId] = useState<string>(() => {
    const other = book.volumes.find((v) => v.id !== volume.id);
    return other?.id ?? '';
  });
  const [selectedParagraphId, setSelectedParagraphId] = useState<string | null>(null);
  const [barsVisible, setBarsVisible] = useState(true);
  const [scrollPercent, setScrollPercent] = useState(12);
  const [currentParagraphIdx, setCurrentParagraphIdx] = useState(initialParagraphIndex);

  const lastScrollYRef = useRef(0);
  const lastReportedRef = useRef<string>('');
  const ignoreScrollHideUntilRef = useRef(0);
  const isAnyModalOpen = tocOpen || Boolean(activeFootnote) || noteModal.open || quoteModal.open;

  const chapterIndex = volume.chapters.findIndex((c) => c.id === chapter.id);
  const prevChapter = chapterIndex > 0 ? volume.chapters[chapterIndex - 1] : null;
  const nextChapter =
    chapterIndex >= 0 && chapterIndex < volume.chapters.length - 1
      ? volume.chapters[chapterIndex + 1]
      : null;

  const compareVolume = useMemo(
    () => book.volumes.find((v) => v.id === compareVolumeId) ?? null,
    [book.volumes, compareVolumeId]
  );
  const compareChapter = useMemo(() => {
    if (!compareVolume) return null;
    return (
      compareVolume.chapters[Math.min(Math.max(0, chapterIndex), compareVolume.chapters.length - 1)] ??
      compareVolume.chapters[0] ??
      null
    );
  }, [compareVolume, chapterIndex]);

  // Restore exact paragraph scroll position when opening a chapter without triggering toolbar auto-hide
  useEffect(() => {
    setBarsVisible(true);
    setSelectedParagraphId(null);
    setCurrentParagraphIdx(initialParagraphIndex);
    ignoreScrollHideUntilRef.current = Date.now() + 500;
    lastScrollYRef.current = window.scrollY;

    if (initialParagraphIndex > 0) {
      const timer = window.setTimeout(() => {
        const el = document.querySelector(`[data-paragraph-index="${initialParagraphIndex}"]`);
        if (el) {
          ignoreScrollHideUntilRef.current = Date.now() + 450;
          el.scrollIntoView({ behavior: 'instant' as ScrollBehavior, block: 'center' });
          lastScrollYRef.current = window.scrollY;
        }
      }, 60);
      return () => window.clearTimeout(timer);
    }
  }, [chapter.id, initialParagraphIndex]);

  // Auto-hide toolbars on scroll down, reveal immediately on scroll up, and record paragraph-level progress
  useEffect(() => {
    let rafId = 0;

    const handleScroll = () => {
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        const y = window.scrollY;
        const delta = y - lastScrollYRef.current;

        if (Date.now() >= ignoreScrollHideUntilRef.current) {
          if (y < 48) {
            setBarsVisible(true);
          } else if (delta > 12 && y > 80) {
            setBarsVisible(false);
          } else if (delta < -6) {
            setBarsVisible(true);
          }
        }
        lastScrollYRef.current = y;

        const el = document.documentElement;
        const maxScroll = Math.max(1, el.scrollHeight - el.clientHeight);
        const pct = Math.min(100, Math.max(4, Math.round((y / maxScroll) * 100)));
        setScrollPercent(pct);

        // Identify the topmost visible paragraph block
        const blocks = Array.from(document.querySelectorAll<HTMLElement>('[data-paragraph-index]'));
        let activeIdx = 0;
        const anchorY = 120;
        for (const node of blocks) {
          const rect = node.getBoundingClientRect();
          if (rect.top <= anchorY + 80) {
            const parsed = Number(node.dataset.paragraphIndex);
            if (!Number.isNaN(parsed)) activeIdx = parsed;
          } else {
            break;
          }
        }
        setCurrentParagraphIdx(activeIdx);

        const reportKey = `${book.id}:${volume.id}:${chapter.id}:${activeIdx}:${Math.floor(pct / 5)}`;
        if (reportKey !== lastReportedRef.current) {
          lastReportedRef.current = reportKey;
          onUpdateProgress({
            bookId: book.id,
            volumeId: volume.id,
            chapterId: chapter.id,
            paragraphIndex: activeIdx,
            percent: pct,
            language: volume.language,
          });
        }
      });
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [book.id, volume.id, volume.language, chapter.id, onUpdateProgress]);

  // Desktop keyboard shortcuts: Left/Right Arrow for Prev/Next Chapter, Escape to close selection/bars
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable;
      if (isTyping || isAnyModalOpen) return;

      if (e.key === 'ArrowLeft' && prevChapter) {
        e.preventDefault();
        onChangeChapter(volume.id, prevChapter.id, 0);
      } else if (e.key === 'ArrowRight' && nextChapter) {
        e.preventDefault();
        onChangeChapter(volume.id, nextChapter.id, 0);
      } else if (e.key === 'Escape') {
        if (selectedParagraphId) {
          setSelectedParagraphId(null);
        } else {
          setBarsVisible(true);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isAnyModalOpen, prevChapter, nextChapter, volume.id, selectedParagraphId, onChangeChapter]);

  const ThemeIcon = theme === 'day' ? Sun : theme === 'sepia' ? Sunset : Moon;
  const footnoteById = useMemo(
    () => new Map(chapter.footnotes.map((fn) => [fn.id, fn])),
    [chapter.footnotes]
  );

  const handleLanguageSwitch = (lang: LanguageCode) => {
    const targetVol = book.volumes.find((v) => v.language === lang);
    if (!targetVol || !targetVol.chapters[0]) {
      onNotify(`${LANGUAGE_LABELS[lang].label} edition not available for this book.`);
      return;
    }
    const targetCh =
      targetVol.chapters[Math.min(Math.max(0, chapterIndex), targetVol.chapters.length - 1)] ??
      targetVol.chapters[0];
    const targetParagraphIdx = Math.min(currentParagraphIdx, Math.max(0, targetCh.blocks.length - 1));
    onChangeChapter(targetVol.id, targetCh.id, targetParagraphIdx);
  };

  const handleCopyCitation = async (quoteText: string) => {
    const formatted = buildCitationText({
      bookTitle: book.titleEn,
      author: book.author,
      volumeTitle: volume.title,
      chapterTitle: chapter.title,
      quote: quoteText,
    });
    try {
      await navigator.clipboard.writeText(formatted);
      onNotify('Copied passage with scholarly citation.');
    } catch {
      onNotify('Citation ready — copy blocked by browser permissions.');
    }
  };

  const renderColumnContent = (colVolume: Volume, colChapter: Chapter, interactive: boolean) => {
    const isAr = colVolume.language === 'ar';
    const isUr = colVolume.language === 'ur';
    const isRtl = isAr || isUr;
    const baseFontClass = isAr
      ? 'font-reading-ar'
      : isUr
      ? 'font-reading-ur'
      : 'font-reading-en';
    const lineHeightStyle = isUr ? urduLineHeight : isAr ? 2.05 : 1.78;
    const scaledSize = isAr ? fontSizePx + 5 : isUr ? fontSizePx + 2 : fontSizePx;

    return (
      <article
        dir={isRtl ? 'rtl' : 'ltr'}
        className={`space-y-7 ${baseFontClass}`}
        style={{ fontSize: `${scaledSize}px`, lineHeight: lineHeightStyle }}
      >
        <header className="pb-6 border-b border-[var(--border-hairline)] space-y-3.5">
          <p
            className="text-xs font-ui font-medium tracking-wider uppercase text-[var(--accent-gold)] pb-1"
            dir="ltr"
          >
            {colVolume.title} · {LANGUAGE_LABELS[colVolume.language].label}
          </p>
          <h1
            className={`text-2xl sm:text-3xl font-bold text-[var(--heading-color)] ${
              isUr ? 'leading-[2.45] py-2 mb-1' : isAr ? 'leading-[1.9] py-0.5' : 'leading-snug'
            }`}
          >
            {colChapter.title}
          </h1>
          {colChapter.arabicTitle && !isAr && (
            <p
              className={`font-reading-ar text-xl leading-[2] text-[var(--accent-primary)] pt-1 ${
                isRtl ? 'text-right' : 'text-left w-fit'
              }`}
            >
              {colChapter.arabicTitle}
            </p>
          )}
          {colChapter.urduTitle && !isUr && (
            <p
              className={`font-reading-ur text-lg leading-[2.4] text-[var(--text-secondary)] py-1.5 mb-1 ${
                isRtl ? 'text-right' : 'text-left w-fit'
              }`}
            >
              {colChapter.urduTitle}
            </p>
          )}
          {colChapter.subtitle && (
            <p
              className={`text-[0.82em] text-[var(--text-secondary)] font-normal pt-1 ${
                isUr ? 'leading-[2.35] pb-2' : 'leading-relaxed'
              }`}
            >
              {colChapter.subtitle}
            </p>
          )}
        </header>

        <div className="space-y-5">
          {colChapter.blocks.map((block, bIdx) => {
            const isHighlighted = interactive && highlightedParagraphIds.has(block.id);
            const isSelected = interactive && selectedParagraphId === block.id;

            if (block.type === 'heading') {
              return (
                <h2
                  key={block.id}
                  data-paragraph-index={interactive ? bIdx : undefined}
                  className={`text-[1.22em] font-bold text-[var(--heading-color)] pt-3 ${
                    isUr ? 'leading-[2.4] pb-5 mb-3' : isAr ? 'leading-[1.85] pb-1.5' : 'leading-snug'
                  }`}
                >
                  {block.text}
                </h2>
              );
            }

            if (block.type === 'verse') {
              const verseQuote = block.verseArabic
                ? `${block.verseArabic}\n${block.text}`
                : block.text;
              return (
                <div
                  key={block.id}
                  data-paragraph-index={interactive ? bIdx : undefined}
                  onClick={(e) => {
                    if (!interactive) return;
                    e.stopPropagation();
                    setSelectedParagraphId((prev) => (prev === block.id ? null : block.id));
                  }}
                  className={`rounded-2xl bg-[var(--bg-verse)] border border-[var(--border-hairline)] px-5 py-5 sm:px-7 sm:py-6 space-y-3 ${
                    interactive ? 'cursor-pointer' : ''
                  } ${isSelected ? 'ring-1 ring-[var(--accent-primary)]/45' : ''}`}
                >
                  {block.verseArabic && (
                    <p
                      className="font-reading-ar text-center text-[1.35em] leading-[2.1] text-[var(--text-primary)]"
                      dir="rtl"
                    >
                      {block.verseArabic}
                    </p>
                  )}
                  <p className="text-center text-[0.92em] text-[var(--text-secondary)] italic">
                    {block.text}
                  </p>
                  {block.verseRef && (
                    <p
                      className="font-ui text-[11px] text-center tracking-wide text-[var(--accent-gold)]"
                      dir="ltr"
                    >
                      {block.verseRef}
                    </p>
                  )}
                  {interactive && isSelected && (
                    <div
                      className="font-ui mt-3 flex flex-wrap items-center justify-center gap-2 pt-3 border-t border-[var(--border-hairline)]"
                      dir="ltr"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onAddHighlight(verseQuote, block.id);
                          setSelectedParagraphId(null);
                        }}
                        className="min-h-[44px] px-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-xs font-medium inline-flex items-center gap-1.5 hover:border-[var(--accent-gold)] cursor-pointer"
                      >
                        <Highlighter className="w-3.5 h-3.5 text-[var(--accent-gold)]" aria-hidden="true" />
                        Highlight
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setNoteDraft('');
                          setNoteModal({ open: true, quote: verseQuote, paragraphId: block.id });
                          setSelectedParagraphId(null);
                        }}
                        className="min-h-[44px] px-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-xs font-medium inline-flex items-center gap-1.5 hover:border-[var(--accent-primary)] cursor-pointer"
                      >
                        <MessageSquarePlus className="w-3.5 h-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
                        Add Note
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          handleCopyCitation(verseQuote);
                          setSelectedParagraphId(null);
                        }}
                        className="min-h-[44px] px-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-xs font-medium inline-flex items-center gap-1.5 hover:border-[var(--accent-primary)] cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        Copy with Citation
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setQuoteModal({ open: true, quote: block.text });
                          setSelectedParagraphId(null);
                        }}
                        className="min-h-[44px] px-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-xs font-medium inline-flex items-center gap-1.5 hover:border-[var(--accent-primary)] cursor-pointer"
                      >
                        <Share2 className="w-3.5 h-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
                        Share Quote Card
                      </button>
                    </div>
                  )}
                </div>
              );
            }

            if (block.type === 'quote') {
              return (
                <blockquote
                  key={block.id}
                  data-paragraph-index={interactive ? bIdx : undefined}
                  onClick={(e) => {
                    if (!interactive) return;
                    e.stopPropagation();
                    setSelectedParagraphId((prev) => (prev === block.id ? null : block.id));
                  }}
                  className={`py-4 px-5 rounded-xl bg-[var(--bg-subtle)]/60 border border-[var(--border-hairline)] italic text-[var(--text-secondary)] ${
                    interactive ? 'cursor-pointer' : ''
                  } ${isSelected ? 'ring-1 ring-[var(--accent-primary)]/45' : ''}`}
                >
                  {block.text}
                  {interactive && isSelected && (
                    <div
                      className="font-ui not-italic mt-3 flex flex-wrap items-center gap-2 pt-2.5 border-t border-[var(--border-hairline)] text-[var(--text-primary)]"
                      dir="ltr"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onAddHighlight(block.text, block.id);
                          setSelectedParagraphId(null);
                        }}
                        className="min-h-[44px] px-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-xs font-medium inline-flex items-center gap-1.5 hover:border-[var(--accent-gold)] cursor-pointer"
                      >
                        <Highlighter className="w-3.5 h-3.5 text-[var(--accent-gold)]" aria-hidden="true" />
                        Highlight
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setNoteDraft('');
                          setNoteModal({ open: true, quote: block.text, paragraphId: block.id });
                          setSelectedParagraphId(null);
                        }}
                        className="min-h-[44px] px-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-xs font-medium inline-flex items-center gap-1.5 hover:border-[var(--accent-primary)] cursor-pointer"
                      >
                        <MessageSquarePlus className="w-3.5 h-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
                        Add Note
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          handleCopyCitation(block.text);
                          setSelectedParagraphId(null);
                        }}
                        className="min-h-[44px] px-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-xs font-medium inline-flex items-center gap-1.5 hover:border-[var(--accent-primary)] cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        Copy with Citation
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setQuoteModal({ open: true, quote: block.text });
                          setSelectedParagraphId(null);
                        }}
                        className="min-h-[44px] px-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-xs font-medium inline-flex items-center gap-1.5 hover:border-[var(--accent-primary)] cursor-pointer"
                      >
                        <Share2 className="w-3.5 h-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
                        Share Quote Card
                      </button>
                    </div>
                  )}
                </blockquote>
              );
            }

            return (
              <div
                key={block.id}
                data-paragraph-index={interactive ? bIdx : undefined}
                className={`rounded-xl px-3 py-2 -mx-3 transition-colors ${
                  isHighlighted ? 'bg-[var(--highlight-bg)] text-[var(--highlight-text)]' : ''
                } ${isSelected ? 'ring-1 ring-[var(--accent-primary)]/45 bg-[var(--bg-subtle)]/55' : ''}`}
              >
                <p
                  onClick={(e) => {
                    if (!interactive) return;
                    e.stopPropagation();
                    setSelectedParagraphId((prev) => (prev === block.id ? null : block.id));
                  }}
                  className={interactive ? 'cursor-pointer select-text' : 'select-text'}
                >
                  {block.text}{' '}
                  {interactive &&
                    block.footnoteIds?.map((fnId) => {
                      const fn = footnoteById.get(fnId);
                      if (!fn) return null;
                      return (
                        <button
                          key={fn.id}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveFootnote(fn);
                          }}
                          className="font-ui inline-flex items-center justify-center min-w-[24px] h-[24px] px-1 mx-0.5 align-super text-[11px] font-semibold rounded-md bg-[var(--accent-gold-soft)] text-[var(--accent-gold)] hover:bg-[var(--accent-gold)] hover:text-white transition-colors cursor-pointer"
                          aria-label={`Open footnote ${fn.marker}`}
                        >
                          {fn.marker}
                        </button>
                      );
                    })}
                </p>

                {/* Inline passage action toolbar */}
                {interactive && isSelected && (
                  <div
                    className="font-ui mt-3 flex flex-wrap items-center gap-2 pt-2.5 border-t border-[var(--border-hairline)]"
                    dir="ltr"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onAddHighlight(block.text, block.id);
                        setSelectedParagraphId(null);
                      }}
                      className="min-h-[44px] px-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-xs font-medium inline-flex items-center gap-1.5 hover:border-[var(--accent-gold)] cursor-pointer"
                    >
                      <Highlighter className="w-3.5 h-3.5 text-[var(--accent-gold)]" aria-hidden="true" />
                      Highlight
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setNoteDraft('');
                        setNoteModal({ open: true, quote: block.text, paragraphId: block.id });
                        setSelectedParagraphId(null);
                      }}
                      className="min-h-[44px] px-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-xs font-medium inline-flex items-center gap-1.5 hover:border-[var(--accent-primary)] cursor-pointer"
                    >
                      <MessageSquarePlus className="w-3.5 h-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
                      Add Note
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        handleCopyCitation(block.text);
                        setSelectedParagraphId(null);
                      }}
                      className="min-h-[44px] px-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-xs font-medium inline-flex items-center gap-1.5 hover:border-[var(--accent-primary)] cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      Copy with Citation
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setQuoteModal({ open: true, quote: block.text });
                        setSelectedParagraphId(null);
                      }}
                      className="min-h-[44px] px-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-xs font-medium inline-flex items-center gap-1.5 hover:border-[var(--accent-primary)] cursor-pointer"
                    >
                      <Share2 className="w-3.5 h-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
                      Share Quote Card
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {interactive && (
          <p className="font-ui text-xs text-[var(--text-muted)] pt-4 border-t border-[var(--border-hairline)]" dir="ltr">
            Tap any paragraph to highlight, add a study note, copy with citation, or create a quote card.
          </p>
        )}
      </article>
    );
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col overflow-x-clip">
      {/* Immersive auto-hiding reader top bar */}
      <header
        data-bars-visible={barsVisible ? 'true' : 'false'}
        className={`fixed top-0 left-0 right-0 z-30 bg-[var(--bg-surface)]/95 backdrop-blur-md border-b border-[var(--border-hairline)] transition-transform duration-200 ${
          barsVisible ? 'translate-y-0' : '-translate-y-full pointer-events-none'
        }`}
      >
        <div className="max-w-7xl mx-auto px-2 sm:px-6 h-14 flex items-center justify-between gap-1">
          <div className="flex items-center gap-1 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer shrink-0"
              aria-label="Back to book details"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0 hidden sm:block">
              <p className="text-xs font-semibold truncate text-[var(--text-primary)]">{book.titleEn}</p>
              <p className="text-[11px] text-[var(--text-secondary)] truncate">
                {volume.title} · {chapter.title}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-0 sm:gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setTocOpen(true)}
              className="min-w-[42px] min-h-[44px] flex items-center justify-center rounded-xl text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
              aria-label="Open table of contents"
              title="Table of Contents"
            >
              <ListTree className="w-[18px] h-[18px]" />
            </button>

            <button
              type="button"
              onClick={() => onChangeFontSize(Math.max(14, fontSizePx - 2))}
              className="min-w-[38px] min-h-[44px] flex items-center justify-center rounded-xl text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
              aria-label="Decrease font size"
            >
              A-
            </button>
            <button
              type="button"
              onClick={() => onChangeFontSize(Math.min(30, fontSizePx + 2))}
              className="min-w-[38px] min-h-[44px] flex items-center justify-center rounded-xl text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
              aria-label="Increase font size"
            >
              A+
            </button>

            <button
              type="button"
              onClick={onCycleTheme}
              className="min-w-[42px] min-h-[44px] flex items-center justify-center rounded-xl text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
              aria-label="Switch reading theme"
              title="Switch Theme"
            >
              <ThemeIcon className="w-[18px] h-[18px]" />
            </button>

            <button
              type="button"
              onClick={() =>
                onToggleBookmark(
                  chapter.blocks.find((b) => b.type === 'prose')?.text ?? chapter.title,
                  chapter.blocks[currentParagraphIdx]?.id ?? chapter.blocks[0]?.id ?? 'p0'
                )
              }
              className={`min-w-[42px] min-h-[44px] flex items-center justify-center rounded-xl cursor-pointer transition-colors ${
                isBookmarked
                  ? 'text-[var(--accent-primary)] bg-[var(--accent-primary-soft)]'
                  : 'text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
              }`}
              aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark chapter'}
            >
              {isBookmarked ? <BookmarkCheck className="w-[18px] h-[18px]" /> : <Bookmark className="w-[18px] h-[18px]" />}
            </button>

            <button
              type="button"
              onClick={() => {
                setNoteDraft('');
                setNoteModal({
                  open: true,
                  quote:
                    chapter.blocks[currentParagraphIdx]?.text ??
                    chapter.blocks.find((b) => b.type === 'prose')?.text ??
                    chapter.title,
                  paragraphId: chapter.blocks[currentParagraphIdx]?.id ?? chapter.blocks[0]?.id ?? 'p0',
                });
              }}
              className="min-w-[42px] min-h-[44px] flex items-center justify-center rounded-xl text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
              aria-label="Add study note"
              title="Add Study Note"
            >
              <MessageSquarePlus className="w-[18px] h-[18px]" />
            </button>

            {/* Desktop/tablet side-by-side compare toggle */}
            {book.volumes.length > 1 && (
              <div className="hidden md:flex items-center gap-1.5 ml-2 pl-2 border-l border-[var(--border-hairline)]">
                <button
                  type="button"
                  onClick={() => {
                    const next = !compareEnabled;
                    setCompareEnabled(next);
                    if (next && !compareVolumeId) {
                      const other = book.volumes.find((v) => v.id !== volume.id);
                      if (other) setCompareVolumeId(other.id);
                    }
                  }}
                  aria-pressed={compareEnabled}
                  className={`min-h-[38px] px-3 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                    compareEnabled
                      ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-text)]'
                      : 'bg-[var(--bg-subtle)] text-[var(--text-primary)]'
                  }`}
                >
                  <Columns2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Compare
                </button>
                {compareEnabled && (
                  <select
                    value={compareVolumeId}
                    onChange={(e) => setCompareVolumeId(e.target.value)}
                    aria-label="Choose second edition to compare"
                    className="min-h-[38px] max-w-[165px] px-2.5 rounded-lg text-xs bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[var(--text-primary)] truncate"
                  >
                    {book.volumes
                      .filter((v) => v.id !== volume.id)
                      .map((v) => (
                        <option key={v.id} value={v.id}>
                          {LANGUAGE_LABELS[v.language].label} (Vol. {v.number})
                        </option>
                      ))}
                  </select>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Mobile/narrow quick edition switcher pill bar */}
        <div
          className="md:hidden px-3 py-1.5 border-t border-[var(--border-hairline)] flex items-center justify-center gap-2"
          aria-label="Switch edition language"
        >
          {book.languages.map((lang) => {
            const active = volume.language === lang;
            return (
              <button
                key={lang}
                type="button"
                onClick={() => handleLanguageSwitch(lang)}
                aria-pressed={active}
                className={`min-h-[44px] px-4 rounded-full text-xs font-medium cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-text)]'
                    : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
                }`}
              >
                {LANGUAGE_LABELS[lang].label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main reading canvas — single tap toggles toolbar visibility */}
      <main
        className="flex-1 w-full flex flex-col items-center px-5 sm:px-8 lg:px-12 pt-36 md:pt-24 pb-28"
        onClick={(e) => {
          const target = e.target as HTMLElement;
          if (target.closest('button, a, select, input, textarea, [role="dialog"]')) return;
          setBarsVisible((v) => !v);
        }}
      >
        {compareEnabled && compareVolume && compareChapter ? (
          <div className="w-full max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-10">
            <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-6 sm:p-8 min-w-0">
              {renderColumnContent(volume, chapter, true)}
            </div>
            <div className="hidden md:block bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-6 sm:p-8 min-w-0">
              {renderColumnContent(compareVolume, compareChapter, false)}
            </div>
          </div>
        ) : (
          <div className="w-full max-w-[720px] mx-auto">
            {renderColumnContent(volume, chapter, true)}
          </div>
        )}
      </main>

      {/* Immersive auto-hiding bottom progress & chapter bar */}
      <footer
        className={`fixed bottom-0 left-0 right-0 z-20 bg-[var(--bg-surface)]/95 backdrop-blur-md border-t border-[var(--border-hairline)] pb-safe transition-transform duration-200 ${
          barsVisible ? 'translate-y-0' : 'translate-y-full pointer-events-none'
        }`}
      >
        <div className="h-[2px] w-full bg-[var(--bg-subtle)]">
          <div
            className="h-full transition-all duration-150"
            style={{ width: `${scrollPercent}%`, backgroundColor: 'var(--accent-primary)' }}
          />
        </div>
        <div className="max-w-4xl mx-auto px-3 sm:px-4 h-14 flex items-center justify-between gap-2">
          <button
            type="button"
            disabled={!prevChapter}
            onClick={() => prevChapter && onChangeChapter(volume.id, prevChapter.id, 0)}
            className="min-h-[44px] px-3 rounded-xl text-xs sm:text-sm font-medium inline-flex items-center gap-1 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] disabled:opacity-35 disabled:pointer-events-none cursor-pointer whitespace-nowrap"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            Prev Chapter
          </button>

          <span className="text-xs text-[var(--text-muted)] tabular-nums whitespace-nowrap">
            {scrollPercent}% read
          </span>

          <button
            type="button"
            disabled={!nextChapter}
            onClick={() => nextChapter && onChangeChapter(volume.id, nextChapter.id, 0)}
            className="min-h-[44px] px-3 rounded-xl text-xs sm:text-sm font-medium inline-flex items-center gap-1 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] disabled:opacity-35 disabled:pointer-events-none cursor-pointer whitespace-nowrap"
          >
            Next Chapter
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </footer>

      {/* Table of Contents Modal / Sheet */}
      <Modal open={tocOpen} onClose={() => setTocOpen(false)} title="Table of Contents" variant="sheet">
        <div className="space-y-5">
          {book.volumes.map((v) => (
            <div key={v.id} className="space-y-2">
              <p className="text-xs font-semibold text-[var(--accent-gold)]">
                {LANGUAGE_LABELS[v.language].short} · {v.title}
              </p>
              <div className="space-y-1">
                {v.chapters.map((c) => {
                  const active = c.id === chapter.id && v.id === volume.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        onChangeChapter(v.id, c.id, 0);
                        setTocOpen(false);
                      }}
                      className={`w-full text-left min-h-[44px] px-3.5 py-2.5 rounded-xl text-sm cursor-pointer ${
                        active
                          ? 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] font-semibold'
                          : 'hover:bg-[var(--bg-subtle)] text-[var(--text-primary)]'
                      }`}
                    >
                      {c.title}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </Modal>

      {/* Footnote Bottom Sheet */}
      <Modal
        open={Boolean(activeFootnote)}
        onClose={() => setActiveFootnote(null)}
        title={activeFootnote ? `Footnote ${activeFootnote.marker}` : 'Footnote'}
        variant="sheet"
      >
        {activeFootnote && (
          <p className="font-reading-en text-[17px] leading-relaxed text-[var(--text-primary)]">
            {activeFootnote.text}
          </p>
        )}
      </Modal>

      {/* Add Study Note Modal */}
      <Modal
        open={noteModal.open}
        onClose={() => setNoteModal((prev) => ({ ...prev, open: false }))}
        title="Add Study Note"
        variant="sheet"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!noteDraft.trim()) return;
            onAddNote(noteModal.quote, noteDraft.trim(), noteModal.paragraphId);
            setNoteModal((prev) => ({ ...prev, open: false }));
          }}
          className="space-y-4"
        >
          <div className="p-4 rounded-xl bg-[var(--bg-subtle)] text-xs text-[var(--text-secondary)] max-h-36 overflow-y-auto leading-relaxed break-words">
            “{noteModal.quote}”
          </div>
          <div className="space-y-1.5">
            <label htmlFor="reader-note-input" className="text-sm font-medium block">
              Your reflection or cross-reference
            </label>
            <textarea
              id="reader-note-input"
              rows={4}
              required
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              placeholder="Write your study note here..."
              className="w-full p-3.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-sm focus:border-[var(--accent-primary)] focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setNoteModal((prev) => ({ ...prev, open: false }))}
              className="min-h-[44px] px-4 rounded-xl text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 rounded-xl text-sm font-medium cursor-pointer"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--accent-primary-text)',
              }}
            >
              Save Note
            </button>
          </div>
        </form>
      </Modal>

      {/* Shareable Quote Card Modal */}
      <QuoteCardModal
        open={quoteModal.open}
        onClose={() => setQuoteModal((prev) => ({ ...prev, open: false }))}
        quote={quoteModal.quote}
        language={volume.language}
        bookTitle={book.titleEn}
        author={book.author}
        volumeTitle={volume.title}
        chapterTitle={chapter.title}
        initialTheme={theme}
        onNotify={onNotify}
      />
    </div>
  );
}
