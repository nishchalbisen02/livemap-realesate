# Haathi Home — Next-Gen Plot Viewer

A SaaS you can sell to real-estate developers: they send you a layout drawing,
you turn it into an interactive plot viewer, and they share one link with every
buyer and broker.

Modelled on how `spacer.land` sells to Indian plotting developers, built as your
own product under the **Haathi Home** brand.

---

## What is in the box

| Route | What it is | Who sees it |
|---|---|---|
| `/` | Marketing site — hero, features, pricing, FAQ | Developers you are selling to |
| `/p/<slug>` | **The product.** Interactive plot viewer for one project | Your client's buyers |
| `/admin` | Layout builder — draw plots, set prices, publish | You only |
| `/admin/crm` | Sales CRM — availability, buyers, leads | You + your sales team |
| `/login` | Admin sign-in | — |
| `/api/lead` | Lead capture endpoint | — |

Copy `.env.example` to `.env.local` before your first run.

---

## Quick start

```bash
npm install
```

```bash
npm run dev
```

Then open:

- <http://localhost:3000> — your marketing site
- <http://localhost:3000/p/haathi-greens> — the sample project (222 plots)
- <http://localhost:3000/admin> — the layout builder

> **Do not run `npm run build` while `npm run dev` is running.** They share the
> `.next` folder and a production build will break the running dev server. Stop
> dev first, or delete `.next` afterwards.

---

## Step 1 — Make it yours

Everything about your brand lives in **one file**: [`lib/site.config.ts`](lib/site.config.ts).

Open it and replace every line marked `// TODO`:

- `contact.phone`, `contact.whatsapp`, `contact.email`, `contact.instagram`, `contact.address`
- `legalName` and `domain`
- `pricing.plans` — what you actually want to charge
- `testimonials` — swap the placeholders for real clients as you get them

The WhatsApp number must be **country code + number, digits only**:
`919876543210`, not `+91 98765 43210`.

Nothing else needs editing to launch.

---

## Step 2 — Add a client project

### Option A — the builder (recommended)

1. Go to `/admin`
2. Fill in **Name**, **Developer**, **Location**, **RERA**
3. Set **Canvas size** to the real site dimensions in feet (e.g. 1200 × 800)
4. Add your **Zones** (Block A, Block B, …)
5. Pick the **Grid** tool, drag a rectangle over where a row of plots goes, set
   columns/rows/rate, and hit **Generate**. This is the fast way — a 222-plot
   project takes about 15 minutes.
6. Use the **Draw** tool for odd-shaped corner plots (click each corner, press Enter)
7. Click any plot with the **Select** tool to fix its number, size, facing, rate
   or status
8. **Save** — writes `data/projects/<slug>.json` and the viewer is live at `/p/<slug>`

Keyboard: `1` select · `2` draw · `3` grid · `Enter` finish shape · `Delete` remove plot · `Esc` cancel

> Save writes to your local disk, so run the builder locally. Commit the JSON
> file and deploy. On a hosted deployment the filesystem is read-only — use
> **Download JSON** instead and commit the file yourself.

### Option B — by hand

Copy `data/projects/haathi-greens.json`, rename it, and edit. The shape is
documented in [`lib/types.ts`](lib/types.ts). The important bits:

```jsonc
{
  "slug": "green-valley",           // becomes /p/green-valley
  "name": "Green Valley",
  "viewBox": [0, 0, 1200, 800],     // site size in FEET
  "zones": [{ "id": "A", "name": "Block A", "color": "#22c55e" }],
  "plots": [
    {
      "id": "A-1",                  // plot number buyers see
      "zone": "A",
      "status": "available",        // available | reserved | booked | sold
      "areaSqft": 1500,
      "dimensions": "30 x 50",
      "facing": "North",
      "ratePerSqft": 1850,          // total price = areaSqft × ratePerSqft
      "highlights": ["Corner Plot"],
      "points": [80,80, 110,80, 110,130, 80,130]   // polygon, in feet
    }
  ]
}
```

**Coordinates are in feet**, matching the sanctioned layout. A 30 × 50 plot is
literally 30 × 50 units. That keeps the scale bar and GPS honest.

---

## Step 3 — The day-to-day job

The thing clients pay you for every month is **keeping availability correct**.

To mark a plot sold, change one line in the project JSON:

```jsonc
"status": "sold"
```

…or open `/admin`, load the project, click the plot, change the dropdown, save.
Every buyer and broker sees it immediately.

---

## The satellite map

The viewer draws your layout on real satellite imagery. Plots stay authored in
local feet (the CAD drawing), and one small `geo` block says where that drawing
sits on the earth:

```jsonc
"geo": {
  "origin":      { "lat": 23.25460, "lng": 77.31680 },  // where local (0,0) sits
  "rotationDeg": -12,                                    // turn it to match the site
  "scale":       1                                       // 1 = layout units are true feet
}
```

Get `origin` from Google Maps: right-click the **top-left corner** of the layout
as drawn → copy coordinates. Then nudge `rotationDeg` until the plots line up
with the roads in the imagery.

Because only these three numbers place the whole project, moving or re-orienting
a layout is one edit — not a rewrite of 222 polygons.

### Choosing a base map

Set `NEXT_PUBLIC_MAP_PROVIDER` in `.env.local`:

