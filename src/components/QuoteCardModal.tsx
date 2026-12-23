import { Check, Copy, Download, Loader2, Moon, Sun, Sunset } from 'lucide-react';
import { useState } from 'react';
import { Modal } from './Modal';
import type { LanguageCode, ThemeMode } from '../types/library';
import { buildCitationText } from '../utils/arabicSearch';
import { QUOTE_CARD_PALETTES, renderQuoteCardToPngBlob } from '../utils/quoteCard';

interface QuoteCardModalProps {
  open: boolean;
  onClose: () => void;
  quote: string;
  language: LanguageCode;
  bookTitle: string;
  author: string;
  volumeTitle: string;
  chapterTitle: string;
  initialTheme: ThemeMode;
  onNotify: (message: string) => void;
}

const CARD_THEMES: Array<{ id: ThemeMode; label: string; icon: typeof Sun }> = [
  { id: 'day', label: 'Day Paper', icon: Sun },
  { id: 'sepia', label: 'Warm Sepia', icon: Sunset },
  { id: 'night', label: 'Night Mode', icon: Moon },
];

export function QuoteCardModal({
  open,
  onClose,
  quote,
  language,
  bookTitle,
  author,
  volumeTitle,
  chapterTitle,
  initialTheme,
  onNotify,
}: QuoteCardModalProps) {
  const [cardTheme, setCardTheme] = useState<ThemeMode>(initialTheme);
  const [downloading, setDownloading] = useState(false);
  const [copied, setCopied] = useState(false);

  const palette = QUOTE_CARD_PALETTES[cardTheme];
  const isAr = language === 'ar';
  const isUr = language === 'ur';
  const isRtl = isAr || isUr;
  const quoteFontClass = isAr
    ? 'font-reading-ar text-xl sm:text-2xl leading-[2.05]'
    : isUr
    ? 'font-reading-ur text-lg sm:text-xl leading-[2.45]'
    : 'font-reading-en text-lg sm:text-xl leading-relaxed';

  const handleDownloadPng = async () => {
    setDownloading(true);
    try {
      const blob = await renderQuoteCardToPngBlob({
        quote,
        language,
        bookTitle,
        author,
        volumeTitle,
        chapterTitle,
        theme: cardTheme,
      });
      if (!blob) {
        onNotify('Could not render quote image on this device.');
        return;
      }
      const url = URL.createObjectURL(blob);
      const slug = bookTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${slug || 'monotheist-library'}-quote.png`;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      onNotify('Quote card PNG downloaded.');
    } finally {
      setDownloading(false);
    }
  };

  const handleCopyText = async () => {
    const formatted = buildCitationText({
      bookTitle,
      author,
      volumeTitle,
      chapterTitle,
      quote,
    });
    try {
      await navigator.clipboard.writeText(formatted);
      setCopied(true);
      onNotify('Copied quote with citation.');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      onNotify('Copy blocked by browser permissions.');
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Share Quote Card" variant="sheet" maxWidthClass="max-w-xl">
      <div className="space-y-5">
        {/* Live Quote Card Preview */}
        <div
          className="rounded-2xl p-5 sm:p-7 border relative overflow-hidden"
          style={{
            backgroundColor: palette.bg,
            borderColor: palette.border,
          }}
        >
          <div
            className="rounded-xl p-5 sm:p-6 border flex flex-col items-center text-center gap-4"
            style={{
              backgroundColor: palette.surface,
              borderColor: palette.border,
            }}
          >
            {/* Subtle library arch emblem */}
            <svg viewBox="0 0 32 32" className="w-7 h-7" fill="none" aria-hidden="true">
              <path
                d="M6.5 24.5V14.5C6.5 9.2 11.2 5.4 16 4C20.8 5.4 25.5 9.2 25.5 14.5V24.5"
                stroke={palette.gold}
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <path
                d="M9.5 14.5C11.8 14.2 14.2 14.8 16 16.2V24.2C14.2 23 11.8 22.5 9.5 22.8V14.5ZM22.5 14.5C20.2 14.2 17.8 14.8 16 16.2V24.2C17.8 23 20.2 22.5 22.5 22.8V14.5Z"
                stroke={palette.accent}
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
            </svg>

            <p
              className="text-[11px] font-semibold tracking-[0.18em] uppercase"
              style={{ color: palette.gold }}
            >
              The Monotheist Library
            </p>

            <p
              dir={isRtl ? 'rtl' : 'ltr'}
              className={`${quoteFontClass} max-h-56 overflow-y-auto px-1 w-full break-words`}
              style={{ color: palette.text }}
            >
              {isRtl ? quote.trim() : `“${quote.trim()}”`}
            </p>

            <div className="w-16 h-[1px]" style={{ backgroundColor: palette.border }} aria-hidden="true" />

            <div className="space-y-1 min-w-0 max-w-full" dir="ltr">
              <p className="font-reading-en text-base font-semibold" style={{ color: palette.accent }}>
                {bookTitle}
              </p>
              <p className="text-xs font-medium" style={{ color: palette.text }}>
                {author}
              </p>
              <p className="text-[11px] truncate" style={{ color: palette.muted }}>
                {volumeTitle} · {chapterTitle}
              </p>
            </div>
          </div>
        </div>

        {/* Card Theme Switcher */}
        <div className="space-y-2">
          <p className="text-xs font-medium text-[var(--text-muted)]">Card Theme</p>
          <div className="grid grid-cols-3 gap-2">
            {CARD_THEMES.map(({ id, label, icon: Icon }) => {
              const active = cardTheme === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setCardTheme(id)}
                  aria-pressed={active}
                  className={`min-h-[44px] px-3 rounded-xl border text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                    active
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-2.5 justify-end pt-1">
          <button
            type="button"
            onClick={handleCopyText}
            className="min-h-[44px] px-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:border-[var(--accent-primary)] text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4 text-[var(--accent-primary)]" /> : <Copy className="w-4 h-4" />}
            {copied ? 'Copied' : 'Copy Citation'}
          </button>
          <button
            type="button"
            disabled={downloading}
            onClick={handleDownloadPng}
            className="min-h-[44px] px-5 rounded-xl text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-primary-text)',
            }}
          >
            {downloading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            {downloading ? 'Preparing PNG…' : 'Download PNG'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
