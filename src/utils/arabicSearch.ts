import type {
  Book,
  Chapter,
  LanguageCode,
  LibraryState,
  Volume,
} from '../types/library';

/**
 * Strips Arabic/Urdu diacritics (tashkeel, harakat, tatweel) and normalizes
 * hamza/alif/yaa/taa marbuta variants so scholarly searches match regardless of
 * vocalization marks or orthographic differences.
 */
export function normalizeSmartText(input: string, smartArabicUrdu: boolean): string {
  // NFKC also folds Arabic presentation forms and compatibility ligatures for search.
  const lowered = input.toLowerCase().normalize('NFKC');
  if (!smartArabicUrdu) {
    return lowered.replace(/\s+/g, ' ').trim();
  }

  return (
    lowered
      // Arabic diacritics & Qur'anic annotation marks (harakat, sukun, shadda, maddah, dagger alif, etc.)
      .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
      // Tatweel / kashida
      .replace(/\u0640/g, '')
      // Alif variants -> bare alif
      .replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627')
      // Hamza on waw / yaa -> base letter or hamza
      .replace(/\u0624/g, '\u0648')
      .replace(/\u0626/g, '\u064A')
      // Standalone hamza normalization
      .replace(/\u0621/g, '')
      // Alif maqsura / Urdu choti ye / Farsi ye -> Arabic yaa
      .replace(/[\u0649\u06CC\u06D2]/g, '\u064A')
      // Urdu kaf -> Arabic kaf
      .replace(/\u06A9/g, '\u0643')
      // Urdu heh variants & taa marbuta -> Arabic haa
      .replace(/[\u0629\u06C1\u06C2\u06BE\u06D5]/g, '\u0647')
      // Collapse Urdu noon ghunna -> noon
      .replace(/\u06BA/g, '\u0646')
      .replace(/\s+/g, ' ')
      .trim()
  );
}

export interface TextSegment {
  text: string;
  matched: boolean;
}

/**
 * Splits original text into matched/unmatched segments while preserving all
 * original Arabic/Urdu diacritics and casing in the rendered output.
 */
export function splitHighlightSegments(
  text: string,
  query: string,
  smartArabicUrdu: boolean
): TextSegment[] {
  const trimmedQuery = normalizeSmartText(query, smartArabicUrdu);
  if (!trimmedQuery) {
    return [{ text, matched: false }];
  }

  // Build normalized string plus mapping back to original UTF-16 code unit index
  const normChars: string[] = [];
  const origStartIdx: number[] = [];
  const origEndIdx: number[] = [];

  for (let i = 0; i < text.length; ) {
    const codePoint = text.codePointAt(i);
    if (codePoint === undefined) break;
    const ch = String.fromCodePoint(codePoint);
    const nextI = i + ch.length;
    const mapped = smartArabicUrdu ? normalizeSmartText(ch, true) : ch.toLowerCase();

    if (mapped.length > 0) {
      for (let m = 0; m < mapped.length; m++) {
        normChars.push(mapped[m]);
        origStartIdx.push(i);
        origEndIdx.push(nextI);
      }
    }
    i = nextI;
  }

  const normText = normChars.join('');
  const trailingDiacriticRegex = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/;
  const ranges: Array<[number, number]> = [];
  let cursor = 0;

  while (cursor < normText.length) {
    const found = normText.indexOf(trimmedQuery, cursor);
    if (found === -1) break;
    const endNorm = found + trimmedQuery.length - 1;
    const start = origStartIdx[found];
    let end = origEndIdx[endNorm];
    // Include any trailing combining diacritics attached to the last matched letter
    while (end < text.length && trailingDiacriticRegex.test(text[end])) {
      end += 1;
    }
    if (ranges.length > 0 && start <= ranges[ranges.length - 1][1]) {
      ranges[ranges.length - 1][1] = Math.max(ranges[ranges.length - 1][1], end);
    } else {
      ranges.push([start, end]);
    }
    cursor = found + Math.max(1, trimmedQuery.length);
  }

  if (ranges.length === 0) {
    return [{ text, matched: false }];
  }

  const segments: TextSegment[] = [];
  let pos = 0;
  for (const [start, end] of ranges) {
    if (start > pos) {
      segments.push({ text: text.slice(pos, start), matched: false });
    }
    segments.push({ text: text.slice(start, end), matched: true });
    pos = end;
  }
  if (pos < text.length) {
    segments.push({ text: text.slice(pos), matched: false });
  }
  return segments;
}