| Value | What you get | Cost |
|---|---|---|
| `free` | MapLibre + Esri World Imagery | none, no key |
| `google` | Google satellite + hybrid labels | needs a billed Google Cloud key |

With `google`, also set `NEXT_PUBLIC_GOOGLE_MAPS_KEY`. **If Google fails to load
— bad key, exhausted quota, an ad-blocker, a strict CSP — the viewer falls back
to the free tiles automatically** rather than showing a blank map.

> A Google Maps browser key is visible in page source by design. Protect it with
> an HTTP-referrer restriction in Google Cloud Console (Credentials → your key →
> Website restrictions), not by trying to hide it.

## Live GPS ("where am I on the site?")

Once `geo` is set, the **GPS** button drops a live blue dot on the map showing
where the buyer is standing on the actual site. Requires HTTPS in production —
Vercel gives you that automatically.

---

## Deploying

The project is a standard Next.js app. The simplest path:

```bash
npx vercel
```

Point your domain at it, and each client project is live at
`yourdomain.com/p/<their-slug>`.

For a client who wants it on **their own** domain, add their domain in Vercel
and point it at the same deployment.

## The sales CRM

`/admin/crm` is the console your team lives in.

**Inventory tab** — every plot with its status, buyer, deal value and sales
executive. Change a status from the dropdown and it is live on the public
viewer within 30 seconds. Click **Edit** to record the buyer's name and phone,
the agreed price (which can differ from the list price), the booking date and
free-text notes.

The tiles at the top answer the questions an owner actually asks: how much value
is booked, how much is still on the shelf, how many plots are gone.

**Leads tab** — every enquiry from the viewer, with the plot number attached, so
your team knows what the buyer was looking at. Move a lead through
New → Contacted → Site visit → Negotiating → Booked/Lost, and reply on WhatsApp
in one click.

### Protecting it

The CRM holds buyer names and phone numbers, so set a password before the site
goes online:

```
ADMIN_PASSWORD=something-long-and-not-guessable
```

Without it the console is open to anyone who finds the URL, and the sign-in page
says so in as many words. This is a single shared password — fine for an owner
plus a small team. There are no per-user accounts yet.

## Storage: files vs Supabase

|  | Local JSON files | Supabase |
|---|---|---|
| Setup | none | create a project, run one SQL file |
| Who can edit | one person, on one machine | your whole team, anywhere |
| Works on Vercel | **no** — read-only filesystem | yes |

The app picks automatically: Supabase when `NEXT_PUBLIC_SUPABASE_URL` and
`SUPABASE_SERVICE_ROLE_KEY` are both set, JSON files otherwise. The CRM header
shows which one is live.

**You need Supabase for any real deployment.** Serverless hosts cannot write
files, so the JSON store is for local use only.

### Setting up Supabase

1. Create a free project at [supabase.com](https://supabase.com)
2. Open **SQL Editor → New query**, paste all of
   [`supabase/schema.sql`](supabase/schema.sql), and run it
3. From **Settings → API**, copy into `.env.local` (and into Vercel's
   environment variables):

```
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJ...
```

The schema keeps row-level security **on with no public policy**, so the anon
key cannot read buyer data even if it leaks. Only your server, using the service
role key, can touch those tables. It also records every status change in a
`plot_history` table — useful the day a broker insists a plot "was available
yesterday".

### Lead capture in production

Leads are logged to your hosting provider's logs, and written to
`data/leads.jsonl` when the filesystem is writable (i.e. locally).

For production, set one environment variable and leads get POSTed as JSON to
wherever you want — a Google Sheet via Apps Script, Zapier, Make, or your CRM:

```
LEAD_WEBHOOK_URL=https://script.google.com/macros/s/xxxx/exec
```

---

## Before you hand a project to a paying client

- [ ] Set `ADMIN_PASSWORD` — without it the CRM is open to anyone
- [ ] Connect Supabase, or the CRM cannot save anything in production
- [ ] Replace every `// TODO` in `lib/site.config.ts`
- [ ] Remove the demo watermark — set `SHOW_DEMO_WATERMARK = false` at the top of
      [`components/viewer/PlotViewer.tsx`](components/viewer/PlotViewer.tsx)
- [ ] Swap the placeholder gallery images in `public/gallery/` for real photos
- [ ] Add the real brochure and approval PDFs, and link them in the project JSON
- [ ] Double-check every plot's status against the client's booking register

---

## Project structure

```
app/
  page.tsx              marketing site
  p/[slug]/page.tsx     the plot viewer
  admin/page.tsx        layout builder
  api/lead/             lead capture
  api/projects/         project read/write
components/
  landing/              marketing sections
  viewer/               the product — canvas, pan/zoom, plot sheet, filters
  admin/Builder.tsx     the layout builder
lib/
  site.config.ts        ← your brand, contact and pricing
  geo.ts                local CAD feet <-> lat/lng
  auth.ts               admin password gate
  store/                CRM data: Supabase, or JSON fallback
  types.ts              data model + price/geometry helpers
  projects.ts           loads project JSON
data/projects/*.json    one file per client project
```

---

## A note on the business model

The config ships with a three-tier structure — one-time build fee plus an
optional yearly hosting/AMC line. The recurring line is what turns this from
freelance project work into a SaaS: it is small enough that clients rarely
argue, and it pays for hosting, support and inventory updates.

Set your own numbers in `lib/site.config.ts`. The reference product in this
market charges around ₹40,000 + GST per project as a one-time fee.
