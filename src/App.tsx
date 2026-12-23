import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { NavShell } from './components/NavShell';
import { getCatalogBooks, getInitialOfflineVolumeIds } from './data/catalog';
import { SEED_LIBRARY_STATE } from './data/seedLibrary';
import { BookDetailsScreen } from './screens/BookDetailsScreen';
import { HomeScreen } from './screens/HomeScreen';
import { LibraryScreen } from './screens/LibraryScreen';
import { ReaderScreen } from './screens/ReaderScreen';
import { SavedScreen } from './screens/SavedScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import type {
  AppScreen,
  LanguageCode,
  LibraryState,
  ReaderSettings,
  SubjectCategory,
  ThemeMode,
} from './types/library';
import {
  clearReaderDb,
  extractReaderRecord,
  loadPrefsFromLocalStorage,
  loadReaderRecordFromDb,
  savePrefsToLocalStorage,
  saveReaderRecordToDb,
  STORE_SCHEMA_VERSION,
  syncOfflineVolumesInDb,
  type PersistedReaderRecord,
} from './utils/offlineStore';

function getDefaultRecord(): Omit<PersistedReaderRecord, 'schemaVersion' | 'updatedAt'> {
  const catalogBooks = getCatalogBooks();
  return {
    bookmarks: SEED_LIBRARY_STATE.bookmarks,
    highlights: SEED_LIBRARY_STATE.highlights,
    notes: SEED_LIBRARY_STATE.notes,
    lastRead: SEED_LIBRARY_STATE.lastRead,
    progressByBook: SEED_LIBRARY_STATE.progressByBook,
    progressByChapter: SEED_LIBRARY_STATE.progressByChapter,
    offlineVolumeIds: getInitialOfflineVolumeIds(catalogBooks),
  };
}

function hydrateWithCatalog(
  record?: PersistedReaderRecord | null,
  settingsOverride?: ReaderSettings
): LibraryState {
  const catalogBooks = getCatalogBooks();
  const offlineSet = new Set(
    record && Array.isArray(record.offlineVolumeIds)
      ? record.offlineVolumeIds
      : getInitialOfflineVolumeIds(catalogBooks)
  );

  const books = catalogBooks.map((book) => ({
    ...book,
    volumes: book.volumes.map((volume) => ({
      ...volume,
      downloadedOffline: offlineSet.has(volume.id),
    })),
  }));

  const resolvedSettings =
    settingsOverride ?? loadPrefsFromLocalStorage(SEED_LIBRARY_STATE.settings);

  return {
    schemaVersion: STORE_SCHEMA_VERSION,
    books,
    bookmarks: record?.bookmarks ?? SEED_LIBRARY_STATE.bookmarks,
    highlights: record?.highlights ?? SEED_LIBRARY_STATE.highlights,
    notes: record?.notes ?? SEED_LIBRARY_STATE.notes,
    lastRead: record?.lastRead !== undefined ? record.lastRead : SEED_LIBRARY_STATE.lastRead,
    progressByBook: record?.progressByBook ?? SEED_LIBRARY_STATE.progressByBook,
    progressByChapter: record?.progressByChapter ?? SEED_LIBRARY_STATE.progressByChapter,
    settings: resolvedSettings,
  };
}

