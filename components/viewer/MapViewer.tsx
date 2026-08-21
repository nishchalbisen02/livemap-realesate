'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Plot, PlotStatus, Project } from '@/lib/types';
import { STATUS_META, formatINR, plotPrice } from '@/lib/types';
import { DEFAULT_GEO } from '@/lib/geo';
import { MAP_PROVIDER } from '@/lib/mapConfig';
import { site } from '@/lib/site.config';
import dynamic from 'next/dynamic';
import type { ColorMode, GpsFix, MapApi } from './map/types';
import { PlotSheet } from './PlotSheet';
import { DocsModal, EnquiryModal, GalleryModal } from './Overlays';
import { ShareModal } from './ShareModal';
import { Compass } from './Compass';
import {
  IconClose,
  IconDoc,
  IconGps,
  IconImage,
  IconInfo,
  IconSearch,
  IconShare,
  IconTarget,
  IconWhatsapp,
} from './icons';

const ALL_STATUSES: PlotStatus[] = ['available', 'reserved', 'booked', 'sold'];

/* Each engine pulls in its own heavy SDK, so only the one actually used is
   ever downloaded. Neither can render on the server. */
const GoogleMapCanvas = dynamic(
  () => import('./map/GoogleMapCanvas').then((m) => m.GoogleMapCanvas),
  { ssr: false }
);
const FreeMapCanvas = dynamic(
  () => import('./map/FreeMapCanvas').then((m) => m.FreeMapCanvas),
  { ssr: false }
);

