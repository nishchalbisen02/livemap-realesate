/** Haathi = elephant. A solid, geometric head mark that stays legible at 20px. */
export function HaathiMark({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true" fill="none">
      <g fill="currentColor">
        {/* ears */}
        <ellipse cx="10.5" cy="21" rx="9" ry="11.5" opacity=".55" />
        <ellipse cx="37.5" cy="21" rx="9" ry="11.5" opacity=".55" />
        {/* head */}
        <path d="M24 6.5c-6.9 0-11.5 4.7-11.5 11v6.2c0 6.3 4.6 11 11.5 11s11.5-4.7 11.5-11v-6.2c0-6.3-4.6-11-11.5-11Z" />
        {/* tusks */}
        <path d="M17.6 29.8c-2.2 2.1-3.6 4.4-4.2 7 1.9-1.1 3.7-2.8 5.4-5.1l-1.2-1.9Z" opacity=".8" />
        <path d="M30.4 29.8c2.2 2.1 3.6 4.4 4.2 7-1.9-1.1-3.7-2.8-5.4-5.1l1.2-1.9Z" opacity=".8" />
        {/* trunk */}
        <path d="M20.6 26.5c0 6-.6 10 .9 13.6 1 2.5 4 2.5 5 0 1.5-3.6.9-7.6.9-13.6h-6.8Z" />
      </g>
      {/* eyes punched out */}
      <circle cx="19.4" cy="19.5" r="1.9" fill="var(--color-ink-950)" />
      <circle cx="28.6" cy="19.5" r="1.9" fill="var(--color-ink-950)" />
    </svg>
  );
}

export function LogoLockup({
  className = '',
  markClass = 'h-9 w-9',
  invert = false,
}: {
  className?: string;
  markClass?: string;
  invert?: boolean;
}) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <HaathiMark className={`${markClass} ${invert ? 'text-gold-400' : 'text-ink-900'}`} />
      <span className="leading-none">
        <span
          className={`block text-[17px] font-bold tracking-tight ${
            invert ? 'text-white' : 'text-ink-900'
          }`}
        >
          Haathi<span className="text-gold-500"> Home</span>
        </span>
        <span
          className={`block text-[9px] font-semibold uppercase tracking-[0.18em] ${
            invert ? 'text-ink-400' : 'text-ink-500'
          }`}
        >
          Next-Gen Plot Viewer
        </span>
      </span>
    </span>
  );
}
