import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCitationText,
  normalizeSmartText,
  searchLibraryContent,
  splitHighlightSegments,
} from './arabicSearch';
import { LIBRARY_CATALOG } from '../data/catalog';
import type { Book } from '../types/library';

test('normalizeSmartText strips Arabic diacritics and normalizes hamza/alif', () => {
  const vocalized = 'الرَّحْمَٰنِ الرَّحِيمِ';
  const plain = 'الرحمن الرحيم';
  assert.equal(normalizeSmartText(vocalized, true), normalizeSmartText(plain, true));
  assert.equal(normalizeSmartText('إِيمَان', true), normalizeSmartText('ايمان', true));
  assert.equal(normalizeSmartText('أَحَد', true), normalizeSmartText('احد', true));
});

test('normalizeSmartText normalizes Urdu kaf, yaa, and heh forms', () => {
  const ur = normalizeSmartText('مغفرتِ الٰہی کی رحمت', true);
  assert.ok(ur.includes(normalizeSmartText('رحمت', true)));
  assert.equal(normalizeSmartText('کرم', true), normalizeSmartText('كرم', true));
  assert.equal(normalizeSmartText('ہدایت', true), normalizeSmartText('هدايت', true));
  assert.equal(normalizeSmartText('کتابیں', true), normalizeSmartText('كتابين', true));
});

test('splitHighlightSegments preserves original Arabic diacritics while matching bare query', () => {
  const text = 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ';
  const segments = splitHighlightSegments(text, 'الرحمن', true);
  const matched = segments.filter((s) => s.matched).map((s) => s.text);
  assert.equal(matched.length, 1);
  assert.equal(matched[0], 'الرَّحْمَٰنِ'.slice(0, matched[0].length));
  assert.equal(segments.map((s) => s.text).join(''), text);
});

const sampleBook: Book = {
  id: 'bk-1',
  titleEn: 'Garden of Mercy',
  titleAr: 'رياض الرحمة',
  titleUr: 'ریاضِ رحمت',
  author: 'Al-Khatib',
  category: 'Tafsir',
  description: 'Commentary on compassion and monotheism.',
  coverColor: '#1B4D3E',
  coverAccent: '#A67C2E',
  languages: ['ar', 'en'],
  addedAt: '2026-12-01',
  volumes: [
    {
      id: 'vol-1',
      bookId: 'bk-1',
      number: 1,
      title: 'Volume 1',
      language: 'ar',
      sizeLabel: '120 KB offline',
      downloadedOffline: true,
      chapters: [
        {
          id: 'ch-1',
          number: 1,
          title: 'Chapter 1: On Mercy',
          estimatedMinutes: 5,
          blocks: [
            {
              id: 'p-1',
              type: 'prose',
              text: 'إِنَّ رَحْمَةَ اللَّهِ قَرِيبٌ مِنَ الْمُحْسِنِينَ',
            },
          ],
          footnotes: [{ id: 'fn-1', marker: '1', text: 'Refers to Surah Al-Araf.' }],
        },
      ],
    },
  ],
};

test('searchLibraryContent finds Arabic passage without diacritics in inside scope', () => {
  const hits = searchLibraryContent([sampleBook], 'رحمه الله', {
    scope: 'inside',
    smartArabicUrdu: true,
    subject: 'All',
    language: 'all',
  });
  assert.ok(hits.length >= 1);
  assert.equal(hits[0].book.id, 'bk-1');
  assert.equal(hits[0].chapter.id, 'ch-1');
});

test('isolated LIBRARY_CATALOG contains pure read-only books with valid volumes and chapters', () => {
  assert.equal(LIBRARY_CATALOG.schemaVersion, 1);
  assert.ok(Array.isArray(LIBRARY_CATALOG.books));
  assert.ok(LIBRARY_CATALOG.books.length >= 8);
  assert.ok(!('adminPin' in LIBRARY_CATALOG));
  for (const book of LIBRARY_CATALOG.books) {
    assert.ok(book.id && book.titleEn);
    assert.ok(book.volumes.length > 0);
    for (const volume of book.volumes) {
      assert.ok(volume.chapters.length > 0);
    }
  }
});

test('buildCitationText formats clean scholarly citation', () => {
  const cited = buildCitationText({
    bookTitle: 'Garden of Mercy',
    author: 'Al-Khatib',
    volumeTitle: 'Volume 1',
    chapterTitle: 'Chapter 1',
    quote: 'Mercy precedes wrath.',
  });
  assert.ok(cited.includes('"Mercy precedes wrath."'));
  assert.ok(cited.includes('Garden of Mercy, by Al-Khatib'));
});


test('normalizeSmartText folds Arabic presentation-form ligatures and keeps mixed-script search usable', () => {
  // U+FEFB is the Arabic ligature lam-alif isolated form.
  assert.equal(normalizeSmartText('\uFEFB', true), normalizeSmartText('لا', true));
  assert.equal(normalizeSmartText('﷽', true), normalizeSmartText('بسم الله الرحمن الرحيم', true));
  assert.equal(normalizeSmartText('  MERCY   رحمة  ', false), 'mercy رحمة');
});

test('search normalization treats Urdu and Arabic presentation variants consistently', () => {
  assert.equal(normalizeSmartText('ﮐﺘﺎﺏ', true), normalizeSmartText('کتاب', true));
  assert.equal(normalizeSmartText('ﻻ إِلَٰهَ إِلَّا اللَّٰهُ', true), normalizeSmartText('لا اله الا الله', true));
});