export interface SearchHit {
  id: string;
  book: Book;
  volume: Volume;
  chapter: Chapter;
  paragraphId: string;
  paragraphIndex: number;
  snippet: string;
  language: LanguageCode;
  matchType: 'title' | 'body';
}

export function extractSnippet(text: string, query: string, smartArabicUrdu: boolean, maxLen = 190): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  const normQuery = normalizeSmartText(query, smartArabicUrdu);
  if (!normQuery) return `${clean.slice(0, maxLen).trim()}…`;

  const segments = splitHighlightSegments(clean, query, smartArabicUrdu);
  const firstMatchIdx = segments.findIndex((s) => s.matched);
  if (firstMatchIdx === -1) return `${clean.slice(0, maxLen).trim()}…`;

  let charPos = 0;
  for (let i = 0; i < firstMatchIdx; i++) charPos += segments[i].text.length;

  let start = Math.max(0, charPos - 65);
  if (start > 0) {
    const nextSpace = clean.indexOf(' ', start);
    if (nextSpace !== -1 && nextSpace < charPos) start = nextSpace + 1;
  }
  let end = Math.min(clean.length, start + maxLen);
  if (end < clean.length) {
    const prevSpace = clean.lastIndexOf(' ', end);
    if (prevSpace > start + 60) end = prevSpace;
  }
  const prefix = start > 0 ? '…' : '';
  const suffix = end < clean.length ? '…' : '';
  return `${prefix}${clean.slice(start, end).trim()}${suffix}`;
}

export function searchLibraryContent(
  books: Book[],
  query: string,
  options: {
    scope: 'titles' | 'inside';
    smartArabicUrdu: boolean;
    subject: string;
    language: 'all' | LanguageCode;
  }
): SearchHit[] {
  const normQuery = normalizeSmartText(query, options.smartArabicUrdu);
  if (!normQuery) return [];

  const hits: SearchHit[] = [];

  for (const book of books) {
    if (options.subject !== 'All' && book.category !== options.subject) continue;
    if (options.language !== 'all' && !book.languages.includes(options.language)) continue;

    if (options.scope === 'titles') {
      const bookMeta = `${book.titleEn} ${book.titleAr} ${book.titleUr} ${book.author} ${book.category} ${book.description}`;
      if (normalizeSmartText(bookMeta, options.smartArabicUrdu).includes(normQuery)) {
        const firstVol = book.volumes.find((v) => options.language === 'all' || v.language === options.language) ?? book.volumes[0];
        const firstChap = firstVol?.chapters[0];
        if (firstVol && firstChap) {
          hits.push({
            id: `title-${book.id}`,
            book,
            volume: firstVol,
            chapter: firstChap,
            paragraphId: firstChap.blocks[0]?.id ?? 'p0',
            paragraphIndex: 0,
            snippet: book.description,
            language: firstVol.language,
            matchType: 'title',
          });
        }
      }
    }

    for (const volume of book.volumes) {
      if (options.language !== 'all' && volume.language !== options.language) continue;
      for (const chapter of volume.chapters) {
        const chMeta = `${chapter.title} ${chapter.arabicTitle ?? ''} ${chapter.subtitle ?? ''}`;
        if (normalizeSmartText(chMeta, options.smartArabicUrdu).includes(normQuery)) {
          if (options.scope === 'titles' || hits.length < 60) {
            const matchedSubtitle =
              chapter.subtitle &&
              normalizeSmartText(chapter.subtitle, options.smartArabicUrdu).includes(normQuery)
                ? chapter.subtitle
                : normalizeSmartText(chapter.title, options.smartArabicUrdu).includes(normQuery)
                ? chapter.title
                : chapter.blocks[0]?.text ?? chapter.title;
            hits.push({
              id: `ch-${book.id}-${volume.id}-${chapter.id}`,
              book,
              volume,
              chapter,
              paragraphId: chapter.blocks[0]?.id ?? 'p0',
              paragraphIndex: 0,
              snippet: matchedSubtitle,
              language: volume.language,
              matchType: 'title',
            });
          }
        }

        if (options.scope === 'inside') {
          chapter.blocks.forEach((block, pIdx) => {
            const searchable = `${block.text} ${block.verseArabic ?? ''}`;
            if (normalizeSmartText(searchable, options.smartArabicUrdu).includes(normQuery)) {
              const sourceText = normalizeSmartText(block.text, options.smartArabicUrdu).includes(normQuery)
                ? block.text
                : block.verseArabic ?? block.text;
              hits.push({
                id: `b-${book.id}-${volume.id}-${chapter.id}-${block.id}`,
                book,
                volume,
                chapter,
                paragraphId: block.id,
                paragraphIndex: pIdx,
                snippet: extractSnippet(sourceText, query, options.smartArabicUrdu),
                language: volume.language,
                matchType: 'body',
              });
            }
          });
          chapter.footnotes.forEach((fn) => {
            if (normalizeSmartText(fn.text, options.smartArabicUrdu).includes(normQuery)) {
              const fnPrefix = volume.language === 'ar' ? `حاشية ${fn.marker}` : volume.language === 'ur' ? `حاشیہ ${fn.marker}` : `Footnote ${fn.marker}`;
              hits.push({
                id: `fn-${book.id}-${volume.id}-${chapter.id}-${fn.id}`,
                book,
                volume,
                chapter,
                paragraphId: chapter.blocks[0]?.id ?? 'p0',
                paragraphIndex: 0,
                snippet: `${fnPrefix}: ${extractSnippet(fn.text, query, options.smartArabicUrdu)}`,
                language: volume.language,
                matchType: 'body',
              });
            }
          });
        }
      }
    }
  }

  return hits.slice(0, 60);
}

