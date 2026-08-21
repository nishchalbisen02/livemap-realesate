import { site, whatsappLink } from '@/lib/site.config';
import { projectSummary } from '@/lib/projects';
import type { Project } from '@/lib/types';
import { IconArrow, IconCheck, IconWhatsapp } from '@/components/viewer/icons';

/* ------------------------------------------------------------------ */
/*  Section heading                                                    */
/* ------------------------------------------------------------------ */
function Heading({
  eyebrow,
  title,
  sub,
  invert,
}: {
  eyebrow: string;
  title: React.ReactNode;
  sub?: string;
  invert?: boolean;
}) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-gold-600">{eyebrow}</p>
      <h2
        className={`mt-3 text-3xl font-bold leading-tight tracking-tight sm:text-4xl ${
          invert ? 'text-white' : 'text-ink-900'
        }`}
      >
        {title}
      </h2>
      {sub && (
        <p className={`mt-4 text-base leading-relaxed ${invert ? 'text-ink-400' : 'text-ink-600'}`}>
          {sub}
        </p>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Problem                                                            */
/* ------------------------------------------------------------------ */
const PAINS = [
  {
    title: 'The PDF layout nobody understands',
    body: 'Buyers squint at a scanned CAD print, cannot tell which plot is which, and give up. Your best inventory never gets seen.',
  },
  {
    title: 'The availability sheet that is always wrong',
    body: 'Sales books a plot on Monday, brokers are still selling it on Wednesday. Every double-booking costs you trust.',
  },
  {
    title: '"Let me check and call you back"',
    body: 'Every enquiry needs a human to look up size, price and status. Your team answers the same questions all day.',
  },
];

export function Problem() {
  return (
    <section className="bg-white py-20">
      <div className="mx-auto max-w-6xl px-5">
        <Heading
          eyebrow="The problem"
          title="Plots are the hardest thing to sell online"
          sub="A flat, unclickable layout drawing is where most plotting enquiries die."
        />
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {PAINS.map((p, i) => (
            <div
              key={p.title}
              className="rounded-2xl border border-ink-200 bg-ink-50 p-6 transition hover:border-ink-300"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-ink-900 text-[13px] font-bold text-gold-400">
                {i + 1}
              </span>
              <h3 className="mt-4 text-base font-bold text-ink-900">{p.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-600">{p.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Live demo                                                          */
/* ------------------------------------------------------------------ */
export function LiveDemo({ projects }: { projects: Project[] }) {
  return (
    <section id="demo" className="bg-ink-50 py-20">
      <div className="mx-auto max-w-6xl px-5">
        <Heading
          eyebrow="See it working"
          title="Open a real project, right now"
          sub="This is exactly what your buyers will see. Tap a plot, filter to what is available, search a plot number."
        />

        <div className="mt-12 grid gap-6 md:grid-cols-2">
          {projects.map((p) => {
            const s = projectSummary(p);
            return (
              <a
                key={p.slug}
                href={`/p/${p.slug}`}
                className="group overflow-hidden rounded-3xl border border-ink-200 bg-white transition hover:border-gold-500 hover:shadow-xl"
              >
                <div className="relative aspect-[16/9] overflow-hidden bg-[#16201b]">
                  <MiniLayout project={p} />
                  <span className="absolute left-4 top-4 rounded-full bg-emerald-500 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
                    {s.available} available
                  </span>
                </div>
                <div className="p-6">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-bold text-ink-900">{p.name}</h3>
                      <p className="mt-0.5 text-xs text-ink-500">{p.location}</p>
                    </div>
                    <span className="mt-1 shrink-0 text-gold-600 transition group-hover:translate-x-0.5">
                      <IconArrow />
                    </span>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-[11px] text-ink-600">
                    <span>
                      <b className="text-ink-900">{s.total}</b> plots
                    </span>
                    <span>
                      <b className="text-ink-900">{s.zones}</b> zones
                    </span>
                    <span>
                      <b className="text-ink-900">
                        {s.minSize}–{s.maxSize}
                      </b>{' '}
                      sqft
                    </span>
                  </div>
                </div>
              </a>
            );
          })}

          {projects.length < 2 && (
            <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-ink-300 bg-white p-10 text-center">
              <p className="text-sm font-semibold text-ink-900">Your project goes here</p>
              <p className="mt-2 max-w-xs text-xs leading-relaxed text-ink-500">
                Send us your layout drawing and we will add it as a live demo you can share with
                buyers.
              </p>
              <a
                href={whatsappLink()}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-ink-900 px-5 py-3 text-[13px] font-bold text-white hover:bg-ink-800"
              >
                <IconWhatsapp className="h-4 w-4" />
                Send your layout
              </a>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/** A static thumbnail of a real project layout, rendered from its own plot data. */
function MiniLayout({ project }: { project: Project }) {
  const [vx, vy, vw, vh] = project.viewBox;
  const fill: Record<string, string> = {
    available: '#22c55e',
    reserved: '#f59e0b',
    booked: '#3b82f6',
    sold: '#ef4444',
  };
  return (
    <svg viewBox={`${vx} ${vy} ${vw} ${vh}`} className="h-full w-full" preserveAspectRatio="xMidYMid slice">
      <rect x={vx} y={vy} width={vw} height={vh} fill="#16201b" />
      {project.roads?.map((r, i) => {
        const pts = r.closed ? [...r.points, r.points[0], r.points[1]] : r.points;
        let d = '';
        for (let j = 0; j < pts.length; j += 2) d += `${pts[j]},${pts[j + 1]} `;
        return (
          <polyline
            key={i}
            points={d.trim()}
            fill="none"
            stroke="#404a54"
            strokeWidth={r.width}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        );
      })}
      {project.amenities
        ?.filter((a) => a.rect)
        .map((a) => (
          <rect
            key={a.id}
            x={a.rect![0]}
            y={a.rect![1]}
            width={a.rect![2]}
            height={a.rect![3]}
            rx={6}
            fill="#1d3a2c"
          />
        ))}
      {project.plots.map((p) => {
        let d = '';
        for (let j = 0; j < p.points.length; j += 2) d += `${p.points[j]},${p.points[j + 1]} `;
        return (
          <polygon
            key={p.id}
            points={d.trim()}
            fill={fill[p.status]}
            fillOpacity={0.85}
            stroke="#0b0f0d"
            strokeWidth={1.2}
          />
        );
      })}
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/*  Features                                                           */
/* ------------------------------------------------------------------ */
const FEATURES: { group: string; items: string[] }[] = [
  {
    group: 'For your buyers',
    items: [
      'Tap any plot for size, facing and price',
      'Filter to only what is available',
      'Search by plot number instantly',
      'Live GPS — see where you stand on site',
      'Photo & video gallery',
      'Brochure and approval documents',
      'Share a single plot on WhatsApp',
      'Works on any phone, no app needed',
    ],
  },
  {
    group: 'For your sales team',
    items: [
      'Update availability in seconds',
      'Zone and block grouping',
      'Corner / park-facing premium pricing',
      'Every enquiry captured with plot number',
      'Leads pushed to your CRM or Sheet',
      'One link for every broker and ad',
      'Live inventory count at a glance',
      'Booking and hold status built in',
    ],
  },
  {
    group: 'For you',
    items: [
      'Your logo, your colours, your domain',
      'Satellite and layout layers',
      'Unlimited plots per project',
      'RERA number displayed on every page',
      'Fast even on 3G',
      'SEO-ready project pages',
      'Analytics on which plots get viewed',
      'Delivered in 48 hours',
    ],
  },
];

export function Features() {
  const total = FEATURES.reduce((n, g) => n + g.items.length, 0);
  return (
    <section id="features" className="bg-ink-950 py-20 text-white">
      <div className="mx-auto max-w-6xl px-5">
        <Heading
          invert
          eyebrow={`${total}+ features`}
          title="Everything a plotting project needs"
          sub="Not a generic website builder. Every feature here exists because a plotting developer asked for it."
        />
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {FEATURES.map((g) => (
            <div key={g.group} className="rounded-2xl border border-ink-800 bg-ink-900/50 p-6">
              <h3 className="text-[11px] font-bold uppercase tracking-[0.16em] text-gold-500">
                {g.group}
              </h3>
              <ul className="mt-5 space-y-3">
                {g.items.map((f) => (
                  <li key={f} className="flex gap-2.5 text-sm leading-snug text-ink-200">
                    <span className="mt-0.5 shrink-0 text-emerald-400">
                      <IconCheck className="h-4 w-4" />
                    </span>
                    {f}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  How it works                                                       */
/* ------------------------------------------------------------------ */
const STEPS = [
  {
    n: '01',
    title: 'Send us your layout',
    body: 'A CAD file, a PDF, even a clear photo of the sanctioned layout. Plus your plot list with sizes and rates.',
    time: 'Day 0',
  },
  {
    n: '02',
    title: 'We build your viewer',
    body: 'We trace every plot, set up zones, pricing, gallery and your branding. You review it on a private link.',
    time: 'Within 48 hours',
  },
  {
    n: '03',
    title: 'Share one link everywhere',
    body: 'Ads, brokers, WhatsApp status, your website. Update availability yourself whenever a plot books.',
    time: 'Live forever',
  },
];

export function HowItWorks() {
  return (
    <section id="how" className="bg-white py-20">
      <div className="mx-auto max-w-6xl px-5">
        <Heading
          eyebrow="How it works"
          title="Live in 48 hours, not 48 days"
          sub="You do one thing: send the layout. We do the rest."
        />
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {STEPS.map((s) => (
            <div key={s.n} className="relative rounded-2xl border border-ink-200 bg-ink-50 p-6">
              <div className="flex items-baseline justify-between">
                <span className="text-3xl font-bold text-gold-500">{s.n}</span>
                <span className="rounded-full bg-ink-900 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
                  {s.time}
                </span>
              </div>
              <h3 className="mt-4 text-base font-bold text-ink-900">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-600">{s.body}</p>
            </div>
          ))}
        </div>

        <div className="mt-10 rounded-2xl border border-ink-200 bg-ink-50 p-6 sm:p-8">
          <h3 className="text-sm font-bold text-ink-900">What we need from you</h3>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              'Sanctioned layout (CAD / PDF / image)',
              'Plot list with number, size & rate',
              'Current availability status',
              'Logo, photos & brochure',
            ].map((r) => (
              <div key={r} className="flex gap-2.5 text-sm text-ink-700">
                <span className="mt-0.5 shrink-0 text-emerald-600">
                  <IconCheck className="h-4 w-4" />
                </span>
                {r}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Testimonials                                                       */
/* ------------------------------------------------------------------ */
export function Testimonials() {
  return (
    <section className="bg-ink-50 py-20">
      <div className="mx-auto max-w-6xl px-5">
        <Heading eyebrow="Results" title="What developers say" />
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {site.testimonials.map((t, i) => (
            <figure key={i} className="flex flex-col rounded-2xl border border-ink-200 bg-white p-6">
              <span className="text-3xl leading-none text-gold-500">&ldquo;</span>
              <blockquote className="mt-2 flex-1 text-sm leading-relaxed text-ink-700">
                {t.quote}
              </blockquote>
              <figcaption className="mt-5 border-t border-ink-200 pt-4">
                <p className="text-sm font-bold text-ink-900">{t.name}</p>
                <p className="text-xs text-ink-500">{t.role}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  FAQ                                                                */
/* ------------------------------------------------------------------ */
const FAQS = [
  {
    q: 'How long does it take to go live?',
    a: 'Typically 48 hours from the moment we have your layout drawing and plot list. Larger or hand-drawn layouts can take up to 72 hours.',
  },
  {
    q: 'Can I update availability myself?',
    a: 'Yes. You get a simple sheet where you mark a plot as booked or sold, and the change is live for every buyer and broker immediately. No technical knowledge needed.',
  },
  {
    q: 'Does it work without internet on site?',
    a: 'The viewer needs a connection to load, but it is built to be light and works on 3G. Once loaded it keeps working while your buyer walks the site, including live GPS.',
  },
  {
    q: 'Will it carry my branding or yours?',
    a: 'Yours. On the Growth plan and above the viewer carries your logo, colours and can run on your own domain. Our branding is optional.',
  },
  {
    q: 'What happens to the enquiries buyers submit?',
    a: 'Every enquiry arrives with the plot number attached, so your team knows exactly what the buyer was looking at. We can send them to WhatsApp, email, a Google Sheet or your CRM.',
  },
  {
    q: 'Do you work with projects outside India?',
    a: 'The product is built around Indian plotting practice — sqft pricing, RERA, WhatsApp-first enquiries. It works anywhere, but that is where it fits best.',
  },
];

export function FAQ() {
  return (
    <section id="faq" className="bg-white py-20">
      <div className="mx-auto max-w-3xl px-5">
        <Heading eyebrow="FAQ" title="Questions developers ask" />
        <div className="mt-12 divide-y divide-ink-200 border-y border-ink-200">
          {FAQS.map((f) => (
            <details key={f.q} className="group py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[15px] font-semibold text-ink-900">
                {f.q}
                <span className="shrink-0 text-gold-600 transition group-open:rotate-45">
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2}>
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                </span>
              </summary>
              <p className="mt-3 pr-8 text-sm leading-relaxed text-ink-600">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Final CTA                                                          */
/* ------------------------------------------------------------------ */
export function FinalCTA() {
  return (
    <section className="relative overflow-hidden bg-ink-950 py-20 text-white">
      <div
        className="pointer-events-none absolute -bottom-32 left-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full opacity-20 blur-3xl"
        style={{ background: 'radial-gradient(circle, #d4a24c 0%, transparent 65%)' }}
      />
      <div className="relative mx-auto max-w-3xl px-5 text-center">
        <h2 className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
          Send us your layout today.
          <br />
          <span className="text-gold-400">Share the link on Thursday.</span>
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-base text-ink-300">
          No setup fee, no monthly lock-in to start. One project, one price, live in 48 hours.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <a
            href={whatsappLink()}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-7 py-4 text-sm font-bold text-white transition hover:bg-emerald-600"
          >
            <IconWhatsapp className="h-5 w-5" />
            WhatsApp us now
          </a>
          <a
            href={`tel:${site.contact.phone.replace(/\s/g, '')}`}
            className="flex items-center justify-center gap-2 rounded-xl border border-ink-700 px-7 py-4 text-sm font-bold text-white transition hover:border-ink-500 hover:bg-ink-900"
          >
            Call {site.contact.phone}
          </a>
        </div>
      </div>
    </section>
  );
}