export function MapViewer({ project }: { project: Project }) {
  const geo = project.geo ?? DEFAULT_GEO;
  const apiRef = useRef<MapApi | null>(null);

  const [zonesOn, setZonesOn] = useState(false);
  const [statusOn, setStatusOn] = useState(false);
  const [zoneFilter, setZoneFilter] = useState<Set<string>>(new Set());
  const [statusFilter, setStatusFilter] = useState<Set<PlotStatus>>(new Set());

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [panel, setPanel] = useState<null | 'gallery' | 'docs' | 'enquiry' | 'share' | 'info'>(null);
  const [bearing, setBearing] = useState(0);
  /**
   * Which map engine is live. Starts at the configured provider and drops to
   * the free tiles if Google cannot run — an expired key, an exhausted quota,
   * a blocker or a strict CSP should degrade the map, never blank it.
   */
  const [engine, setEngine] = useState<'google' | 'free'>(MAP_PROVIDER);
  const [engineNote, setEngineNote] = useState<string | null>(null);
  const [tilted, setTilted] = useState(false);

  const [gps, setGps] = useState<GpsFix | null>(null);
  const [gpsState, setGpsState] = useState<'off' | 'locating' | 'on' | 'error'>('off');
  const watchRef = useRef<number | null>(null);

  /** Colour mode follows the two toggles, the way the reference product does. */
  const colorMode: ColorMode = statusOn ? 'status' : zonesOn ? 'zone' : 'none';

  const plotById = useMemo(() => new Map(project.plots.map((p) => [p.id, p])), [project.plots]);

  const visible = useMemo(() => {
    const s = new Set<string>();
    for (const p of project.plots) {
      if (zoneFilter.size && !zoneFilter.has(p.zone)) continue;
      if (statusFilter.size && !statusFilter.has(p.status)) continue;
      s.add(p.id);
    }
    return s;
  }, [project.plots, zoneFilter, statusFilter]);

  const tally = useMemo(() => {
    const t: Record<PlotStatus, number> = { available: 0, reserved: 0, booked: 0, sold: 0 };
    for (const p of project.plots) if (visible.has(p.id)) t[p.status] += 1;
    return t;
  }, [project.plots, visible]);

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return project.plots.filter((p) => p.id.toLowerCase().includes(q)).slice(0, 8);
  }, [query, project.plots]);

  const selectPlot = useCallback((id: string) => {
    setSelectedId(id);
    apiRef.current?.flyToPlot(id);
  }, []);

  const onReady = useCallback((api: MapApi) => {
    apiRef.current = api;
  }, []);

  /* ---- deep link ---- */
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const id = new URLSearchParams(window.location.search).get('plot');
    if (!id) return;
    const p = project.plots.find((x) => x.id.toLowerCase() === id.toLowerCase());
    if (p) {
      const t = setTimeout(() => selectPlot(p.id), 900);
      return () => clearTimeout(t);
    }
  }, [project.plots, selectPlot]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    if (selectedId) url.searchParams.set('plot', selectedId);
    else url.searchParams.delete('plot');
    window.history.replaceState(null, '', url.toString());
  }, [selectedId]);

  /* ---- live GPS ---- */
  const toggleGps = useCallback(() => {
    if (gpsState === 'on' || gpsState === 'locating') {
      if (watchRef.current !== null) navigator.geolocation.clearWatch(watchRef.current);
      watchRef.current = null;
      setGps(null);
      setGpsState('off');
      return;
    }
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsState('error');
      return;
    }
    setGpsState('locating');
    watchRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const fix = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
        };
        setGps(fix);
        setGpsState((s) => {
          if (s !== 'on') apiRef.current?.flyTo([fix.lng, fix.lat], 18);
          return 'on';
        });
      },
      () => setGpsState('error'),
      { enableHighAccuracy: true, maximumAge: 4000, timeout: 15000 }
    );
  }, [gpsState]);

  useEffect(
    () => () => {
      if (watchRef.current !== null && typeof navigator !== 'undefined') {
        navigator.geolocation.clearWatch(watchRef.current);
      }
    },
    []
  );

  const selected = selectedId ? plotById.get(selectedId) ?? null : null;
  const waNumber = project.salesContact?.whatsapp || site.contact.whatsapp;
  const Canvas = engine === 'google' ? GoogleMapCanvas : FreeMapCanvas;

  const handleEngineError = useCallback(
    (message: string) => {
      setEngine((cur) => {
        if (cur !== 'google') return cur;
        setEngineNote(message);
        return 'free';
      });
    },
    []
  );

  return (
    <div className="viewer-root fixed inset-0 overflow-hidden bg-ink-950 text-white">
      <Canvas
        project={project}
        geo={geo}
        visible={visible}
        selectedId={selectedId}
        colorMode={colorMode}
        gps={gps}
        onPlotClick={selectPlot}
        onBearing={setBearing}
        onEngineError={handleEngineError}
        onReady={onReady}
      />

      {engineNote && (
        <p className="pointer-events-none absolute inset-x-0 bottom-[186px] z-30 text-center text-[10px] text-white/45">
          Using free satellite tiles — {engineNote}
        </p>
      )}

      {/* ================= project branding ================= */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-3 p-3 sm:p-4">
        <div>
          <h1
            className="text-[22px] font-light leading-none tracking-tight text-white sm:text-[28px]"
            style={{ textShadow: '0 2px 10px rgba(0,0,0,.85)' }}
          >
            {project.name}
          </h1>
          <p
            className="mt-1.5 text-[9px] font-semibold uppercase tracking-[0.42em] text-white/80"
            style={{ textShadow: '0 1px 6px rgba(0,0,0,.9)' }}
          >
            {project.location.split(',')[0]}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <p
            className="pointer-events-auto text-right text-[13px] font-bold leading-tight text-white sm:text-[15px]"
            style={{ textShadow: '0 2px 8px rgba(0,0,0,.9)' }}
          >
            {project.developer}
          </p>
        </div>
      </div>

      {/* compass */}
      <div className="pointer-events-none absolute left-3 top-[78px] z-20 sm:left-5 sm:top-24">
        <Compass bearing={bearing} onClick={() => apiRef.current?.resetNorth()} />
      </div>

      {/* ================= right rail ================= */}
      <div className="absolute right-3 top-1/2 z-20 flex -translate-y-1/2 flex-col gap-3 sm:right-5">
        <RoundBtn
          label={tilted ? 'Top-down view' : '3D tilted view'}
          active={tilted}
          onClick={() => {
            const next = !tilted;
            setTilted(next);
            apiRef.current?.setTilt(next ? 55 : 0);
          }}
        >
          <span className="text-[13px] font-black tracking-tight">3D</span>
        </RoundBtn>

        <RoundBtn label="Reset view" onClick={() => apiRef.current?.fitProject(true)}>
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.8}>
            <path d="m3 11 9-7 9 7" />
            <path d="M5.5 9.5V20h13V9.5" />
            <path d="M10 20v-5h4v5" />
          </svg>
        </RoundBtn>

        <RoundBtn label="Share this project" onClick={() => setPanel('share')}>
          <IconShare className="h-5 w-5" />
        </RoundBtn>
      </div>

      {/* ================= bottom control cluster ================= */}
      <div className="absolute inset-x-0 bottom-0 z-20 px-3 pb-3 sm:px-4 sm:pb-4">
        {/* legend, only while a colour mode is on */}
        {(zonesOn || statusOn) && (
          <div className="mb-2.5 space-y-1.5">
            {statusOn
              ? ALL_STATUSES.map((s) => (
                  <LegendRow
                    key={s}
                    color={STATUS_META[s].fill}
                    label={STATUS_META[s].label}
                    count={tally[s]}
                    on={statusFilter.size === 0 || statusFilter.has(s)}
                    onClick={() =>
                      setStatusFilter((prev) => {
                        const next = new Set<PlotStatus>(prev.size ? prev : ALL_STATUSES);
                        if (next.has(s)) next.delete(s);
                        else next.add(s);
                        return next.size === ALL_STATUSES.length ? new Set() : next;
                      })
                    }
                  />
                ))
              : project.zones.map((z) => (
                  <LegendRow
                    key={z.id}
                    color={z.color}
                    label={z.name}
                    count={project.plots.filter((p) => p.zone === z.id && visible.has(p.id)).length}
                    on={zoneFilter.size === 0 || zoneFilter.has(z.id)}
                    onClick={() =>
                      setZoneFilter((prev) => {
                        const next = new Set(prev.size ? prev : project.zones.map((x) => x.id));
                        if (next.has(z.id)) next.delete(z.id);
                        else next.add(z.id);
                        return next.size === project.zones.length ? new Set() : next;
                      })
                    }
                  />
                ))}
          </div>
        )}

        {/* toggles */}
        <div className="space-y-2">
          <Toggle
            label="Zones"
            on={zonesOn}
            onChange={(v) => {
              setZonesOn(v);
              if (v) setStatusOn(false);
              if (!v) setZoneFilter(new Set());
            }}
          />
          <Toggle
            label="Status"
            on={statusOn}
            onChange={(v) => {
              setStatusOn(v);
              if (v) setZonesOn(false);
              if (!v) setStatusFilter(new Set());
            }}
          />
        </div>

        {/* search + gps */}
        <div className="mt-2 flex gap-2">
          <div className="relative flex-1">
            {searchOpen ? (
              <div className="pill flex items-center gap-2.5 px-4 py-3">
                <IconSearch className="h-[18px] w-[18px] shrink-0 text-white/60" />
                <input
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Plot number…"
                  className="w-full bg-transparent text-[15px] text-white placeholder-white/40 outline-none"
                />
                <button
                  onClick={() => {
                    setSearchOpen(false);
                    setQuery('');
                  }}
                  aria-label="Close search"
                >
                  <IconClose className="h-4 w-4 text-white/60" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => setSearchOpen(true)}
                className="pill flex w-full items-center gap-2.5 px-4 py-3 text-left"
              >
                <IconSearch className="h-[18px] w-[18px] text-white/60" />
                <span className="text-[15px] text-white/60">Search</span>
              </button>
            )}

            {searchOpen && searchResults.length > 0 && (
              <div className="absolute bottom-full left-0 right-0 mb-2 max-h-60 overflow-y-auto rounded-2xl border border-white/10 bg-ink-950/95 backdrop-blur-xl thin-scroll">
                {searchResults.map((p) => {
                  const price = plotPrice(p);
                  return (
                    <button
                      key={p.id}
                      onClick={() => {
                        selectPlot(p.id);
                        setSearchOpen(false);
                        setQuery('');
                      }}
                      className="flex w-full items-center gap-2.5 px-4 py-3 text-left transition hover:bg-white/10"
                    >
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: STATUS_META[p.status].fill }}
                      />
                      <span className="text-[14px] font-semibold">Plot {p.id}</span>
                      <span className="ml-auto text-[12px] text-white/50">
                        {price ? `₹${formatINR(price)}` : `${p.areaSqft} sqft`}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <button
            onClick={toggleGps}
            className={`pill flex items-center gap-2 px-5 py-3 ${
              gpsState === 'on' ? 'text-blue-300' : gpsState === 'error' ? 'text-red-400' : ''
            }`}
          >
            <IconGps className="h-[18px] w-[18px]" />
            <span className="text-[15px] font-medium">GPS</span>
          </button>
        </div>

        {/* info + locate */}
        <div className="mt-2 flex gap-2">
          <button
            onClick={() => setPanel('info')}
            className="pill flex flex-1 items-center justify-center gap-2 px-4 py-3"
          >
            <IconInfo className="h-[18px] w-[18px] text-white/70" />
            <span className="text-[15px] font-medium">Info</span>
          </button>
          <button
            onClick={() => {
              if (!project.geo) return;
              const url = `https://www.google.com/maps/dir/?api=1&destination=${project.geo.origin.lat},${project.geo.origin.lng}`;
              window.open(url, '_blank', 'noopener,noreferrer');
            }}
            className="pill flex flex-1 items-center justify-center gap-2 px-4 py-3"
          >
            <svg viewBox="0 0 24 24" className="h-[18px] w-[18px] text-white/70" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinejoin="round">
              <path d="M21 3 3 10.5l7.5 3L14 21l7-18Z" />
            </svg>
            <span className="text-[15px] font-medium">Locate</span>
          </button>
        </div>
      </div>

      {/* ================= plot sheet ================= */}
      {selected && (
        <PlotSheet
          project={project}
          plot={selected}
          onClose={() => setSelectedId(null)}
          onLocate={() => apiRef.current?.flyToPlot(selected.id)}
          onEnquire={() => setPanel('enquiry')}
        />
      )}

      {/* ================= modals ================= */}
      {panel === 'info' && (
        <InfoModal
          project={project}
          tally={tally}
          onClose={() => setPanel(null)}
          onGallery={() => setPanel('gallery')}
          onDocs={() => setPanel('docs')}
          onEnquire={() => setPanel('enquiry')}
          waNumber={waNumber}
        />
      )}
      {panel === 'share' && <ShareModal project={project} onClose={() => setPanel(null)} />}
      {panel === 'gallery' && <GalleryModal project={project} onClose={() => setPanel(null)} />}
      {panel === 'docs' && <DocsModal project={project} onClose={() => setPanel(null)} />}
      {panel === 'enquiry' && (
        <EnquiryModal project={project} plotId={selectedId} onClose={() => setPanel(null)} />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */

function Toggle({
  label,
  on,
  onChange,
}: {
  label: string;
  on: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      onClick={() => onChange(!on)}
      role="switch"
      aria-checked={on}
      className="pill flex w-[168px] items-center justify-between px-4 py-2.5"
    >
      <span className="text-[15px] font-medium">{label}</span>
      <span
        className={`relative h-[26px] w-[46px] shrink-0 rounded-full transition ${
          on ? 'bg-emerald-500' : 'bg-white/25'
        }`}
      >
        <span
          className={`absolute top-[3px] h-5 w-5 rounded-full bg-white shadow transition-all ${
            on ? 'left-[23px]' : 'left-[3px]'
          }`}
        />
      </span>
    </button>
  );
}

function LegendRow({
  color,
  label,
  count,
  on,
  onClick,
}: {
  color: string;
  label: string;
  count: number;
  on: boolean;
  onClick: () => void;
}) {
  return (
    <button onClick={onClick} className="flex items-center gap-2.5 text-left">
      <span
        className="h-3 w-3 shrink-0 rounded-full ring-1 ring-black/40 transition"
        style={{ backgroundColor: on ? color : 'transparent', border: on ? 'none' : `2px solid ${color}` }}
      />
      <span
        className={`text-[14px] transition ${on ? 'text-white' : 'text-white/40'}`}
        style={{ textShadow: '0 1px 4px rgba(0,0,0,.9)' }}
      >
        {label}
      </span>
      <span
        className="text-[12px] font-semibold text-white/55"
        style={{ textShadow: '0 1px 4px rgba(0,0,0,.9)' }}
      >
        {count}
      </span>
    </button>
  );
}

function RoundBtn({
  children,
  label,
  onClick,
  active,
}: {
  children: React.ReactNode;
  label: string;
  onClick: () => void;
  active?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`flex h-[52px] w-[52px] items-center justify-center rounded-2xl border border-white/10
                  backdrop-blur-xl transition hover:bg-white/15 ${
                    active ? 'bg-emerald-500/30 text-emerald-200' : 'bg-black/45 text-white/85'
                  }`}
    >
      {children}
    </button>
  );
}

function InfoModal({
  project,
  tally,
  onClose,
  onGallery,
  onDocs,
  onEnquire,
  waNumber,
}: {
  project: Project;
  tally: Record<PlotStatus, number>;
  onClose: () => void;
  onGallery: () => void;
  onDocs: () => void;
  onEnquire: () => void;
  waNumber: string;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-6">
      <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />
      <div className="sheet-in relative max-h-[88vh] w-full overflow-y-auto rounded-t-3xl border border-white/10 bg-ink-950 thin-scroll sm:max-w-md sm:rounded-3xl">
        <div className="flex items-start justify-between border-b border-white/10 px-5 py-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-gold-500">
              {project.developer}
            </p>
            <h2 className="mt-1 text-xl font-bold">{project.name}</h2>
            <p className="mt-0.5 text-xs text-white/50">{project.location}</p>
          </div>
          <button onClick={onClose} aria-label="Close" className="rounded-full p-2 text-white/50 hover:bg-white/10">
            <IconClose />
          </button>
        </div>

        <div className="space-y-4 p-5">
          {project.tagline && (
            <p className="text-[13px] leading-relaxed text-white/70">{project.tagline}</p>
          )}

          <div className="grid grid-cols-2 gap-2">
            {ALL_STATUSES.map((s) => (
              <div key={s} className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: STATUS_META[s].fill }} />
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-white/50">
                    {STATUS_META[s].label}
                  </span>
                </div>
                <p className="mt-1 text-xl font-bold tabular-nums">{tally[s]}</p>
              </div>
            ))}
          </div>

          <div className="space-y-2">
            <ModalBtn onClick={onGallery} icon={<IconImage />} label="Photo & video gallery" />
            <ModalBtn onClick={onDocs} icon={<IconDoc />} label="Brochure & approvals" />
            <ModalBtn onClick={onEnquire} icon={<IconWhatsapp />} label="Request a callback" />
          </div>

          <a
            href={`https://wa.me/${waNumber}?text=${encodeURIComponent(`Hi! I'm interested in ${project.name}.`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3.5 text-sm font-bold text-white hover:bg-emerald-600"
          >
            <IconWhatsapp className="h-5 w-5" />
            Chat with sales
          </a>

          {project.rera && (
            <p className="text-[10px] leading-relaxed text-white/35">RERA: {project.rera}</p>
          )}

          <a href="/" className="block pt-1 text-center text-[10px] text-white/30 hover:text-white/60">
            Powered by Haathi Home
          </a>
        </div>
      </div>
    </div>
  );
}

function ModalBtn({
  onClick,
  icon,
  label,
}: {
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      className="flex w-full items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-3
                 text-left text-[13px] font-semibold text-white/90 transition hover:border-gold-600/50 hover:bg-white/[0.07]"
    >
      <span className="text-gold-500">{icon}</span>
      {label}
    </button>
  );
}