export function buildCitationText(params: {
  bookTitle: string;
  author: string;
  volumeTitle: string;
  chapterTitle: string;
  quote?: string;
}): string {
  const ref = `${params.bookTitle}, by ${params.author} (${params.volumeTitle} · ${params.chapterTitle}) — The Monotheist Library`;
  if (!params.quote?.trim()) return ref;
  return `"${params.quote.trim()}"\n— ${ref}`;
}

export function computeUtf8Bytes(value: unknown): number {
  const str = JSON.stringify(value);
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(str).length;
  }
  return str.length * 2;
}

export function formatByteSize(bytes: number, suffix = ''): string {
  const kb = bytes / 1024;
  if (kb >= 1024) {
    return `${(kb / 1024).toFixed(2)} MB${suffix}`;
  }
  const roundedKb = Math.max(1, Math.round(kb * 10) / 10);
  return `${Number.isInteger(roundedKb) ? roundedKb : roundedKb.toFixed(1)} KB${suffix}`;
}

export function computeLibraryStats(state: LibraryState) {
  let totalVolumes = 0;
  let totalChapters = 0;
  let offlineBytes = 0;

  for (const book of state.books) {
    totalVolumes += book.volumes.length;
    for (const vol of book.volumes) {
      totalChapters += vol.chapters.length;
      if (vol.downloadedOffline) {
        offlineBytes += computeUtf8Bytes(vol);
      }
    }
  }

  return {
    books: state.books.length,
    volumes: totalVolumes,
    chapters: totalChapters,
    bookmarks: state.bookmarks.length,
    highlights: state.highlights.length,
    notes: state.notes.length,
    offlineBytes,
    offlineLabel: offlineBytes === 0 ? '0 KB' : formatByteSize(offlineBytes),
    offlineKB: Math.max(0, Math.round(offlineBytes / 1024)),
  };
}

export function estimateVolumeSizeLabel(volume: Pick<Volume, 'chapters'> | Volume): string {
  const bytes = computeUtf8Bytes(volume);
  return formatByteSize(bytes, ' offline');
}
