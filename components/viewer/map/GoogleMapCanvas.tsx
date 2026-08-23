'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Plot } from '@/lib/types';
import { STATUS_META } from '@/lib/types';
import { areaLabels, haversine, localToLngLat, pointsToRing, type LngLat } from '@/lib/geo';
import { DETAIL_MIN_ZOOM, LABEL_MIN_ZOOM } from '@/lib/mapConfig';
import { loadGoogleMaps } from './loadGoogle';
import type { MapApi, MapCanvasProps } from './types';

/** Screen-space position of every label we want to paint this frame. */
interface Painted {
  plot: Plot;
  cx: number;
  cy: number;
  angle: number;
  selected: boolean;
  /** Only computed for the selected plot. */
  edges?: { x: number; y: number; len: string; angle: number }[];
}

export function GoogleMapCanvas({
  project,
  geo,
  visible,
  selectedId,
  colorMode,
  gps,
  onPlotClick,
  onBearing,
  onReady,
  onEngineError,
}: MapCanvasProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const projRef = useRef<google.maps.MapCanvasProjection | null>(null);
  const gpsRef = useRef<{ dot: google.maps.Marker; ring: google.maps.Circle } | null>(null);
  const rafRef = useRef<number | null>(null);
  const styleFnRef = useRef<google.maps.Data.StylingFunction | null>(null);

  const [mapsApi, setMapsApi] = useState<typeof google.maps | null>(null);
  const [painted, setPainted] = useState<Painted[]>([]);
  const [zoom, setZoom] = useState(0);

  const zoneColor = useMemo(
    () => new Map(project.zones.map((z) => [z.id, z.color])),
    [project.zones]
  );

  /** Pre-computed rings, so panning never re-runs the trigonometry. */
  const rings = useMemo(() => {
    const m = new Map<string, LngLat[]>();
    for (const p of project.plots) m.set(p.id, pointsToRing(p.points, geo));
    return m;
  }, [project.plots, geo]);

  const plotById = useMemo(
    () => new Map(project.plots.map((p) => [p.id, p])),
    [project.plots]
  );

  /* Keep the latest render inputs reachable from Google's callbacks without
     tearing down and rebuilding the map every time a filter changes. */
  const live = useRef({ visible, selectedId, colorMode, rings, plotById, onPlotClick });
  live.current = { visible, selectedId, colorMode, rings, plotById, onPlotClick };

  /* ---------------- paint labels ---------------- */
  const repaint = useCallback(() => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      const map = mapRef.current;
      const proj = projRef.current;
      if (!map || !proj) return;

      const z = map.getZoom() ?? 0;
      setZoom(z);
      onBearing(map.getHeading?.() ?? 0);

      if (z < LABEL_MIN_ZOOM) {
        setPainted((prev) => (prev.length ? [] : prev));
        return;
      }

      const bounds = map.getBounds();
      const { visible: vis, selectedId: sel, rings: rg, plotById: pmap } = live.current;
      const out: Painted[] = [];

      for (const [id, ring] of rg) {
        if (!vis.has(id)) continue;
        const plot = pmap.get(id);
        if (!plot) continue;

        // ring is closed, so the last point repeats the first
        const n = ring.length - 1;
        if (n < 3) continue;

        let sx = 0;
        let sy = 0;
        for (let i = 0; i < n; i++) {
          sx += ring[i][0];
          sy += ring[i][1];
        }
        const centerLL = new google.maps.LatLng(sy / n, sx / n);
        if (bounds && !bounds.contains(centerLL)) continue;

        const cpx = proj.fromLatLngToContainerPixel(centerLL);
        if (!cpx) continue;

        // rotate the number to sit along the plot's longest edge, the way a
        // printed layout numbers its plots
        let best = 0;
        let bestLen = -1;
        for (let i = 0; i < n; i++) {
          const a = ring[i];
          const b = ring[(i + 1) % n];
          const len = haversine(a, b);
          if (len > bestLen) {
            bestLen = len;
            best = i;
          }
        }
        const a = proj.fromLatLngToContainerPixel(new google.maps.LatLng(ring[best][1], ring[best][0]));
        const b = proj.fromLatLngToContainerPixel(
          new google.maps.LatLng(ring[(best + 1) % n][1], ring[(best + 1) % n][0])
        );
        let angle = 0;
        if (a && b) {
          angle = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
          if (angle > 90) angle -= 180;
          if (angle < -90) angle += 180;
        }

        const isSel = id === sel;
        let edges: Painted['edges'];
        if (isSel && z >= DETAIL_MIN_ZOOM) {
          edges = [];
          for (let i = 0; i < n; i++) {
            const p1 = ring[i];
            const p2 = ring[(i + 1) % n];
            const mid = new google.maps.LatLng((p1[1] + p2[1]) / 2, (p1[0] + p2[0]) / 2);
            const mp = proj.fromLatLngToContainerPixel(mid);
            if (!mp) continue;
            const q1 = proj.fromLatLngToContainerPixel(new google.maps.LatLng(p1[1], p1[0]));
            const q2 = proj.fromLatLngToContainerPixel(new google.maps.LatLng(p2[1], p2[0]));
            let ea = 0;
            if (q1 && q2) {
              ea = (Math.atan2(q2.y - q1.y, q2.x - q1.x) * 180) / Math.PI;
              if (ea > 90) ea -= 180;
              if (ea < -90) ea += 180;
            }
            edges.push({
              x: mp.x,
              y: mp.y,
              len: `${haversine(p1, p2).toFixed(1)} m`,
              angle: ea,
            });
          }
        }

        out.push({ plot, cx: cpx.x, cy: cpx.y, angle, selected: isSel, edges });
      }

      setPainted(out);
    });
  }, [onBearing]);

  /* ---------------- init ---------------- */
  /* Load the SDK first; building the map is a separate effect so it only runs
     once the host div is actually attached. Doing both in one async effect
     races against StrictMode's mount/unmount/mount, where the ref is briefly
     null and the map would silently never get built. */
  useEffect(() => {
    let alive = true;
    loadGoogleMaps()
      .then((m) => alive && setMapsApi(m))
      .catch((e: Error) => alive && onEngineError(e.message));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    const maps = mapsApi;
    const host = hostRef.current;
    if (!maps || !host || mapRef.current) return;


    const first = project.plots[0];
    const center =
      first && rings.get(first.id)
        ? (() => {
            const r = rings.get(first.id)!;
            return { lat: r[0][1], lng: r[0][0] };
          })()
        : { lat: geo.origin.lat, lng: geo.origin.lng };

    const map = new maps.Map(host, {
      center,
      zoom: 17,
      mapTypeId: 'hybrid',
      tilt: 0,
      disableDefaultUI: true,
      gestureHandling: 'greedy',
      clickableIcons: false,
      keyboardShortcuts: false,
    });
    mapRef.current = map;

    /* A no-op overlay purely to borrow Google's pixel projection, so the
       labels can be ordinary React nodes instead of hand-built DOM. */
    const probe = new maps.OverlayView();
    probe.onAdd = () => {};
    probe.onRemove = () => {};
    probe.draw = () => {
      projRef.current = probe.getProjection();
      repaint();
    };
    probe.setMap(map);

    /* ---- sanctioned layout drawing, beneath the plots ----
       Google has no rotatable ground overlay, so the drawing is an <img>
       positioned by projecting two of its corners and rotated with CSS. */
    const ov = project.layoutOverlay;
    if (ov) {
      const tl = localToLngLat(0, 0, geo);
      const tr = localToLngLat(ov.widthFt, 0, geo);
      const bl = localToLngLat(0, ov.heightFt, geo);

      const layer = new maps.OverlayView();
      const img = document.createElement('img');
      img.src = ov.url;
      img.style.position = 'absolute';
      img.style.transformOrigin = 'top left';
      img.style.opacity = String(ov.opacity ?? 0.85);
      img.style.pointerEvents = 'none';

      layer.onAdd = () => {
        layer.getPanes()?.mapPane.appendChild(img);
      };
      layer.onRemove = () => img.remove();
      layer.draw = () => {
        const proj = layer.getProjection();
        if (!proj) return;
        const p0 = proj.fromLatLngToDivPixel(new maps.LatLng(tl[1], tl[0]));
        const p1 = proj.fromLatLngToDivPixel(new maps.LatLng(tr[1], tr[0]));
        const p2 = proj.fromLatLngToDivPixel(new maps.LatLng(bl[1], bl[0]));
        if (!p0 || !p1 || !p2) return;
        const wpx = Math.hypot(p1.x - p0.x, p1.y - p0.y);
        const hpx = Math.hypot(p2.x - p0.x, p2.y - p0.y);
        const angle = (Math.atan2(p1.y - p0.y, p1.x - p0.x) * 180) / Math.PI;
        img.style.left = `${p0.x}px`;
        img.style.top = `${p0.y}px`;
        img.style.width = `${wpx}px`;
        img.style.height = `${hpx}px`;
        img.style.transform = `rotate(${angle}deg)`;
      };
      layer.setMap(map);
    }

    /* ---- plots as a GeoJSON data layer ---- */
    map.data.addGeoJson({
      type: 'FeatureCollection',
      features: project.plots.map((p) => ({
        type: 'Feature' as const,
        id: p.id,
        properties: { id: p.id },
        geometry: {
          type: 'Polygon' as const,
          coordinates: [rings.get(p.id)!],
        },
      })),
    });

    const styleFn: google.maps.Data.StylingFunction = (feature) => {
      const id = String(feature.getProperty('id'));
      const { visible: vis, selectedId: sel, colorMode: cm, plotById: pmap } = live.current;
      const plot = pmap.get(id);
      if (!plot) return {};
      const on = vis.has(id);
      const isSel = id === sel;
      const base =
        cm === 'zone'
          ? zoneColor.get(plot.zone) ?? '#9ca3af'
          : cm === 'status'
            ? STATUS_META[plot.status].fill
            : '#e5e7eb';
      return {
        fillColor: isSel ? '#2f8fff' : base,
        fillOpacity: on ? (isSel ? 0.9 : cm === 'none' ? 0.5 : 0.62) : 0.06,
        strokeColor: isSel ? '#ffffff' : '#0b0f0d',
        strokeWeight: isSel ? 2.5 : 0.8,
        strokeOpacity: on ? 0.9 : 0.15,
        clickable: on,
        zIndex: isSel ? 10 : 1,
      };
    };
    styleFnRef.current = styleFn;
    map.data.setStyle(styleFn);

    map.data.addListener('click', (e: google.maps.Data.MouseEvent) => {
      const id = e.feature.getProperty('id');
      if (id) live.current.onPlotClick(String(id));
    });

    map.addListener('bounds_changed', repaint);
    map.addListener('idle', repaint);

    /* ---- imperative handle ---- */
    const fitProject = () => {
      const b = new maps.LatLngBounds();
      for (const ring of rings.values()) {
        for (const [lng, lat] of ring) b.extend({ lat, lng });
      }
      // A project may be overlay-only while its plots are still being traced,
      // so fall back to the drawing's own extent.
      if (rings.size === 0 && ov) {
        for (const c of [
          localToLngLat(0, 0, geo),
          localToLngLat(ov.widthFt, 0, geo),
          localToLngLat(ov.widthFt, ov.heightFt, geo),
          localToLngLat(0, ov.heightFt, geo),
        ]) {
          b.extend({ lat: c[1], lng: c[0] });
        }
      }
      if (!b.isEmpty()) map.fitBounds(b, 48);
    };

    const api: MapApi = {
      fitProject,
      flyToPlot: (id) => {
        const ring = rings.get(id);
        if (!ring) return;
        const b = new maps.LatLngBounds();
        for (const [lng, lat] of ring) b.extend({ lat, lng });
        map.fitBounds(b, 130);
      },
      flyTo: (c, z) => {
        map.panTo({ lat: c[1], lng: c[0] });
        if (z) map.setZoom(z);
      },
      zoomBy: (d) => map.setZoom((map.getZoom() ?? 17) + d),
      setTilt: (t) => map.setTilt(t),
      getTilt: () => map.getTilt() ?? 0,
      resetNorth: () => {
        map.setHeading?.(0);
        onBearing(0);
      },
    };

    fitProject();
    onReady(api);

    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
    // Rebuilding the map on every prop tick would be ruinous; the `live` ref
    // carries the changing values into Google's callbacks instead.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapsApi]);

  /* ---------------- restyle on filter / selection change ---------------- */
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleFnRef.current) return;
    // Re-applying the same function makes Google re-evaluate every feature
    // against the freshly updated `live` ref.
    map.data.setStyle(styleFnRef.current);
    repaint();
  }, [visible, selectedId, colorMode, repaint]);

  /* ---------------- GPS marker ---------------- */
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !window.google?.maps) return;

    if (!gps) {
      gpsRef.current?.dot.setMap(null);
      gpsRef.current?.ring.setMap(null);
      gpsRef.current = null;
      return;
    }

    const pos = { lat: gps.lat, lng: gps.lng };
    if (!gpsRef.current) {
      gpsRef.current = {
        dot: new google.maps.Marker({
          map,
          position: pos,
          zIndex: 999,
          icon: {
            path: google.maps.SymbolPath.CIRCLE,
            scale: 7,
            fillColor: '#2f8fff',
            fillOpacity: 1,
            strokeColor: '#ffffff',
            strokeWeight: 3,
          },
        }),
        ring: new google.maps.Circle({
          map,
          center: pos,
          radius: gps.accuracy,
          fillColor: '#2f8fff',
          fillOpacity: 0.12,
          strokeColor: '#2f8fff',
          strokeOpacity: 0.4,
          strokeWeight: 1,
          clickable: false,
        }),
      };
    } else {
      gpsRef.current.dot.setPosition(pos);
      gpsRef.current.ring.setCenter(pos);
      gpsRef.current.ring.setRadius(gps.accuracy);
    }
  }, [gps]);

  const showDetail = zoom >= DETAIL_MIN_ZOOM;

  return (
    <>
      <div ref={hostRef} className="absolute inset-0" />

      {/* Plot numbers and the selected plot's dimensions, drawn above the map. */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {painted.map((p) => (
          <div key={p.plot.id}>
            <div
              className="absolute whitespace-nowrap"
              style={{
                left: p.cx,
                top: p.cy,
                transform: `translate(-50%,-50%) rotate(${p.angle}deg)`,
              }}
            >
              <span
                className={`block text-center font-black leading-none drop-shadow-[0_1px_2px_rgba(0,0,0,.9)] ${
                  p.selected ? 'text-white' : 'text-white/90'
                }`}
                style={{ fontSize: p.selected && showDetail ? 26 : 12 }}
              >
                {p.plot.id}
              </span>
              {p.selected && showDetail && (
                <span className="mt-1 block text-center text-[10px] font-semibold leading-tight text-white/90 drop-shadow-[0_1px_2px_rgba(0,0,0,.9)]">
                  {areaLabels(p.plot.areaSqft).ft}
                  <br />
                  {areaLabels(p.plot.areaSqft).m}
                  <br />
                  {(p.plot.facing ?? '').toUpperCase()} FACING
                </span>
              )}
            </div>

            {p.edges?.map((e, i) => (
              <div
                key={i}
                className="absolute whitespace-nowrap rounded bg-black/45 px-1 text-[9px] font-bold text-white"
                style={{
                  left: e.x,
                  top: e.y,
                  transform: `translate(-50%,-50%) rotate(${e.angle}deg)`,
                }}
              >
                {e.len}
              </div>
            ))}
          </div>
        ))}
      </div>
    </>
  );
}
