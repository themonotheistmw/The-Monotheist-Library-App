import type { LanguageCode, ThemeMode } from '../types/library';

export interface QuoteCardInput {
  quote: string;
  language: LanguageCode;
  bookTitle: string;
  author: string;
  volumeTitle: string;
  chapterTitle: string;
  theme: ThemeMode;
}

export interface QuoteCardPalette {
  bg: string;
  surface: string;
  border: string;
  accent: string;
  gold: string;
  text: string;
  muted: string;
}

export const QUOTE_CARD_PALETTES: Record<ThemeMode, QuoteCardPalette> = {
  day: {
    bg: '#F8F5EE',
    surface: '#FFFFFF',
    border: '#DDD3BC',
    accent: '#1B4D3E',
    gold: '#9A7024',
    text: '#1F2421',
    muted: '#5D655E',
  },
  sepia: {
    bg: '#F2E8D5',
    surface: '#FAF3E3',
    border: '#CEBC9B',
    accent: '#1D4E3F',
    gold: '#8C6220',
    text: '#2D2418',
    muted: '#6B5941',
  },
  night: {
    bg: '#111513',
    surface: '#19201D',
    border: '#32403A',
    accent: '#78CEB1',
    gold: '#DBB768',
    text: '#F2EEE4',
    muted: '#A6ABA0',
  },
};

export function wrapCanvasLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().replace(/\s+/g, ' ').split(' ').filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

export async function renderQuoteCardToPngBlob(input: QuoteCardInput): Promise<Blob | null> {
  if (typeof document === 'undefined') return null;

  try {
    await document.fonts.ready;
  } catch {
    // Proceed cleanly even if fonts API rejects
  }

  const width = 1080;
  const height = 1080;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const palette = QUOTE_CARD_PALETTES[input.theme];
  const isAr = input.language === 'ar';
  const isUr = input.language === 'ur';
  const isRtl = isAr || isUr;

  // Outer warm canvas background
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, width, height);

  // Inner serene framed card
  const pad = 64;
  ctx.fillStyle = palette.surface;
  ctx.beginPath();
  ctx.roundRect(pad, pad, width - pad * 2, height - pad * 2, 28);
  ctx.fill();
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 3;
  ctx.stroke();

  // Delicate secondary gold hairline frame
  ctx.strokeStyle = palette.gold;
  ctx.globalAlpha = 0.42;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(pad + 20, pad + 20, width - (pad + 20) * 2, height - (pad + 20) * 2, 20);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Minimal open-book arch emblem at top center
  const cx = width / 2;
  const emblemY = 148;
  ctx.strokeStyle = palette.gold;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(cx - 24, emblemY + 22);
  ctx.lineTo(cx - 24, emblemY + 2);
  ctx.quadraticCurveTo(cx - 24, emblemY - 20, cx, emblemY - 28);
  ctx.quadraticCurveTo(cx + 24, emblemY - 20, cx + 24, emblemY + 2);
  ctx.lineTo(cx + 24, emblemY + 22);
  ctx.stroke();

  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(cx - 17, emblemY + 17);
  ctx.lineTo(cx - 17, emblemY + 1);
  ctx.quadraticCurveTo(cx - 8, emblemY - 1, cx, emblemY + 5);
  ctx.lineTo(cx, emblemY + 21);
  ctx.quadraticCurveTo(cx - 8, emblemY + 15, cx - 17, emblemY + 17);
  ctx.moveTo(cx + 17, emblemY + 17);
  ctx.lineTo(cx + 17, emblemY + 1);
  ctx.quadraticCurveTo(cx + 8, emblemY - 1, cx, emblemY + 5);
  ctx.lineTo(cx, emblemY + 21);
  ctx.quadraticCurveTo(cx + 8, emblemY + 15, cx + 17, emblemY + 17);
  ctx.stroke();

  // Subtle decorative brand label
  ctx.font = '600 18px "Inter", sans-serif';
  ctx.fillStyle = palette.gold;
  ctx.textAlign = 'center';
  ctx.direction = 'ltr';
  ctx.fillText('THE MONOTHEIST LIBRARY', cx, 212);

  // Main quote typography tailored by script
  const quoteMaxW = width - 250;
  const trimmedQuote = input.quote.trim();
  const baseFontFamily = isAr
    ? '"Amiri", "Noto Naskh Arabic", serif'
    : isUr
    ? '"Noto Nastaliq Urdu", "Noto Naskh Arabic", serif'
    : '"Newsreader", Georgia, serif';

  let fontSize = isAr ? 48 : isUr ? 38 : trimmedQuote.length > 260 ? 34 : 40;
  let lineHeight = isUr ? Math.round(fontSize * 2.2) : isAr ? Math.round(fontSize * 1.9) : Math.round(fontSize * 1.55);

  const displayText = isRtl ? trimmedQuote : `“${trimmedQuote}”`;
  ctx.direction = isRtl ? 'rtl' : 'ltr';
  ctx.textAlign = 'center';
  ctx.font = `400 ${fontSize}px ${baseFontFamily}`;
  let lines = wrapCanvasLines(ctx, displayText, quoteMaxW);

  // Shrink slightly if passage is long so nothing ever clips vertically
  const maxQuoteHeight = 520;
  while (lines.length * lineHeight > maxQuoteHeight && fontSize > 22) {
    fontSize -= 2;
    lineHeight = isUr ? Math.round(fontSize * 2.2) : isAr ? Math.round(fontSize * 1.85) : Math.round(fontSize * 1.5);
    ctx.font = `400 ${fontSize}px ${baseFontFamily}`;
    lines = wrapCanvasLines(ctx, displayText, quoteMaxW);
  }

  const maxLines = Math.max(1, Math.floor(maxQuoteHeight / lineHeight));
  if (lines.length > maxLines) {
    lines = lines.slice(0, maxLines);
    lines[lines.length - 1] = `${lines[lines.length - 1].replace(/[.,;:\s]+$/, '')}…`;
  }

  const quoteAreaCenterY = 510;
  const totalHeight = lines.length * lineHeight;
  let y = quoteAreaCenterY - totalHeight / 2 + lineHeight * 0.62;

  ctx.fillStyle = palette.text;
  for (const line of lines) {
    ctx.fillText(line, cx, y);
    y += lineHeight;
  }

  // Divider above citation footer
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cx - 110, 818);
  ctx.lineTo(cx + 110, 818);
  ctx.stroke();

  // Reference footer
  ctx.direction = 'ltr';
  ctx.textAlign = 'center';
  ctx.fillStyle = palette.accent;
  ctx.font = '600 28px "Newsreader", Georgia, serif';
  ctx.fillText(input.bookTitle, cx, 868);

  ctx.fillStyle = palette.text;
  ctx.font = '500 20px "Inter", sans-serif';
  ctx.fillText(input.author, cx, 904);

  ctx.fillStyle = palette.muted;
  ctx.font = '400 18px "Inter", sans-serif';
  const refLine = `${input.volumeTitle} · ${input.chapterTitle}`;
  ctx.fillText(refLine.length > 74 ? `${refLine.slice(0, 72)}…` : refLine, cx, 940);

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png');
  });
}
