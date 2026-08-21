/** Small inline icon set — no icon library dependency. */

type P = { className?: string };
const base = 'h-[18px] w-[18px]';

const S = ({ children, className }: P & { children: React.ReactNode }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.8}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className ?? base}
    aria-hidden="true"
  >
    {children}
  </svg>
);

export const IconSearch = (p: P) => (
  <S {...p}>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </S>
);

export const IconClose = (p: P) => (
  <S {...p}>
    <path d="M18 6 6 18M6 6l12 12" />
  </S>
);

export const IconMenu = (p: P) => (
  <S {...p}>
    <path d="M4 7h16M4 12h16M4 17h16" />
  </S>
);

export const IconPlus = (p: P) => (
  <S {...p}>
    <path d="M12 5v14M5 12h14" />
  </S>
);

export const IconMinus = (p: P) => (
  <S {...p}>
    <path d="M5 12h14" />
  </S>
);

export const IconTarget = (p: P) => (
  <S {...p}>
    <circle cx="12" cy="12" r="7" />
    <path d="M12 2v3M12 19v3M22 12h-3M5 12H2" />
    <circle cx="12" cy="12" r="2" fill="currentColor" stroke="none" />
  </S>
);

export const IconGps = (p: P) => (
  <S {...p}>
    <path d="M12 21s7-6.3 7-11a7 7 0 1 0-14 0c0 4.7 7 11 7 11Z" />
    <circle cx="12" cy="10" r="2.5" />
  </S>
);

export const IconLayers = (p: P) => (
  <S {...p}>
    <path d="m12 3 9 5-9 5-9-5 9-5Z" />
    <path d="m3 13 9 5 9-5" />
  </S>
);

export const IconImage = (p: P) => (
  <S {...p}>
    <rect x="3" y="4" width="18" height="16" rx="2" />
    <circle cx="8.5" cy="9.5" r="1.5" />
    <path d="m4 17 5-5 4 4 3-2 4 4" />
  </S>
);

export const IconDoc = (p: P) => (
  <S {...p}>
    <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z" />
    <path d="M14 3v5h5M9 13h6M9 17h4" />
  </S>
);

export const IconShare = (p: P) => (
  <S {...p}>
    <circle cx="18" cy="5" r="2.5" />
    <circle cx="6" cy="12" r="2.5" />
    <circle cx="18" cy="19" r="2.5" />
    <path d="m8.2 10.8 7.6-4.3M8.2 13.2l7.6 4.3" />
  </S>
);

export const IconWhatsapp = (p: P) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={p.className ?? base} aria-hidden="true">
    <path d="M12.04 2C6.6 2 2.2 6.4 2.2 11.84c0 1.74.46 3.44 1.32 4.94L2.1 22l5.35-1.4a9.83 9.83 0 0 0 4.59 1.16h.01c5.43 0 9.84-4.4 9.84-9.84 0-2.63-1.02-5.1-2.88-6.96A9.77 9.77 0 0 0 12.04 2Zm0 18.02h-.01a8.2 8.2 0 0 1-4.16-1.14l-.3-.18-3.1.81.83-3.02-.2-.31a8.15 8.15 0 0 1-1.25-4.34c0-4.52 3.68-8.2 8.2-8.2a8.14 8.14 0 0 1 5.79 2.4 8.14 8.14 0 0 1 2.4 5.8c0 4.52-3.68 8.18-8.2 8.18Zm4.5-6.13c-.25-.13-1.46-.72-1.68-.8-.23-.08-.39-.13-.56.12-.16.25-.64.8-.78.97-.14.16-.29.19-.53.06-.25-.12-1.04-.38-1.98-1.22-.73-.65-1.23-1.46-1.37-1.7-.14-.25-.02-.38.11-.5.11-.12.25-.29.37-.44.13-.15.17-.25.25-.42.08-.16.04-.31-.02-.44-.06-.12-.56-1.34-.76-1.84-.2-.48-.4-.42-.56-.42h-.48c-.16 0-.43.06-.65.31-.22.25-.85.84-.85 2.04s.87 2.37 1 2.53c.12.17 1.72 2.62 4.16 3.67.58.25 1.03.4 1.39.51.58.19 1.11.16 1.53.1.47-.07 1.46-.6 1.66-1.17.21-.58.21-1.07.15-1.17-.06-.11-.23-.17-.48-.29Z" />
  </svg>
);

