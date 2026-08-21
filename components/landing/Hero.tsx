import { site, whatsappLink } from '@/lib/site.config';
import { IconWhatsapp, IconArrow } from '@/components/viewer/icons';

/** Deterministic mini layout used as the hero visual — a miniature of the real product. */
const MINI = (() => {
  const cells: { x: number; y: number; s: 0 | 1 | 2 | 3; d: number }[] = [];
  const statuses: (0 | 1 | 2 | 3)[] = [0, 0, 0, 1, 0, 3, 0, 2, 0, 0, 3, 1];
  let k = 0;
  for (let band = 0; band < 4; band++) {
    const y = 18 + band * 46 + (band > 1 ? 14 : 0);
    for (let i = 0; i < 12; i++) {
      cells.push({ x: 16 + i * 26, y, s: statuses[(k * 7 + band * 5) % statuses.length], d: k * 0.035 });
      k++;
      cells.push({
        x: 16 + i * 26,
        y: y + 20,
        s: statuses[(k * 5 + band * 3) % statuses.length],
        d: k * 0.035,
      });
      k++;
    }
  }
  return cells;
})();

const FILL = ['#22c55e', '#f59e0b', '#3b82f6', '#ef4444'];

export function Hero() {
  return (
    <section id="top" className="relative overflow-hidden bg-ink-950 text-white">
      {/* ambient glow */}
      <div
        className="pointer-events-none absolute -top-40 left-1/2 h-[520px] w-[820px] -translate-x-1/2 rounded-full opacity-25 blur-3xl"
        style={{ background: 'radial-gradient(circle, #d4a24c 0%, transparent 65%)' }}
      />

      <div className="relative mx-auto max-w-6xl px-5 pb-20 pt-16 sm:pt-24">
        <div className="grid items-center gap-14 lg:grid-cols-[1.05fr_1fr]">
          {/* ---------- copy ---------- */}
          <div className="rise">
            <span className="inline-flex items-center gap-2 rounded-full border border-gold-700/50 bg-gold-500/10 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-gold-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Built for Indian plotting projects
            </span>

            <h1 className="mt-6 text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
              Your layout drawing,
              <br />
              turned into a{' '}
              <span className="bg-gradient-to-r from-gold-300 to-gold-500 bg-clip-text text-transparent">
                live sales tool
              </span>
              .
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-ink-300 sm:text-lg">
              Buyers open one link and explore every plot — size, facing, price and whether it is
              still free. No more PDF layouts, no more &ldquo;let me check and call you back&rdquo;.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <a
                href="/p/haathi-greens"
                className="group flex items-center justify-center gap-2 rounded-xl bg-gold-500 px-6 py-4
                           text-sm font-bold text-ink-950 transition hover:bg-gold-400"
              >
                See a live project
                <IconArrow className="h-4 w-4 transition group-hover:translate-x-0.5" />
              </a>
              <a
                href={whatsappLink()}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 rounded-xl border border-ink-700 px-6 py-4
                           text-sm font-bold text-white transition hover:border-ink-500 hover:bg-ink-900"
              >
                <IconWhatsapp className="h-4 w-4" />
                Get yours in 48 hours
              </a>
            </div>

            <dl className="mt-12 grid grid-cols-2 gap-x-6 gap-y-6 sm:grid-cols-4">
              {site.stats.map((s) => (
                <div key={s.label}>
                  <dt className="text-2xl font-bold text-gold-400 sm:text-3xl">{s.value}</dt>
                  <dd className="mt-1 text-[11px] leading-snug text-ink-400">{s.label}</dd>
                </div>
              ))}
            </dl>
          </div>

          {/* ---------- device mock ---------- */}
          <div className="rise" style={{ animationDelay: '.12s' }}>
            <div className="relative rounded-4xl border border-ink-800 bg-ink-900/60 p-2.5 shadow-2xl">
              <div className="overflow-hidden rounded-3xl border border-ink-800 bg-[#0b0f0d]">
                {/* fake app chrome */}
                <div className="flex items-center gap-2 border-b border-ink-800 bg-ink-950 px-3.5 py-2.5">
                  <span className="h-2 w-2 rounded-full bg-ink-700" />
                  <span className="h-2 w-2 rounded-full bg-ink-700" />
                  <span className="h-2 w-2 rounded-full bg-ink-700" />
                  <span className="ml-2 truncate text-[10px] font-medium text-ink-500">
                    {site.domain}/p/your-project
                  </span>
                </div>

                <svg viewBox="0 0 340 220" className="block w-full">
                  <rect width="340" height="220" fill="#16201b" />
                  {/* roads */}
                  <g stroke="#39424b" strokeWidth="9" fill="none" strokeLinecap="round">
                    <path d="M8 8 H332 V212 H8 Z" />
                    <path d="M8 110 H332" />
                  </g>
                  {/* plots */}
                  {MINI.map((c, i) => (
                    <rect
                      key={i}
                      x={c.x}
                      y={c.y}
                      width="22"
                      height="18"
                      rx="1.5"
                      fill={FILL[c.s]}
                      fillOpacity="0.85"
                      stroke="#0b0f0d"
                      strokeWidth="1"
                    >
                      <animate
                        attributeName="fill-opacity"
                        values="0;0.85"
                        dur="0.5s"
                        begin={`${c.d}s`}
                        fill="freeze"
                      />
                    </rect>
                  ))}
                  {/* selected plot callout */}
                  <rect
                    x={16 + 5 * 26}
                    y={18 + 46}
                    width="22"
                    height="18"
                    rx="1.5"
                    fill="none"
                    stroke="#f0d089"
                    strokeWidth="2.4"
                  />
                </svg>

                {/* fake plot card */}
                <div className="border-t border-ink-800 bg-ink-950 px-4 py-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[13px] font-bold text-white">Plot B-24</p>
                      <p className="text-[10px] text-ink-400">1,500 sqft · 30 × 50 · North</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[15px] font-bold text-gold-400">₹33.5 L</p>
                      <p className="text-[9px] font-bold uppercase tracking-wider text-emerald-400">
                        Available
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <p className="mt-4 text-center text-[11px] text-ink-500">
              Works on any phone — no app to install.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
