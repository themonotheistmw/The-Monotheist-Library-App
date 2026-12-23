interface BrandMarkProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/**
 * Unmistakable library emblem: an open book beneath a classical pointed arch,
 * representing pure text scholarship and calm reading.
 */
export function BrandMark({ size = 'md', className = '' }: BrandMarkProps) {
  const containerClass =
    size === 'sm'
      ? 'w-8 h-8 rounded-lg'
      : size === 'lg'
      ? 'w-16 h-16 rounded-2xl'
      : 'w-10 h-10 rounded-xl';

  const iconClass =
    size === 'sm' ? 'w-5 h-5' : size === 'lg' ? 'w-10 h-10' : 'w-6 h-6';

  return (
    <span
      className={`${containerClass} inline-flex items-center justify-center shrink-0 ${className}`}
      style={{
        backgroundColor: 'var(--accent-primary)',
        color: 'var(--accent-primary-text)',
      }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 32 32" className={iconClass} fill="none">
        {/* Classical library reading-room arch */}
        <path
          d="M6.5 24.5V14.5C6.5 9.2 11.2 5.4 16 4C20.8 5.4 25.5 9.2 25.5 14.5V24.5"
          stroke="var(--accent-gold)"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.95"
        />
        {/* Open book left & right pages */}
        <path
          d="M9.5 14.5C11.8 14.2 14.2 14.8 16 16.2V24.2C14.2 23 11.8 22.5 9.5 22.8V14.5Z"
          stroke="currentColor"
          strokeWidth="1.65"
          strokeLinejoin="round"
          fill="currentColor"
          fillOpacity="0.14"
        />
        <path
          d="M22.5 14.5C20.2 14.2 17.8 14.8 16 16.2V24.2C17.8 23 20.2 22.5 22.5 22.8V14.5Z"
          stroke="currentColor"
          strokeWidth="1.65"
          strokeLinejoin="round"
          fill="currentColor"
          fillOpacity="0.14"
        />
        {/* Subtle horizontal shelf/plinth beneath the open book */}
        <path
          d="M5.5 26.2H26.5"
          stroke="var(--accent-gold)"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        {/* Page text lines */}
        <path d="M11.6 17.7H14.1M11.6 20.2H14.1" stroke="currentColor" strokeWidth="1.15" strokeLinecap="round" opacity="0.78" />
        <path d="M17.9 17.7H20.4M17.9 20.2H20.4" stroke="currentColor" strokeWidth="1.15" strokeLinecap="round" opacity="0.78" />
        {/* Tiny antique gold bookmark finial */}
        <circle cx="16" cy="10.6" r="1.5" fill="var(--accent-gold)" />
      </svg>
    </span>
  );
}