export const IconPhone = (p: P) => (
  <S {...p}>
    <path d="M4.5 4h3l1.5 4-2 1.5a12 12 0 0 0 5.5 5.5l1.5-2 4 1.5v3a2 2 0 0 1-2.2 2A16 16 0 0 1 2.5 6.2 2 2 0 0 1 4.5 4Z" />
  </S>
);

export const IconCheck = (p: P) => (
  <S {...p}>
    <path d="m4.5 12.5 5 5 10-11" />
  </S>
);

export const IconChevron = (p: P) => (
  <S {...p}>
    <path d="m6 9 6 6 6-6" />
  </S>
);

export const IconArrow = (p: P) => (
  <S {...p}>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </S>
);

export const IconInfo = (p: P) => (
  <S {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 11v5M12 7.8v.4" />
  </S>
);

export const IconFilter = (p: P) => (
  <S {...p}>
    <path d="M3 5h18M6.5 12h11M10 19h4" />
  </S>
);

export const IconRuler = (p: P) => (
  <S {...p}>
    <rect x="2.5" y="8" width="19" height="8" rx="1.5" />
    <path d="M7 8v3M11 8v4M15 8v3M19 8v4" />
  </S>
);

export const IconCompass = (p: P) => (
  <S {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="m15.2 8.8-1.9 4.5-4.5 1.9 1.9-4.5 4.5-1.9Z" />
  </S>
);

export const IconRupee = (p: P) => (
  <S {...p}>
    <path d="M7 4h10M7 8.5h10M7 13h3.5c2.5 0 4-1.8 4-4.2S13 4 10.5 4M7 13l7 7" />
  </S>
);

/** Amenity glyphs used on the layout canvas. */
export const AmenityGlyph = ({ icon, className }: { icon: string; className?: string }) => {
  const c = className ?? 'h-4 w-4';
  switch (icon) {
    case 'club':
      return (
        <S className={c}>
          <path d="M3 20h18M5 20V9l7-5 7 5v11" />
          <path d="M9.5 20v-5h5v5" />
        </S>
      );
    case 'park':
      return (
        <S className={c}>
          <path d="M12 21v-4" />
          <path d="M12 17a5.5 5.5 0 1 0-4-9.2A4 4 0 1 0 7 16h9a3.5 3.5 0 0 0 .8-6.9" />
        </S>
      );
    case 'temple':
      return (
        <S className={c}>
          <path d="M12 2.5 15 7H9l3-4.5Z" />
          <path d="M5 21V11h14v10M9.5 21v-5h5v5M4 11h16" />
        </S>
      );
    case 'gate':
      return (
        <S className={c}>
          <path d="M4 21V8l8-4 8 4v13" />
          <path d="M9 21v-6a3 3 0 0 1 6 0v6M2 21h20" />
        </S>
      );
    case 'water':
      return (
        <S className={c}>
          <path d="M12 3.5s6 6.4 6 10.2a6 6 0 0 1-12 0C6 9.9 12 3.5 12 3.5Z" />
        </S>
      );
    case 'school':
      return (
        <S className={c}>
          <circle cx="12" cy="6" r="2.5" />
          <path d="M12 8.5V15M8 11h8M9 21l3-6 3 6" />
        </S>
      );
    default:
      return (
        <S className={c}>
          <circle cx="12" cy="12" r="8" />
        </S>
      );
  }
};
