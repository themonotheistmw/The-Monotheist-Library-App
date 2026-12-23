import { useMemo } from 'react';
import type { Book } from '../types/library';
import { sanitizeSvgString } from '../utils/svgLayers';

interface BookCoverProps {
  book: Book;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function BookCover({ book, size = 'md', className = '' }: BookCoverProps) {
  const safeCustomSvg = useMemo(() => {
    if (!book.customCoverSvg) return null;
    return sanitizeSvgString(book.customCoverSvg);
  }, [book.customCoverSvg]);

  const sizeClass =
    size === 'sm'
      ? 'w-16 h-22 rounded-lg'
      : size === 'lg'
      ? 'w-44 h-60 sm:w-52 sm:h-72 rounded-2xl'
      : 'w-full aspect-[3/4] rounded-xl';

  if (safeCustomSvg) {
    return (
      <div
        className={`relative overflow-hidden shrink-0 border border-[var(--border-hairline)] bg-[var(--bg-surface)] ${sizeClass} ${className}`}
        aria-label={`${book.titleEn} cover`}
      >
        <div
          className="w-full h-full [&>svg]:w-full [&>svg]:h-full [&>svg]:block"
          dangerouslySetInnerHTML={{ __html: safeCustomSvg }}
        />
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden shrink-0 flex flex-col justify-between select-none ${sizeClass} ${className}`}
      style={{
        backgroundColor: book.coverColor,
        color: '#FAF6EE',
      }}
      aria-label={`${book.titleEn} cover`}
    >
      {/* Subtle cloth spine shadow */}
      <div
        className="absolute inset-y-0 left-0 w-[10%] pointer-events-none"
        style={{ backgroundColor: 'rgba(0, 0, 0, 0.2)' }}
      />
      {/* Hairline inner ornamental border */}
      <div
        className={`relative z-10 flex flex-col justify-between h-full ${
          size === 'sm' ? 'p-1.5 pl-2.5' : size === 'lg' ? 'p-4 pl-6' : 'p-3.5 pl-5'
        }`}
      >
        <div
          className="flex flex-col justify-between h-full rounded-[6px] border"
          style={{
            borderColor: `${book.coverAccent}88`,
            padding: size === 'sm' ? '4px' : size === 'lg' ? '14px 12px' : '10px 9px',
          }}
        >
          {/* Minimal 8-point geometric star mark */}
          <div className="flex items-center justify-center">
            <svg
              viewBox="0 0 24 24"
              className={size === 'sm' ? 'w-3 h-3' : size === 'lg' ? 'w-7 h-7' : 'w-5 h-5'}
              fill="none"
              aria-hidden="true"
            >
              <rect x="6" y="6" width="12" height="12" stroke={book.coverAccent} strokeWidth="1.2" opacity="0.9" />
              <rect
                x="6"
                y="6"
                width="12"
                height="12"
                stroke={book.coverAccent}
                strokeWidth="1.2"
                opacity="0.9"
                transform="rotate(45 12 12)"
              />
              <circle cx="12" cy="12" r="2.2" fill={book.coverAccent} opacity="0.8" />
            </svg>
          </div>

          <div className="text-center my-auto px-1">
            {size === 'sm' ? (
              <p
                className="font-reading-ar text-base leading-none"
                style={{ color: book.coverAccent }}
                aria-hidden="true"
              >
                {book.titleAr.trim().split(/\s+/)[0]}
              </p>
            ) : (
              <>
                <p
                  className={`font-reading-ar leading-snug mb-1.5 ${
                    size === 'lg' ? 'text-xl' : 'text-base'
                  }`}
                  style={{ color: book.coverAccent }}
                >
                  {book.titleAr}
                </p>
                <p
                  className={`font-reading-en font-semibold leading-tight line-clamp-3 ${
                    size === 'lg' ? 'text-lg' : 'text-sm'
                  }`}
                  style={{ color: '#FAF6EE' }}
                >
                  {book.titleEn}
                </p>
              </>
            )}
          </div>

          <div className="text-center">
            {size !== 'sm' && (
              <p
                className={`leading-tight opacity-85 px-1 ${
                  size === 'lg' ? 'text-[10.5px] tracking-wide' : 'text-[9.5px] line-clamp-2'
                }`}
                style={{ color: book.coverAccent }}
              >
                {book.author.split('(')[0].trim()}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