export default function App() {
  const [state, setState] = useState<LibraryState>(() => hydrateWithCatalog(null));
  const [dbReady, setDbReady] = useState(false);
  const [cachedOfflineBytes, setCachedOfflineBytes] = useState<number | null>(null);
  const [screen, setScreen] = useState<AppScreen>('home');
  const [activeBookId, setActiveBookId] = useState<string>(SEED_LIBRARY_STATE.books[0].id);
  const [activeVolumeId, setActiveVolumeId] = useState<string>(
    SEED_LIBRARY_STATE.books[0].volumes[0].id
  );
  const [activeChapterId, setActiveChapterId] = useState<string>(
    SEED_LIBRARY_STATE.books[0].volumes[0].chapters[0].id
  );
  const [activeParagraphIndex, setActiveParagraphIndex] = useState<number>(0);
  const [libraryQuery, setLibraryQuery] = useState('');
  const [librarySubject, setLibrarySubject] = useState('All');
  const [toast, setToast] = useState<string | null>(null);
  const isFirstThemeSync = useRef(true);

  // Hydrate reader records & cached offline volumes from IndexedDB on mount
  useEffect(() => {
    let cancelled = false;
    const defaults = getDefaultRecord();

    loadReaderRecordFromDb(defaults).then(async ({ record, cachedBytes }) => {
      if (cancelled) return;
      const hydrated = hydrateWithCatalog(record, loadPrefsFromLocalStorage(SEED_LIBRARY_STATE.settings));
      setState(hydrated);

      const offlineVolumes = hydrated.books.flatMap((book) =>
        book.volumes.filter((v) => v.downloadedOffline)
      );

      // Populate IndexedDB volume store on first visit or after legacy migration
      if (cachedBytes === 0 && offlineVolumes.length > 0) {
        const syncedBytes = await syncOfflineVolumesInDb(offlineVolumes);
        if (!cancelled) setCachedOfflineBytes(syncedBytes);
      } else {
        setCachedOfflineBytes(cachedBytes);
      }

      if (!cancelled) {
        setDbReady(true);
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  // Sync theme immediately across every element with zero staggered transition delay
  useEffect(() => {
    const root = document.documentElement;
    if (isFirstThemeSync.current) {
      isFirstThemeSync.current = false;
      root.setAttribute('data-theme', state.settings.theme);
      return;
    }

    root.setAttribute('data-theme-switching', 'true');
    root.setAttribute('data-theme', state.settings.theme);
    const raf1 = requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        root.removeAttribute('data-theme-switching');
      });
    });
    return () => {
      cancelAnimationFrame(raf1);
      root.removeAttribute('data-theme-switching');
    };
  }, [state.settings.theme]);

  // Persist tiny reader preferences in localStorage only
  useEffect(() => {
    savePrefsToLocalStorage(state.settings);
  }, [state.settings]);

  // Persist reader records (bookmarks, highlights, notes, per-book progress) in IndexedDB
  useEffect(() => {
    if (!dbReady) return;
    void saveReaderRecordToDb(extractReaderRecord(state));
  }, [
    dbReady,
    state.bookmarks,
    state.highlights,
    state.notes,
    state.lastRead,
    state.progressByBook,
    state.progressByChapter,
    state.books,
  ]);

  // Keep IndexedDB offline volume cache synchronized with downloaded volumes
  const offlineVolumeIdsKey = useMemo(
    () =>
      state.books
        .flatMap((book) => book.volumes.filter((v) => v.downloadedOffline).map((v) => v.id))
        .sort()
        .join(','),
    [state.books]
  );

  useEffect(() => {
    if (!dbReady) return;
    let cancelled = false;
    const offlineVolumes = state.books.flatMap((book) =>
      book.volumes.filter((v) => v.downloadedOffline)
    );
    syncOfflineVolumesInDb(offlineVolumes).then((bytes) => {
      if (!cancelled) setCachedOfflineBytes(bytes);
    });
    return () => {
      cancelled = true;
    };
  }, [dbReady, offlineVolumeIdsKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // Desktop keyboard shortcut: "/" jumps straight to Search
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return;
      if (screen === 'reader') return;
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName;
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        target?.isContentEditable
      ) {
        return;
      }
      if (document.querySelector('[role="dialog"]')) return;
      event.preventDefault();
      setLibraryQuery('');
      setLibrarySubject('All');
      setScreen('search');
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [screen]);

  const notify = (message: string) => {
    setToast(message);
    window.clearTimeout((window as unknown as { __libToastTimer?: number }).__libToastTimer);
    (window as unknown as { __libToastTimer?: number }).__libToastTimer = window.setTimeout(() => {
      setToast(null);
    }, 2800);
  };

  const cycleTheme = () => {
    const order: ThemeMode[] = ['day', 'sepia', 'night'];
    const next = order[(order.indexOf(state.settings.theme) + 1) % order.length];
    setState((prev) => ({ ...prev, settings: { ...prev.settings, theme: next } }));
  };

  const updateSettings = (partial: Partial<ReaderSettings>) => {
    setState((prev) => ({ ...prev, settings: { ...prev.settings, ...partial } }));
  };

  const openBookDetails = (bookId: string) => {
    setActiveBookId(bookId);
    setScreen('book-details');
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const openReader = (params: {
    bookId: string;
    volumeId: string;
    chapterId: string;
    paragraphIndex?: number;
  }) => {
    const book = state.books.find((b) => b.id === params.bookId);
    const volume = book?.volumes.find((v) => v.id === params.volumeId);
    const chapter = volume?.chapters.find((c) => c.id === params.chapterId);
    if (!book || !volume || !chapter) return;

    const savedBookProgress = state.progressByBook[book.id];
    const resolvedParagraphIndex =
      params.paragraphIndex !== undefined
        ? params.paragraphIndex
        : savedBookProgress &&
            savedBookProgress.volumeId === volume.id &&
            savedBookProgress.chapterId === chapter.id
          ? savedBookProgress.paragraphIndex
          : 0;

    setActiveBookId(book.id);
    setActiveVolumeId(volume.id);
    setActiveChapterId(chapter.id);
    setActiveParagraphIndex(resolvedParagraphIndex);
    setScreen('reader');
    setState((prev) => {
      const percent = Math.max(prev.progressByChapter[chapter.id] ?? 0, 15);
      const nextProgress = {
        bookId: book.id,
        volumeId: volume.id,
        chapterId: chapter.id,
        paragraphIndex: resolvedParagraphIndex,
        percent,
        language: volume.language,
        updatedAt: new Date().toISOString(),
      };
      return {
        ...prev,
        lastRead: nextProgress,
        progressByBook: {
          ...prev.progressByBook,
          [book.id]: nextProgress,
        },
        progressByChapter: {
          ...prev.progressByChapter,
          [chapter.id]: percent,
        },
      };
    });
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handleUpdateProgress = useCallback(
    (params: {
      bookId: string;
      volumeId: string;
      chapterId: string;
      paragraphIndex: number;
      percent: number;
      language: LanguageCode;
    }) => {
      setState((prev) => {
        const existingBook = prev.progressByBook[params.bookId];
        const existingChapterPct = prev.progressByChapter[params.chapterId] ?? 0;
        const clampedPct = Math.max(existingChapterPct, Math.min(100, Math.round(params.percent)));

        if (
          existingBook &&
          existingBook.volumeId === params.volumeId &&
          existingBook.chapterId === params.chapterId &&
          existingBook.paragraphIndex === params.paragraphIndex &&
          existingBook.percent === clampedPct &&
          prev.lastRead?.bookId === params.bookId &&
          prev.lastRead?.volumeId === params.volumeId &&
          prev.lastRead?.chapterId === params.chapterId &&
          prev.lastRead?.paragraphIndex === params.paragraphIndex
        ) {
          return prev;
        }

        const nextProgress = {
          bookId: params.bookId,
          volumeId: params.volumeId,
          chapterId: params.chapterId,
          paragraphIndex: params.paragraphIndex,
          percent: clampedPct,
          language: params.language,
          updatedAt: new Date().toISOString(),
        };

        return {
          ...prev,
          lastRead: nextProgress,
          progressByBook: {
            ...prev.progressByBook,
            [params.bookId]: nextProgress,
          },
          progressByChapter: {
            ...prev.progressByChapter,
            [params.chapterId]: clampedPct,
          },
        };
      });
    },
    []
  );

  const activeBook = useMemo(
    () => state.books.find((b) => b.id === activeBookId) ?? state.books[0],
    [state.books, activeBookId]
  );

  const activeVolume = useMemo(
    () => activeBook?.volumes.find((v) => v.id === activeVolumeId) ?? activeBook?.volumes[0],
    [activeBook, activeVolumeId]
  );

  const activeChapter = useMemo(
    () => activeVolume?.chapters.find((c) => c.id === activeChapterId) ?? activeVolume?.chapters[0],
    [activeVolume, activeChapterId]
  );

  const isCurrentBookmarked = useMemo(() => {
    if (!activeBook || !activeVolume || !activeChapter) return false;
    return state.bookmarks.some(
      (b) =>
        b.bookId === activeBook.id &&
        b.volumeId === activeVolume.id &&
        b.chapterId === activeChapter.id
    );
  }, [state.bookmarks, activeBook, activeVolume, activeChapter]);

  const highlightedParagraphIds = useMemo(() => {
    if (!activeBook || !activeChapter) return new Set<string>();
    return new Set(
      state.highlights
        .filter((h) => h.bookId === activeBook.id && h.chapterId === activeChapter.id)
        .map((h) => h.paragraphId)
    );
  }, [state.highlights, activeBook, activeChapter]);

  const handleToggleOffline = (bookId: string, volumeId: string) => {
    setState((prev) => ({
      ...prev,
      books: prev.books.map((b) =>
        b.id !== bookId
          ? b
          : {
              ...b,
              volumes: b.volumes.map((v) =>
                v.id !== volumeId ? v : { ...v, downloadedOffline: !v.downloadedOffline }
              ),
            }
      ),
    }));
    const book = state.books.find((b) => b.id === bookId);
    const vol = book?.volumes.find((v) => v.id === volumeId);
    if (vol) {
      notify(
        vol.downloadedOffline
          ? `Removed offline copy of ${vol.title}.`
          : `Saved ${vol.title} for offline reading.`
      );
    }
  };

  const handleToggleBookmark = (snippet: string, paragraphId: string) => {
    if (!activeBook || !activeVolume || !activeChapter) return;
    setState((prev) => {
      const exists = prev.bookmarks.some(
        (b) =>
          b.bookId === activeBook.id &&
          b.volumeId === activeVolume.id &&
          b.chapterId === activeChapter.id
      );
      if (exists) {
        notify('Bookmark removed.');
        return {
          ...prev,
          bookmarks: prev.bookmarks.filter(
            (b) =>
              !(
                b.bookId === activeBook.id &&
                b.volumeId === activeVolume.id &&
                b.chapterId === activeChapter.id
              )
          ),
        };
      }
      notify('Chapter bookmarked.');
      return {
        ...prev,
        bookmarks: [
          {
            id: `bm-${Date.now()}`,
            bookId: activeBook.id,
            volumeId: activeVolume.id,
            chapterId: activeChapter.id,
            paragraphId,
            language: activeVolume.language,
            snippet: snippet.slice(0, 220),
            createdAt: new Date().toISOString(),
          },
          ...prev.bookmarks,
        ],
      };
    });
  };

  const handleAddHighlight = (quote: string, paragraphId: string) => {
    if (!activeBook || !activeVolume || !activeChapter) return;
    setState((prev) => ({
      ...prev,
      highlights: [
        {
          id: `hl-${Date.now()}`,
          bookId: activeBook.id,
          volumeId: activeVolume.id,
          chapterId: activeChapter.id,
          paragraphId,
          language: activeVolume.language,
          quote,
          color: 'gold',
          createdAt: new Date().toISOString(),
        },
        ...prev.highlights,
      ],
    }));
    notify('Passage highlighted.');
  };

  const handleAddNote = (quote: string, note: string, paragraphId: string) => {
    if (!activeBook || !activeVolume || !activeChapter) return;
    setState((prev) => ({
      ...prev,
      notes: [
        {
          id: `note-${Date.now()}`,
          bookId: activeBook.id,
          volumeId: activeVolume.id,
          chapterId: activeChapter.id,
          paragraphId,
          language: activeVolume.language,
          quote,
          note,
          createdAt: new Date().toISOString(),
        },
        ...prev.notes,
      ],
    }));
    notify('Study note saved.');
  };

  const handleEditNote = (id: string, nextNote: string) => {
    setState((prev) => ({
      ...prev,
      notes: prev.notes.map((n) => (n.id === id ? { ...n, note: nextNote } : n)),
    }));
    notify('Study note updated.');
  };

  const savedCount = state.bookmarks.length + state.highlights.length + state.notes.length;

  // Fullscreen reader bypasses app chrome for serene reading focus
  if (screen === 'reader' && activeBook && activeVolume && activeChapter) {
    return (
      <>
        <ReaderScreen
          book={activeBook}
          volume={activeVolume}
          chapter={activeChapter}
          initialParagraphIndex={activeParagraphIndex}
          theme={state.settings.theme}
          fontSizePx={state.settings.fontSizePx}
          urduLineHeight={state.settings.urduLineHeight}
          isBookmarked={isCurrentBookmarked}
          highlightedParagraphIds={highlightedParagraphIds}
          onBack={() => setScreen('book-details')}
          onChangeChapter={(volId, chId, paragraphIdx) =>
            openReader({
              bookId: activeBook.id,
              volumeId: volId,
              chapterId: chId,
              paragraphIndex: paragraphIdx,
            })
          }
          onUpdateProgress={handleUpdateProgress}
          onChangeFontSize={(px) => updateSettings({ fontSizePx: px })}
          onCycleTheme={cycleTheme}
          onToggleBookmark={handleToggleBookmark}
          onAddHighlight={handleAddHighlight}
          onAddNote={handleAddNote}
          onNotify={notify}
        />
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl text-xs font-medium bg-[var(--text-primary)] text-[var(--bg-surface)] animate-fade-in whitespace-nowrap"
          >
            {toast}
          </div>
        )}
      </>
    );
  }

  return (
    <NavShell
      activeScreen={screen}
      onNavigate={(next) => {
        if (next === 'library' || next === 'search') {
          setLibraryQuery('');
          setLibrarySubject('All');
        }
        setScreen(next);
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      }}
      theme={state.settings.theme}
      onCycleTheme={cycleTheme}
      savedCount={savedCount}
    >
      {screen === 'home' && (
        <HomeScreen
          state={state}
          onSelectSubject={(subject: SubjectCategory) => {
            setLibraryQuery('');
            setLibrarySubject(subject);
            setScreen('library');
          }}
          onOpenBook={openBookDetails}
          onResumeReading={() => {
            if (state.lastRead) {
              openReader({
                bookId: state.lastRead.bookId,
                volumeId: state.lastRead.volumeId,
                chapterId: state.lastRead.chapterId,
                paragraphIndex: state.lastRead.paragraphIndex,
              });
            } else if (state.books[0]?.volumes[0]?.chapters[0]) {
              openReader({
                bookId: state.books[0].id,
                volumeId: state.books[0].volumes[0].id,
                chapterId: state.books[0].volumes[0].chapters[0].id,
              });
            }
          }}
        />
      )}

      {(screen === 'library' || screen === 'search') && (
        <LibraryScreen
          key={`${screen}-${libraryQuery}-${librarySubject}`}
          books={state.books}
          initialQuery={libraryQuery}
          initialSubject={librarySubject}
          defaultScope={screen === 'search' ? 'inside' : undefined}
          autoFocusSearch={screen === 'search'}
          smartSearchEnabled={state.settings.smartSearchEnabled}
          onToggleSmartSearch={(enabled) => updateSettings({ smartSearchEnabled: enabled })}
          onOpenBook={openBookDetails}
          onOpenReader={openReader}
        />
      )}

      {screen === 'book-details' && activeBook && (
        <BookDetailsScreen
          book={activeBook}
          progressByChapter={state.progressByChapter}
          bookProgress={state.progressByBook[activeBook.id]}
          onBack={() => setScreen('library')}
          onToggleOffline={handleToggleOffline}
          onReadChapter={openReader}
        />
      )}

      {screen === 'saved' && (
        <SavedScreen
          books={state.books}
          bookmarks={state.bookmarks}
          highlights={state.highlights}
          notes={state.notes}
          smartSearchEnabled={state.settings.smartSearchEnabled}
          onJumpToPassage={openReader}
          onDeleteBookmark={(id) => {
            setState((prev) => ({ ...prev, bookmarks: prev.bookmarks.filter((b) => b.id !== id) }));
            notify('Bookmark removed.');
          }}
          onDeleteHighlight={(id) => {
            setState((prev) => ({ ...prev, highlights: prev.highlights.filter((h) => h.id !== id) }));
            notify('Highlight removed.');
          }}
          onDeleteNote={(id) => {
            setState((prev) => ({ ...prev, notes: prev.notes.filter((n) => n.id !== id) }));
            notify('Study note deleted.');
          }}
          onEditNote={handleEditNote}
          onNotify={notify}
        />
      )}

      {screen === 'settings' && (
        <SettingsScreen
          state={state}
          cachedOfflineBytes={cachedOfflineBytes}
          onUpdateSettings={updateSettings}
          onClearLocalData={async () => {
            await clearReaderDb();
            const reset = hydrateWithCatalog(null, SEED_LIBRARY_STATE.settings);
            setState(reset);
            const defaultOfflineVols = reset.books.flatMap((book) =>
              book.volumes.filter((v) => v.downloadedOffline)
            );
            const syncedBytes = await syncOfflineVolumesInDb(defaultOfflineVols);
            setCachedOfflineBytes(syncedBytes);
            await saveReaderRecordToDb(extractReaderRecord(reset));
            notify('Local data reset to defaults.');
          }}
        />
      )}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl text-xs font-medium bg-[var(--text-primary)] text-[var(--bg-surface)] animate-fade-in whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </NavShell>
  );
}
