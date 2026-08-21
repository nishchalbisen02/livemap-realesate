'use client';

/** Rotating compass rose. Tap to snap the map back to north. */
export function Compass({ bearing, onClick }: { bearing: number; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      aria-label="Reset map to north"
      title="Reset to north"
      className="pointer-events-auto flex h-[62px] w-[62px] items-center justify-center rounded-full
                 border border-white/15 bg-black/40 backdrop-blur-md transition hover:bg-black/60"
    >
      <svg viewBox="0 0 62 62" className="h-full w-full" style={{ transform: `rotate(${-bearing}deg)` }}>
        {/* cardinal letters */}
        <text x="31" y="12" textAnchor="middle" fontSize="9" fontWeight="700" fill="#ffffff">N</text>
        <text x="31" y="56" textAnchor="middle" fontSize="9" fontWeight="700" fill="rgba(255,255,255,.75)">S</text>
        <text x="7" y="35" textAnchor="middle" fontSize="9" fontWeight="700" fill="rgba(255,255,255,.75)">W</text>
        <text x="55" y="35" textAnchor="middle" fontSize="9" fontWeight="700" fill="rgba(255,255,255,.75)">E</text>

        {/* tick marks */}
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i * 30 * Math.PI) / 180;
          const r1 = 20;
          const r2 = 23;
          // Rounded so the server and client render byte-identical markup;
          // raw floats differ in their last digit and trip hydration.
          const r = (n: number) => Math.round(n * 1000) / 1000;
          return (
            <line
              key={i}
              x1={r(31 + Math.sin(a) * r1)}
              y1={r(31 - Math.cos(a) * r1)}
              x2={r(31 + Math.sin(a) * r2)}
              y2={r(31 - Math.cos(a) * r2)}
              stroke="rgba(255,255,255,.28)"
              strokeWidth="1"
            />
          );
        })}

        {/* needle — red half points north */}
        <path d="M31 14 L34.5 31 L31 29 L27.5 31 Z" fill="#ef4444" />
        <path d="M31 48 L27.5 31 L31 33 L34.5 31 Z" fill="rgba(255,255,255,.85)" />
        <circle cx="31" cy="31" r="1.8" fill="#ffffff" />
      </svg>
    </button>
  );
}
