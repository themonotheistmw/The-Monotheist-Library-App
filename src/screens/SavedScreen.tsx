import { ArrowUpRight, Copy, Download, Pencil, Search, Trash2, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Modal } from '../components/Modal';
import type { BookmarkItem, Book, HighlightItem, StudyNoteItem } from '../types/library';
import { buildCitationText, normalizeSmartText } from '../utils/arabicSearch';

interface SavedScreenProps {
  books: Book[];
  bookmarks: BookmarkItem[];
  highlights: HighlightItem[];
  notes: StudyNoteItem[];
  smartSearchEnabled: boolean;
  onJumpToPassage: (params: { bookId: string; volumeId: string; chapterId: string }) => void;
  onDeleteBookmark: (id: string) => void;
  onDeleteHighlight: (id: string) => void;
  onDeleteNote: (id: string) => void;
  onEditNote: (id: string, nextNote: string) => void;
  onNotify: (message: string) => void;
}

export function SavedScreen({
  books,
  bookmarks,
  highlights,
  notes,
  smartSearchEnabled,
  onJumpToPassage,
  onDeleteBookmark,
  onDeleteHighlight,
  onDeleteNote,
  onEditNote,
  onNotify,
}: SavedScreenProps) {
  const [tab, setTab] = useState<'bookmarks' | 'highlights' | 'notes'>('notes');
  const [filterQuery, setFilterQuery] = useState('');
  const [editingNote, setEditingNote] = useState<StudyNoteItem | null>(null);
  const [editDraft, setEditDraft] = useState('');

  const resolveRef = (bookId: string, volumeId: string, chapterId: string) => {
    const book = books.find((b) => b.id === bookId);
    const volume = book?.volumes.find((v) => v.id === volumeId);
    const chapter = volume?.chapters.find((c) => c.id === chapterId);
    return {
      bookTitle: book?.titleEn ?? 'Unknown Book',
      author: book?.author ?? 'Unknown Author',
      volumeTitle: volume?.title ?? 'Volume',
      chapterTitle: chapter?.title ?? 'Chapter',
    };
  };

  const normQuery = useMemo(
    () => normalizeSmartText(filterQuery, smartSearchEnabled),
    [filterQuery, smartSearchEnabled]
  );

  const filteredBookmarks = useMemo(() => {
    if (!normQuery) return bookmarks;
    return bookmarks.filter((bm) => {
      const r = resolveRef(bm.bookId, bm.volumeId, bm.chapterId);
      return normalizeSmartText(`${r.bookTitle} ${r.chapterTitle} ${bm.snippet}`, smartSearchEnabled).includes(normQuery);
    });
  }, [bookmarks, normQuery, smartSearchEnabled, books]);

  const filteredHighlights = useMemo(() => {
    if (!normQuery) return highlights;
    return highlights.filter((hl) => {
      const r = resolveRef(hl.bookId, hl.volumeId, hl.chapterId);
      return normalizeSmartText(`${r.bookTitle} ${r.chapterTitle} ${hl.quote}`, smartSearchEnabled).includes(normQuery);
    });
  }, [highlights, normQuery, smartSearchEnabled, books]);

  const filteredNotes = useMemo(() => {
    if (!normQuery) return notes;
    return notes.filter((n) => {
      const r = resolveRef(n.bookId, n.volumeId, n.chapterId);
      return normalizeSmartText(`${r.bookTitle} ${r.chapterTitle} ${n.quote} ${n.note}`, smartSearchEnabled).includes(normQuery);
    });
  }, [notes, normQuery, smartSearchEnabled, books]);

  const handleCopy = async (quote: string, ref: ReturnType<typeof resolveRef>) => {
    const text = buildCitationText({ ...ref, quote });
    try {
      await navigator.clipboard.writeText(text);
      onNotify('Copied quote with citation.');
    } catch {
      onNotify('Copy blocked by browser permissions.');
    }
  };

  const handleExportNotes = () => {
    const lines: string[] = [
      '# The Monotheist Library — Study Notes & Highlights',
      `Exported: ${new Date().toLocaleDateString()}`,
      '',
    ];
    notes.forEach((n) => {
      const r = resolveRef(n.bookId, n.volumeId, n.chapterId);
      lines.push(`## ${r.bookTitle} · ${r.chapterTitle}`);
      lines.push(`> ${n.quote}`);
      lines.push('');
      lines.push(n.note);
      lines.push('');
    });
    highlights.forEach((h) => {
      const r = resolveRef(h.bookId, h.volumeId, h.chapterId);
      lines.push(`- [Highlight] ${r.bookTitle} (${r.chapterTitle}): "${h.quote}"`);
    });
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'monotheist-library-notes.md';
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Exported study notes as Markdown.');
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-reading-en text-3xl font-semibold text-[var(--heading-color)]">
            Saved & Study Notes
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            All your bookmarks, underlined passages, and personal reflections stored locally on this device.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportNotes}
          className="min-h-[44px] px-4 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] hover:border-[var(--accent-primary)] text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
        >
          <Download className="w-4 h-4 text-[var(--accent-primary)]" aria-hidden="true" />
          Export Notes
        </button>
      </header>

      {/* Quick Filter Search Bar */}
      <div className="relative">
        <Search
          className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none"
          aria-hidden="true"
        />
        <input
          type="search"
          value={filterQuery}
          onChange={(e) => setFilterQuery(e.target.value)}
          placeholder="Search your bookmarks, highlights, and notes..."
          className="w-full min-h-[46px] pl-10 pr-10 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
          aria-label="Search saved items"
        />
        {filterQuery && (
          <button
            type="button"
            onClick={() => setFilterQuery('')}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            aria-label="Clear saved search"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Segmented Tabs */}
      <div
        className="inline-flex p-1 rounded-xl bg-[var(--bg-subtle)] w-full sm:w-auto"
        role="tablist"
        aria-label="Saved categories"
      >
        {([
          { id: 'bookmarks', label: 'Bookmarks', count: filteredBookmarks.length },
          { id: 'highlights', label: 'Highlights', count: filteredHighlights.length },
          { id: 'notes', label: 'Study Notes', count: filteredNotes.length },
        ] as const).map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id)}
            className={`flex-1 sm:flex-initial min-h-[40px] px-4 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
              tab === item.id
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {item.label} <span className="text-xs text-[var(--text-muted)] ml-1">{item.count}</span>
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {tab === 'bookmarks' && (
        <div className="space-y-3">
          {filteredBookmarks.length === 0 ? (
            <EmptySaved
              label={
                normQuery
                  ? 'No bookmarks match your search query.'
                  : 'No bookmarks yet. Tap the bookmark icon inside the reader to save a passage.'
              }
            />
          ) : (
            filteredBookmarks.map((bm) => {
              const r = resolveRef(bm.bookId, bm.volumeId, bm.chapterId);
              const isRtl = bm.language === 'ar' || bm.language === 'ur';
              return (
                <article
                  key={bm.id}
                  className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-5 space-y-3"
                >
                  <p className="text-xs font-medium text-[var(--accent-primary)]">
                    {r.bookTitle} · {r.volumeTitle} · {r.chapterTitle}
                  </p>
                  <p
                    dir={isRtl ? 'rtl' : 'ltr'}
                    className={`text-[var(--text-primary)] ${
                      bm.language === 'ar'
                        ? 'font-reading-ar text-xl leading-[2]'
                        : bm.language === 'ur'
                        ? 'font-reading-ur text-lg leading-[2.3]'
                        : 'font-reading-en text-[16px] leading-relaxed'
                    }`}
                  >
                    {bm.snippet}
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-hairline)]">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onJumpToPassage(bm)}
                        className="min-h-[40px] px-3.5 rounded-xl text-xs font-medium bg-[var(--bg-subtle)] hover:bg-[var(--accent-primary)] hover:text-[var(--accent-primary-text)] inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        Jump to Passage
                        <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopy(bm.snippet, r)}
                        className="min-h-[40px] px-3.5 rounded-xl text-xs font-medium border border-[var(--border-hairline)] hover:border-[var(--accent-primary)] inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        Copy Citation
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteBookmark(bm.id)}
                      className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[var(--text-muted)] hover:text-[var(--danger)] hover:bg-[var(--danger-soft)] cursor-pointer"
                      aria-label={`Delete bookmark from ${r.chapterTitle}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </div>
      )}

      {tab === 'highlights' && (
        <div className="space-y-3">
          {filteredHighlights.length === 0 ? (
            <EmptySaved
              label={
                normQuery
                  ? 'No highlights match your search query.'
                  : 'No highlights yet. Tap any paragraph while reading to highlight it.'
              }
            />
          ) : (
            filteredHighlights.map((hl) => {
              const r = resolveRef(hl.bookId, hl.volumeId, hl.chapterId);
              return (
                <article
                  key={hl.id}
                  className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-5 space-y-3"
                >
                  <p className="text-xs font-medium text-[var(--accent-gold)]">
                    {r.bookTitle} · {r.volumeTitle} · {r.chapterTitle}
                  </p>
                  <p className="font-reading-en text-[16px] leading-relaxed p-3.5 rounded-xl bg-[var(--highlight-bg)] text-[var(--highlight-text)]">
                    “{hl.quote}”
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-hairline)]">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onJumpToPassage(hl)}
                        className="min-h-[40px] px-3.5 rounded-xl text-xs font-medium bg-[var(--bg-subtle)] hover:bg-[var(--accent-primary)] hover:text-[var(--accent-primary-text)] inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        Jump to Passage
                        <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopy(hl.quote, r)}
                        className="min-h-[40px] px-3.5 rounded-xl text-xs font-medium border border-[var(--border-hairline)] hover:border-[var(--accent-primary)] inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        Copy Citation
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteHighlight(hl.id)}
                      className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[var(--text-muted)] hover:text-[var(--danger)] hover:bg-[var(--danger-soft)] cursor-pointer"
                      aria-label={`Delete highlight from ${r.chapterTitle}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </div>
      )}

      {tab === 'notes' && (
        <div className="space-y-3">
          {filteredNotes.length === 0 ? (
            <EmptySaved
              label={
                normQuery
                  ? 'No study notes match your search query.'
                  : 'No study notes yet. Tap Add Note inside the reader to record reflections and cross-references.'
              }
            />
          ) : (
            filteredNotes.map((n) => {
              const r = resolveRef(n.bookId, n.volumeId, n.chapterId);
              return (
                <article
                  key={n.id}
                  className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-5 space-y-3"
                >
                  <p className="text-xs font-medium text-[var(--accent-primary)]">
                    {r.bookTitle} · {r.volumeTitle} · {r.chapterTitle}
                  </p>
                  <p className="text-xs text-[var(--text-secondary)] italic bg-[var(--bg-subtle)]/65 rounded-xl p-3 leading-relaxed">
                    “{n.quote}”
                  </p>
                  <p className="text-[15px] leading-relaxed text-[var(--text-primary)]">{n.note}</p>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-hairline)]">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onJumpToPassage(n)}
                        className="min-h-[40px] px-3.5 rounded-xl text-xs font-medium bg-[var(--bg-subtle)] hover:bg-[var(--accent-primary)] hover:text-[var(--accent-primary-text)] inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        Jump to Passage
                        <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingNote(n);
                          setEditDraft(n.note);
                        }}
                        className="min-h-[40px] px-3.5 rounded-xl text-xs font-medium border border-[var(--border-hairline)] hover:border-[var(--accent-primary)] inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopy(n.quote, r)}
                        className="min-h-[40px] px-3.5 rounded-xl text-xs font-medium border border-[var(--border-hairline)] hover:border-[var(--accent-primary)] inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        Copy Citation
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteNote(n.id)}
                      className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[var(--text-muted)] hover:text-[var(--danger)] hover:bg-[var(--danger-soft)] cursor-pointer"
                      aria-label={`Delete note from ${r.chapterTitle}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </div>
      )}

      {/* Edit Study Note Modal */}
      <Modal
        open={Boolean(editingNote)}
        onClose={() => setEditingNote(null)}
        title="Edit Study Note"
      >
        {editingNote && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!editDraft.trim()) return;
              onEditNote(editingNote.id, editDraft.trim());
              setEditingNote(null);
            }}
            className="space-y-4"
          >
            <div className="p-3.5 rounded-xl bg-[var(--bg-subtle)] text-xs text-[var(--text-secondary)] max-h-32 overflow-y-auto leading-relaxed">
              “{editingNote.quote}”
            </div>
            <div>
              <label htmlFor="edit-study-note-input" className="text-sm font-medium block mb-1.5">
                Update your reflection
              </label>
              <textarea
                id="edit-study-note-input"
                rows={4}
                required
                value={editDraft}
                onChange={(e) => setEditDraft(e.target.value)}
                className="w-full p-3.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-sm focus:border-[var(--accent-primary)] focus:outline-none"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingNote(null)}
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
                Save Changes
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}

function EmptySaved({ label }: { label: string }) {
  return (
    <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-8 text-center">
      <p className="text-sm text-[var(--text-secondary)]">{label}</p>
    </div>
  );
}
