import { splitHighlightSegments } from '../utils/arabicSearch';

interface HighlightedTextProps {
  text: string;
  query: string;
  smartArabicUrdu: boolean;
  className?: string;
}

export function HighlightedText({
  text,
  query,
  smartArabicUrdu,
  className = '',
}: HighlightedTextProps) {
  const segments = splitHighlightSegments(text, query, smartArabicUrdu);
  return (
    <span className={className}>
      {segments.map((seg, idx) =>
        seg.matched ? (
          <mark key={idx} className="lib-highlight">
            {seg.text}
          </mark>
        ) : (
          <span key={idx}>{seg.text}</span>
        )
      )}
    </span>
  );
}
