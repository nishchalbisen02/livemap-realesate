'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Plot, PlotStatus, Project } from '@/lib/types';
import { STATUS_META, bbox, formatINR, plotPrice } from '@/lib/types';
import { lngLatToLocal } from '@/lib/geo';
import { site } from '@/lib/site.config';
import { HaathiMark } from '@/components/Logo';
import { LayoutCanvas, type ColorMode } from './LayoutCanvas';
import { PlotSheet } from './PlotSheet';
import { DocsModal, EnquiryModal, GalleryModal, TipsOverlay } from './Overlays';
import { usePanZoom } from './usePanZoom';
import {
  IconChevron,
  IconClose,
  IconDoc,
  IconGps,
  IconImage,
  IconInfo,
  IconMenu,
  IconMinus,
  IconPlus,
  IconSearch,
  IconTarget,
  IconWhatsapp,
} from './icons';

const ALL_STATUSES: PlotStatus[] = ['available', 'reserved', 'booked', 'sold'];

/** Set to false once the client has paid, or delete the watermark block below. */
const SHOW_DEMO_WATERMARK = true;

export function PlotViewer({ project }: { project: Project }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [vx, vy, vw, vh] = project.viewBox;
  const content = useMemo(() => ({ x: vx, y: vy, w: vw, h: vh }), [vx, vy, vw, vh]);

  const { view, scale, isPanning, flyTo, reset, zoomBy, wasDrag, handlers } = usePanZoom(
    containerRef,
    content
  );

  /* ---------------- filters ---------------- */
  const [zoneFilter, setZoneFilter] = useState<Set<string>>(new Set());
  const [statusFilter, setStatusFilter] = useState<Set<PlotStatus>>(new Set());
  const [query, setQuery] = useState('');
  const [colorMode, setColorMode] = useState<ColorMode>('status');
  const [expanded, setExpanded] = useState<null | 'zone' | 'status'>(null);
  const [searchOpen, setSearchOpen] = useState(false);

  /* ---------------- selection ---------------- */
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  /* ---------------- overlays ---------------- */
  const [panel, setPanel] = useState<null | 'gallery' | 'docs' | 'enquiry' | 'menu'>(null);
  const [showTips, setShowTips] = useState(true);

  /* ---------------- gps ---------------- */
  const [gps, setGps] = useState<{ x: number; y: number; accuracy?: number } | null>(null);
  const [gpsState, setGpsState] = useState<'off' | 'locating' | 'on' | 'error'>('off');
  const watchRef = useRef<number | null>(null);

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
    return project.plots.filter((p) => p.id.toLowerCase().includes(q)).slice(0, 7);
  }, [query, project.plots]);

  /* ---------------- actions ---------------- */
  const focusPlot = useCallback(
    (p: Plot, select = true) => {
      const b = bbox(p.points);
      flyTo({ x: b.minX, y: b.minY, w: b.w, h: b.h }, { pad: 7 });
      if (select) setSelectedId(p.id);
    },
    [flyTo]
  );

  const pendingRef = useRef<string | null>(null);
  const handlePlotDown = useCallback((p: Plot) => {
    pendingRef.current = p.id;
  }, []);

  const handleCanvasUp = useCallback(() => {
    const id = pendingRef.current;
    pendingRef.current = null;
    if (!id || wasDrag()) return;
    const p = plotById.get(id);
    if (p) focusPlot(p);
  }, [focusPlot, plotById, wasDrag]);

  /* Deep link */
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const id = new URLSearchParams(window.location.search).get('plot');
    if (!id) return;
    const p = project.plots.find((x) => x.id.toLowerCase() === id.toLowerCase());
    if (p) {
      setShowTips(false);
      const t = setTimeout(() => focusPlot(p), 420);
      return () => clearTimeout(t);
    }
  }, [project.plots, focusPlot]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    if (selectedId) url.searchParams.set('plot', selectedId);
    else url.searchParams.delete('plot');
    window.history.replaceState(null, '', url.toString());
  }, [selectedId]);

  /* ---------------- gps ---------------- */
  const latLngToLayout = useCallback(
    (lat: number, lng: number) => {
      if (!project.geo) return null;
      return lngLatToLocal(lng, lat, project.geo);
    },
    [project.geo]
  );

  const toggleGps = useCallback(() => {
    if (gpsState === 'on' || gpsState === 'locating') {
      if (watchRef.current !== null) navigator.geolocation.clearWatch(watchRef.current);
      watchRef.current = null;
      setGps(null);
      setGpsState('off');
      return;
    }
    if (typeof navigator === 'undefined' || !navigator.geolocation || !project.geo) {
      setGpsState('error');
      return;
    }
    setGpsState('locating');
    watchRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const pt = latLngToLayout(pos.coords.latitude, pos.coords.longitude);
        if (!pt) return;
        setGps({ ...pt, accuracy: pos.coords.accuracy * 3.28084 });
        setGpsState('on');
      },
      () => setGpsState('error'),
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 }
    );
  }, [gpsState, project.geo, latLngToLayout]);

  useEffect(
    () => () => {
      if (watchRef.current !== null && typeof navigator !== 'undefined') {
        navigator.geolocation.clearWatch(watchRef.current);
      }
    },
    []
  );

  const flyToGps = useCallback(() => {
    if (!gps) {
      toggleGps();
      return;
    }
    flyTo({ x: gps.x - 60, y: gps.y - 60, w: 120, h: 120 }, { pad: 1.4 });
  }, [gps, flyTo, toggleGps]);

  /* ---------------- keyboard ---------------- */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      if (e.key === 'Escape') {
        setSelectedId(null);
        setExpanded(null);
        setSearchOpen(false);
      }
      if (e.key === '+' || e.key === '=') zoomBy(1.3);
      if (e.key === '-' || e.key === '_') zoomBy(1 / 1.3);
      if (e.key.toLowerCase() === 'r') reset();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [zoomBy, reset]);

  const selected = selectedId ? plotById.get(selectedId) ?? null : null;
  const waNumber = project.salesContact?.whatsapp || site.contact.whatsapp;

  return (
    <div className="viewer-root fixed inset-0 overflow-hidden bg-[#0b0f0d] text-white">
      {/* ============ FULL-BLEED CANVAS ============ */}
      <div
        ref={containerRef}
        {...handlers}
        onPointerUp={(e) => {
          handlers.onPointerUp(e);
          handleCanvasUp();
        }}
        className="absolute inset-0"
        style={{ cursor: isPanning ? 'grabbing' : 'grab' }}
      >
        <LayoutCanvas
          project={project}
          view={view}
          scale={scale}
          visible={visible}
          selectedId={selectedId}
          hoveredId={hoveredId}
          colorMode={colorMode}
          gps={gps}
          onPlotDown={handlePlotDown}
          onPlotHover={setHoveredId}
        />
      </div>

      {/* soft vignette so floating controls stay readable over any layout */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at center, transparent 45%, rgba(5,8,7,.55) 100%)',
        }}
      />

      {/* ============ TOP LEFT — menu + project ============ */}
      <div className="pointer-events-none absolute left-3 top-3 z-30 flex items-center gap-2 sm:left-5 sm:top-5">
        <button
          onClick={() => setPanel(panel === 'menu' ? null : 'menu')}
          aria-label="Menu"
          className="glass pointer-events-auto flex h-11 w-11 items-center justify-center rounded-2xl text-white transition hover:bg-white/10"
        >
          <IconMenu className="h-5 w-5" />
        </button>

        <div className="glass pointer-events-auto max-w-[52vw] rounded-2xl px-4 py-2 sm:max-w-none">
          <p className="truncate text-[13px] font-bold leading-tight sm:text-sm">{project.name}</p>
          <p className="truncate text-[10px] leading-tight text-white/50">{project.location}</p>
        </div>
      </div>

      {/* ============ TOP RIGHT — inventory ============ */}
      <div className="absolute right-3 top-3 z-30 sm:right-5 sm:top-5">
        <div className="glass flex items-center gap-2 rounded-2xl px-3.5 py-2.5">
          <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,.9)]" />
          <span className="text-[13px] font-bold tabular-nums">{tally.available}</span>
          <span className="text-[11px] text-white/50">of {project.plots.length} free</span>
        </div>
      </div>

      {/* ============ LEFT RAIL — filters + search ============ */}
      <div className="absolute left-3 top-[72px] z-30 w-[194px] space-y-2 sm:left-5 sm:top-[84px]">
        {/* search */}
        <div className="glass overflow-hidden rounded-2xl">
          <button
            onClick={() => setSearchOpen((s) => !s)}
            className="flex w-full items-center gap-2.5 px-3.5 py-3 text-left transition hover:bg-white/5"
          >
            <IconSearch className="h-[18px] w-[18px] shrink-0 text-gold-400" />
            <span className="flex-1 text-[12px] font-semibold">Find a plot</span>
          </button>
          {searchOpen && (
            <div className="border-t border-white/10 p-2">
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Plot number…"
                className="w-full rounded-xl bg-white/5 px-3 py-2 text-[12px] text-white placeholder-white/30 outline-none focus:bg-white/10"
              />
              {searchResults.length > 0 && (
                <div className="mt-1.5 max-h-52 space-y-0.5 overflow-y-auto thin-scroll">
                  {searchResults.map((p) => {
                    const price = plotPrice(p);
                    return (
                      <button
                        key={p.id}
                        onClick={() => {
                          focusPlot(p);
                          setQuery('');
                          setSearchOpen(false);
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left transition hover:bg-white/10"
                      >
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: STATUS_META[p.status].fill }}
                        />
                        <span className="text-[11px] font-semibold">{p.id}</span>
                        <span className="ml-auto text-[10px] text-white/45">
                          {price ? `₹${formatINR(price)}` : `${p.areaSqft}sf`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Zones */}
        <FilterGroup
          label="Zones"
          active={zoneFilter.size > 0}
          open={expanded === 'zone'}
          onHeaderClick={() => setExpanded(expanded === 'zone' ? null : 'zone')}
          onToggle={() =>
            setZoneFilter((prev) => (prev.size ? new Set() : new Set(project.zones.map((z) => z.id))))
          }
        >
          {project.zones.map((z) => {
            const on = zoneFilter.size === 0 || zoneFilter.has(z.id);
            return (
              <Row
                key={z.id}
                color={z.color}
                label={z.name}
                count={project.plots.filter((p) => p.zone === z.id).length}
                checked={on}
                onClick={() =>
                  setZoneFilter((prev) => {
                    const next = new Set(prev.size ? prev : project.zones.map((x) => x.id));
                    if (next.has(z.id)) next.delete(z.id);
                    else next.add(z.id);
                    return next.size === project.zones.length ? new Set() : next;
                  })
                }
              />
            );
          })}
        </FilterGroup>

        {/* Status */}
        <FilterGroup
          label="Status"
          active={statusFilter.size > 0}
          open={expanded === 'status'}
          onHeaderClick={() => setExpanded(expanded === 'status' ? null : 'status')}
          onToggle={() =>
            setStatusFilter((prev) => (prev.size ? new Set() : new Set(['available'])))
          }
        >
          {ALL_STATUSES.map((s) => {
            const on = statusFilter.size === 0 || statusFilter.has(s);
            return (
              <Row
                key={s}
                color={STATUS_META[s].fill}
                label={STATUS_META[s].label}
                count={project.plots.filter((p) => p.status === s).length}
                checked={on}
                onClick={() =>
                  setStatusFilter((prev) => {
                    const next = new Set<PlotStatus>(prev.size ? prev : ALL_STATUSES);
                    if (next.has(s)) next.delete(s);
                    else next.add(s);
                    return next.size === ALL_STATUSES.length ? new Set() : next;
                  })
                }
              />
            );
          })}
        </FilterGroup>

        {/* colour mode */}
        <button
          onClick={() => setColorMode(colorMode === 'status' ? 'zone' : 'status')}
          className="glass w-full rounded-2xl px-3.5 py-2.5 text-left text-[11px] font-semibold transition hover:bg-white/5"
        >
          <span className="text-white/50">Colour by</span>{' '}
          <span className="text-gold-400">{colorMode === 'status' ? 'Status' : 'Zone'}</span>
        </button>
      </div>

      {/* ============ RIGHT RAIL — view controls ============ */}
      <div className="absolute right-3 top-[72px] z-30 flex flex-col gap-2 sm:right-5 sm:top-[84px]">
        <div className="glass overflow-hidden rounded-2xl">
          <Rail onClick={() => zoomBy(1.35)} label="Zoom in">
            <IconPlus />
          </Rail>
          <div className="mx-2 h-px bg-white/10" />
          <Rail onClick={() => zoomBy(1 / 1.35)} label="Zoom out">
            <IconMinus />
          </Rail>
        </div>

        <div className="glass overflow-hidden rounded-2xl">
          <Rail onClick={flyToGps} label="GPS — find me on site" tint={gpsState === 'on'}>
            <IconGps />
          </Rail>
          <div className="mx-2 h-px bg-white/10" />
          <Rail onClick={reset} label="Reset view">
            <IconTarget />
          </Rail>
          <div className="mx-2 h-px bg-white/10" />
          <Rail onClick={() => setShowTips(true)} label="How to use">
            <IconInfo />
          </Rail>
        </div>
      </div>

      {/* ============ DEMO WATERMARK ============ */}
      {SHOW_DEMO_WATERMARK && <DemoWatermark />}

      {/* ============ BOTTOM LEFT — brand wordmark ============ */}
      <div className="pointer-events-none absolute bottom-[78px] left-3 z-20 lg:bottom-6 lg:left-6">
        <div className="flex items-center gap-2.5">
          <HaathiMark className="h-9 w-9 text-gold-400 sm:h-11 sm:w-11" />
          <div>
            <p className="text-lg font-black leading-none tracking-tight sm:text-2xl">
              HAATHI<span className="text-gold-500"> HOME</span>
            </p>
            <p className="mt-1 text-[8px] font-bold uppercase tracking-[0.26em] text-white/40 sm:text-[9px]">
              Next-Gen Plot Viewer
            </p>
          </div>
        </div>
      </div>

      {/* ============ BOTTOM CENTRE — tips + legend ============ */}
      <div className="pointer-events-none absolute inset-x-0 bottom-4 z-10 flex justify-center sm:bottom-6">
        <div className="glass pointer-events-auto hidden items-center gap-3 rounded-2xl px-4 py-2.5 lg:flex">
          {ALL_STATUSES.map((s) => (
            <div key={s} className="flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-sm"
                style={{ backgroundColor: STATUS_META[s].fill }}
              />
              <span className="text-[10px] text-white/60">{STATUS_META[s].label}</span>
              <span className="text-[10px] font-bold tabular-nums">{tally[s]}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ============ BOTTOM RIGHT — scale + north ============ */}
      <div className="pointer-events-none absolute bottom-[78px] right-3 z-20 flex flex-col items-end gap-2 lg:bottom-6 lg:right-6">
        <ScaleBar scale={scale} />
        <p className="hidden text-[9px] text-white/30 lg:block">Drag to pan · scroll to zoom</p>
      </div>

      {/* ============ MOBILE ACTION BAR ============ */}
      <nav className="absolute inset-x-3 bottom-3 z-30 lg:hidden">
        <div className="glass flex items-center justify-around rounded-2xl px-2 py-1.5">
          <Tab onClick={() => setPanel('gallery')} icon={<IconImage />} label="Gallery" />
          <Tab onClick={() => setPanel('docs')} icon={<IconDoc />} label="Brochure" />
          <a
            href={`https://wa.me/${waNumber}?text=${encodeURIComponent(
              `Hi! I'm interested in ${project.name}.`
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-1 flex-col items-center gap-0.5 rounded-xl py-1.5 text-emerald-400"
          >
            <IconWhatsapp className="h-[18px] w-[18px]" />
            <span className="text-[9px] font-semibold">Enquire</span>
          </a>
        </div>
      </nav>

      {/* ============ HOVER CHIP ============ */}
      {hoveredId && hoveredId !== selectedId && <HoverChip plot={plotById.get(hoveredId)!} />}

      {showTips && <TipsOverlay onClose={() => setShowTips(false)} />}

      {selected && (
        <PlotSheet
          project={project}
          plot={selected}
          onClose={() => setSelectedId(null)}
          onLocate={() => focusPlot(selected, false)}
          onEnquire={() => setPanel('enquiry')}
        />
      )}

      {/* ============ SLIDE-OVER MENU ============ */}
      {panel === 'menu' && (
        <div className="absolute inset-0 z-50" onClick={() => setPanel(null)}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
          <div
            className="sheet-in absolute left-0 top-0 flex h-full w-[300px] flex-col border-r border-white/10 bg-[#0b0f0d] p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2.5">
                <HaathiMark className="h-9 w-9 text-gold-400" />
                <div>
                  <p className="text-base font-black leading-none">
                    HAATHI<span className="text-gold-500"> HOME</span>
                  </p>
                  <p className="mt-1 text-[8px] font-bold uppercase tracking-[0.2em] text-white/40">
                    Next-Gen Plot Viewer
                  </p>
                </div>
              </div>
              <button
                onClick={() => setPanel(null)}
                aria-label="Close menu"
                className="rounded-full p-1.5 text-white/50 hover:bg-white/10 hover:text-white"
              >
                <IconClose />
              </button>
            </div>

            <div className="mt-6">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-gold-500">
                {project.developer}
              </p>
              <h2 className="mt-1 text-xl font-bold leading-tight">{project.name}</h2>
              <p className="mt-1 text-xs text-white/45">{project.location}</p>
              {project.tagline && (
                <p className="mt-3 text-[13px] leading-relaxed text-white/70">{project.tagline}</p>
              )}
            </div>

            <div className="mt-6 space-y-2">
              <MenuItem onClick={() => setPanel('gallery')} icon={<IconImage />} label="Photo & video gallery" />
              <MenuItem onClick={() => setPanel('docs')} icon={<IconDoc />} label="Brochure & approvals" />
              <MenuItem
                onClick={() => {
                  setPanel(null);
                  setShowTips(true);
                }}
                icon={<IconInfo />}
                label="How to use"
              />
              <MenuItem onClick={() => setPanel('enquiry')} icon={<IconWhatsapp />} label="Request a callback" />
            </div>

            <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <div className="flex items-baseline justify-between">
                <p className="text-[10px] font-bold uppercase tracking-wider text-white/40">
                  Total plots
                </p>
                <p className="text-2xl font-bold tabular-nums">{project.plots.length}</p>
              </div>
              <div className="mt-3 space-y-1.5">
                {ALL_STATUSES.map((s) => (
                  <div key={s} className="flex items-center gap-2 text-[11px]">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: STATUS_META[s].fill }}
                    />
                    <span className="text-white/60">{STATUS_META[s].label}</span>
                    <span className="ml-auto font-bold tabular-nums">
                      {project.plots.filter((p) => p.status === s).length}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {project.rera && (
              <p className="mt-4 text-[10px] leading-relaxed text-white/35">RERA: {project.rera}</p>
            )}

            <a
              href="/"
              className="mt-auto flex items-center justify-center gap-2 rounded-xl border border-white/10 py-2.5 text-[10px] font-semibold text-white/40 transition hover:text-white"
            >
              Powered by Haathi Home
            </a>
          </div>
        </div>
      )}

      {panel === 'gallery' && <GalleryModal project={project} onClose={() => setPanel(null)} />}
      {panel === 'docs' && <DocsModal project={project} onClose={() => setPanel(null)} />}
      {panel === 'enquiry' && (
        <EnquiryModal project={project} plotId={selectedId} onClose={() => setPanel(null)} />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Pieces                                                             */
/* ------------------------------------------------------------------ */

function FilterGroup({
  label,
  active,
  open,
  onHeaderClick,
  onToggle,
  children,
}: {
  label: string;
  active: boolean;
  open: boolean;
  onHeaderClick: () => void;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="glass overflow-hidden rounded-2xl">
      <div className="flex items-center gap-2 px-3.5 py-2.5">
        <button onClick={onHeaderClick} className="flex flex-1 items-center gap-1.5 text-left">
          <span className="text-[12px] font-semibold">{label}</span>
          <IconChevron
            className={`h-3.5 w-3.5 text-white/40 transition ${open ? 'rotate-180' : ''}`}
          />
        </button>
        {/* iOS-style switch: on = filter applied */}
        <button
          onClick={onToggle}
          role="switch"
          aria-checked={active}
          aria-label={`Filter by ${label}`}
          className={`relative h-[18px] w-[32px] shrink-0 rounded-full transition ${
            active ? 'bg-gold-500' : 'bg-white/15'
          }`}
        >
          <span
            className={`absolute top-[2px] h-[14px] w-[14px] rounded-full bg-white transition-all ${
              active ? 'left-[16px]' : 'left-[2px]'
            }`}
          />
        </button>
      </div>
      {open && <div className="border-t border-white/10 p-1.5">{children}</div>}
    </div>
  );
}

function Row({
  color,
  label,
  count,
  checked,
  onClick,
}: {
  color: string;
  label: string;
  count: number;
  checked: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left transition hover:bg-white/10"
    >
      <span
        className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[4px] border transition ${
          checked ? 'border-transparent' : 'border-white/25'
        }`}
        style={{ backgroundColor: checked ? color : 'transparent' }}
      >
        {checked && (
          <svg viewBox="0 0 24 24" className="h-2.5 w-2.5 text-white" fill="none" stroke="currentColor" strokeWidth={5}>
            <path d="m4.5 12.5 5 5 10-11" />
          </svg>
        )}
      </span>
      <span className={`text-[11px] ${checked ? 'text-white' : 'text-white/40'}`}>{label}</span>
      <span className="ml-auto text-[10px] tabular-nums text-white/40">{count}</span>
    </button>
  );
}

function Rail({
  onClick,
  label,
  children,
  tint,
}: {
  onClick: () => void;
  label: string;
  children: React.ReactNode;
  tint?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`flex h-11 w-11 items-center justify-center transition hover:bg-white/10 ${
        tint ? 'text-blue-400' : 'text-white/80 hover:text-white'
      }`}
    >
      {children}
    </button>
  );
}

function Tab({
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
      className="flex flex-1 flex-col items-center gap-0.5 rounded-xl py-1.5 text-white/70 transition hover:text-white"
    >
      {icon}
      <span className="text-[9px] font-semibold">{label}</span>
    </button>
  );
}

function MenuItem({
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
      className="flex w-full items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-3.5 py-3 text-left
                 text-[13px] font-semibold text-white/90 transition hover:border-gold-600/50 hover:bg-white/[0.07]"
    >
      <span className="text-gold-500">{icon}</span>
      {label}
    </button>
  );
}

function HoverChip({ plot }: { plot: Plot }) {
  const price = plotPrice(plot);
  return (
    <div className="glass pointer-events-none absolute left-1/2 top-16 z-20 hidden -translate-x-1/2 items-center gap-2.5 rounded-full px-4 py-2 text-[11px] lg:flex">
      <span
        className="h-2 w-2 rounded-full"
        style={{ backgroundColor: STATUS_META[plot.status].fill }}
      />
      <span className="font-bold">Plot {plot.id}</span>
      <span className="text-white/45">{plot.areaSqft} sqft</span>
      {price && <span className="font-semibold text-gold-400">₹{formatINR(price)}</span>}
    </div>
  );
}

function ScaleBar({ scale }: { scale: number }) {
  const targets = [10, 20, 50, 100, 200, 500, 1000];
  const feet = targets.find((t) => t * scale >= 60) ?? 1000;
  return (
    <div className="glass rounded-xl px-2.5 py-1.5">
      <div
        className="h-1.5 border-x-2 border-b-2 border-white/60"
        style={{ width: Math.round(feet * scale) }}
      />
      <p className="mt-0.5 text-center text-[9px] font-semibold text-white/60">{feet} ft</p>
    </div>
  );
}

/**
 * Tiled diagonal watermark for unpaid demos.
 * Rendered in screen space (not the SVG) so it stays the same size at every
 * zoom level, and it tiles across the whole canvas so a client cannot simply
 * crop it out of a screenshot. Flip SHOW_DEMO_WATERMARK to false once paid.
 */
function DemoWatermark() {
  const tile = encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='300' height='190'>` +
      `<text x='4' y='120' transform='rotate(-24 4 120)' fill='rgba(255,255,255,0.055)' ` +
      `font-family='system-ui,sans-serif' font-size='15' font-weight='800' letter-spacing='4'>` +
      `HAATHI HOME DEMO</text></svg>`
  );
  return (
    <>
      <div
        className="pointer-events-none absolute inset-0 z-[15]"
        style={{ backgroundImage: `url("data:image/svg+xml,${tile}")` }}
        aria-hidden="true"
      />
      <p className="pointer-events-none absolute inset-x-0 top-[58px] z-20 text-center text-[9px] tracking-wide text-white/25 sm:top-[70px]">
        Demo version — complete payment to remove the watermark
      </p>
    </>
  );
}
