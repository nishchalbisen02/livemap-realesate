'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { Plot } from '@/lib/types';
import { STATUS_META } from '@/lib/types';
import { areaLabels, haversine, localToLngLat, pointsToRing, type LngLat } from '@/lib/geo';
import {
  DETAIL_MIN_ZOOM,
  FREE_ATTRIBUTION,
  FREE_LABEL_TILES,
  FREE_SATELLITE_TILES,
  LABEL_MIN_ZOOM,
} from '@/lib/mapConfig';
import type { MapApi, MapCanvasProps } from './types';

interface Painted {
  plot: Plot;
  cx: number;
  cy: number;
  angle: number;
  selected: boolean;
  edges?: { x: number; y: number; len: string; angle: number }[];
}

/**
 * No-API-key satellite viewer built on MapLibre + Esri World Imagery.
 * Feature-for-feature equivalent to the Google canvas, so the rest of the
 * viewer never needs to know which engine is running.
 */
export function FreeMapCanvas({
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
  const mapRef = useRef<maplibregl.Map | null>(null);
  const gpsMarker = useRef<maplibregl.Marker | null>(null);
  const rafRef = useRef<number | null>(null);
  const [painted, setPainted] = useState<Painted[]>([]);
  const [zoom, setZoom] = useState(0);

  const zoneColor = useMemo(
    () => new Map(project.zones.map((z) => [z.id, z.color])),
    [project.zones]
  );

  const rings = useMemo(() => {
    const m = new Map<string, LngLat[]>();
    for (const p of project.plots) m.set(p.id, pointsToRing(p.points, geo));
    return m;
  }, [project.plots, geo]);

  const plotById = useMemo(
    () => new Map(project.plots.map((p) => [p.id, p])),
    [project.plots]
  );

  /** GeoJSON carrying its own paint values, so filters are one setData call. */
  const buildData = useCallback((): GeoJSON.FeatureCollection => {
    return {
      type: 'FeatureCollection',
      features: project.plots.map((p) => {
        const on = visible.has(p.id);
        const isSel = p.id === selectedId;
        const base =
          colorMode === 'zone'
            ? zoneColor.get(p.zone) ?? '#9ca3af'
            : colorMode === 'status'
              ? STATUS_META[p.status].fill
              : '#e5e7eb';
        return {
          type: 'Feature' as const,
          id: p.id,
          properties: {
            id: p.id,
            color: isSel ? '#2f8fff' : base,
            opacity: on ? (isSel ? 0.9 : colorMode === 'none' ? 0.5 : 0.62) : 0.06,
            line: isSel ? '#ffffff' : '#0b0f0d',
            lineWidth: isSel ? 2.5 : 0.8,
            lineOpacity: on ? 0.9 : 0.15,
          },
          geometry: { type: 'Polygon' as const, coordinates: [rings.get(p.id)!] },
        };
      }),
    };
  }, [project.plots, visible, selectedId, colorMode, zoneColor, rings]);

  const live = useRef({ visible, selectedId, rings, plotById, onPlotClick });
  live.current = { visible, selectedId, rings, plotById, onPlotClick };

  const repaint = useCallback(() => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      const map = mapRef.current;
      if (!map) return;

      const z = map.getZoom();
      setZoom(z);
      onBearing(map.getBearing());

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
        const n = ring.length - 1;
        if (n < 3) continue;

        let sx = 0;
        let sy = 0;
        for (let i = 0; i < n; i++) {
          sx += ring[i][0];
          sy += ring[i][1];
        }
        const center: LngLat = [sx / n, sy / n];
        if (!bounds.contains(center)) continue;

        const c = map.project(center);

        let best = 0;
        let bestLen = -1;
        for (let i = 0; i < n; i++) {
          const len = haversine(ring[i], ring[(i + 1) % n]);
          if (len > bestLen) {
            bestLen = len;
            best = i;
          }
        }
        const a = map.project(ring[best]);
        const b = map.project(ring[(best + 1) % n]);
        let angle = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
        if (angle > 90) angle -= 180;
        if (angle < -90) angle += 180;

        const isSel = id === sel;
        let edges: Painted['edges'];
        if (isSel && z >= DETAIL_MIN_ZOOM) {
          edges = [];
          for (let i = 0; i < n; i++) {
            const p1 = ring[i];
            const p2 = ring[(i + 1) % n];
            const mp = map.project([(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2]);
            const q1 = map.project(p1);
            const q2 = map.project(p2);
            let ea = (Math.atan2(q2.y - q1.y, q2.x - q1.x) * 180) / Math.PI;
            if (ea > 90) ea -= 180;
            if (ea < -90) ea += 180;
            edges.push({ x: mp.x, y: mp.y, len: `${haversine(p1, p2).toFixed(1)} m`, angle: ea });
          }
        }

        out.push({ plot, cx: c.x, cy: c.y, angle, selected: isSel, edges });
      }
      setPainted(out);
    });
  }, [onBearing]);

  /* ---------------- init ---------------- */
  useEffect(() => {
    if (!hostRef.current) return;

    const map = new maplibregl.Map({
      container: hostRef.current,
      attributionControl: false,
      style: {
        version: 8,
        sources: {
          sat: {
            type: 'raster',
            tiles: [FREE_SATELLITE_TILES],
            tileSize: 256,
            maxzoom: 19,
            attribution: FREE_ATTRIBUTION,
          },
          places: { type: 'raster', tiles: [FREE_LABEL_TILES], tileSize: 256, maxzoom: 19 },
        },
        layers: [
          { id: 'sat', type: 'raster', source: 'sat' },
          { id: 'places', type: 'raster', source: 'places' },
        ],
      },
      center: [geo.origin.lng, geo.origin.lat],
      zoom: 16.5,
      maxPitch: 60,
    });
    mapRef.current = map;
    map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-right');

    map.on('load', () => {
      // The sanctioned drawing goes underneath the plots, pinned by the same
      // geo anchor so artwork and polygons move as one.
      const ov = project.layoutOverlay;
      if (ov) {
        map.addSource('layout', {
          type: 'image',
          url: ov.url,
          coordinates: [
            localToLngLat(0, 0, geo),
            localToLngLat(ov.widthFt, 0, geo),
            localToLngLat(ov.widthFt, ov.heightFt, geo),
            localToLngLat(0, ov.heightFt, geo),
          ],
        });
        map.addLayer({
          id: 'layout',
          type: 'raster',
          source: 'layout',
          paint: { 'raster-opacity': ov.opacity ?? 0.85, 'raster-fade-duration': 0 },
        });
      }

      map.addSource('plots', { type: 'geojson', data: buildData() });
      map.addLayer({
        id: 'plots-fill',
        type: 'fill',
        source: 'plots',
        paint: {
          'fill-color': ['get', 'color'],
          'fill-opacity': ['get', 'opacity'],
        },
      });
      map.addLayer({
        id: 'plots-line',
        type: 'line',
        source: 'plots',
        paint: {
          'line-color': ['get', 'line'],
          'line-width': ['get', 'lineWidth'],
          'line-opacity': ['get', 'lineOpacity'],
        },
      });

      map.on('click', 'plots-fill', (e) => {
        const f = e.features?.[0];
        const id = f?.properties?.id;
        if (id && live.current.visible.has(String(id))) live.current.onPlotClick(String(id));
      });
      map.on('mouseenter', 'plots-fill', () => (map.getCanvas().style.cursor = 'pointer'));
      map.on('mouseleave', 'plots-fill', () => (map.getCanvas().style.cursor = ''));

      const fitProject = (animate = false) => {
        const b = new maplibregl.LngLatBounds();
        for (const ring of rings.values()) for (const c of ring) b.extend(c);
        // A project may be overlay-only while its plots are still being traced,
        // so fall back to the drawing's own extent.
        if (rings.size === 0 && ov) {
          b.extend(localToLngLat(0, 0, geo));
          b.extend(localToLngLat(ov.widthFt, 0, geo));
          b.extend(localToLngLat(ov.widthFt, ov.heightFt, geo));
          b.extend(localToLngLat(0, ov.heightFt, geo));
        }
        if (!b.isEmpty()) map.fitBounds(b, { padding: 56, duration: animate ? 900 : 0 });
      };

      const api: MapApi = {
        fitProject,
        flyToPlot: (id) => {
          const ring = rings.get(id);
          if (!ring) return;
          const b = new maplibregl.LngLatBounds();
          for (const c of ring) b.extend(c);
          map.fitBounds(b, { padding: 150, duration: 800, maxZoom: 20 });
        },
        flyTo: (c, z) => map.flyTo({ center: c, zoom: z ?? map.getZoom(), duration: 900 }),
        zoomBy: (d) => map.easeTo({ zoom: map.getZoom() + d, duration: 260 }),
        setTilt: (t) => map.easeTo({ pitch: t, duration: 600 }),
        getTilt: () => map.getPitch(),
        resetNorth: () => map.easeTo({ bearing: 0, pitch: 0, duration: 500 }),
      };

      fitProject();
      onReady(api);
      repaint();
    });

    map.on('move', repaint);
    map.on('zoom', repaint);
    map.on('rotate', repaint);

    map.on('error', (e) => onEngineError(String(e?.error?.message ?? 'Map tiles failed to load')));

    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ---------------- restyle ---------------- */
  useEffect(() => {
    const src = mapRef.current?.getSource('plots') as maplibregl.GeoJSONSource | undefined;
    src?.setData(buildData());
    repaint();
  }, [buildData, repaint]);

  /* ---------------- gps ---------------- */
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (!gps) {
      gpsMarker.current?.remove();
      gpsMarker.current = null;
      return;
    }
    if (!gpsMarker.current) {
      const el = document.createElement('div');
      el.className = 'h-4 w-4 rounded-full border-[3px] border-white bg-[#2f8fff] shadow-lg';
      gpsMarker.current = new maplibregl.Marker({ element: el })
        .setLngLat([gps.lng, gps.lat])
        .addTo(map);
    } else {
      gpsMarker.current.setLngLat([gps.lng, gps.lat]);
    }
  }, [gps]);

  const showDetail = zoom >= DETAIL_MIN_ZOOM;

  return (
    <>
      <div ref={hostRef} className="absolute inset-0" />
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {painted.map((p) => (
          <div key={p.plot.id}>
            <div
              className="absolute whitespace-nowrap"
              style={{ left: p.cx, top: p.cy, transform: `translate(-50%,-50%) rotate(${p.angle}deg)` }}
            >
              <span
                className="block text-center font-black leading-none text-white drop-shadow-[0_1px_2px_rgba(0,0,0,.9)]"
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
                style={{ left: e.x, top: e.y, transform: `translate(-50%,-50%) rotate(${e.angle}deg)` }}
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
