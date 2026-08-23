/** Core data model. One Project = one client layout = one shareable link. */

import type { GeoRef } from './geo';

export type PlotStatus = 'available' | 'reserved' | 'booked' | 'sold';

export const STATUS_META: Record<
  PlotStatus,
  { label: string; fill: string; stroke: string; dot: string }
> = {
  available: { label: 'Available', fill: '#22c55e', stroke: '#15803d', dot: 'bg-emerald-500' },
  reserved:  { label: 'On Hold',   fill: '#f59e0b', stroke: '#b45309', dot: 'bg-amber-500'  },
  booked:    { label: 'Booked',    fill: '#3b82f6', stroke: '#1d4ed8', dot: 'bg-blue-500'   },
  sold:      { label: 'Sold',      fill: '#ef4444', stroke: '#b91c1c', dot: 'bg-red-500'    },
};

export interface Plot {
  /** Plot number shown to buyers, e.g. "A-14" */
  id: string;
  /** Zone / block this plot belongs to (must match a Zone id) */
  zone: string;
  status: PlotStatus;
  /** Area in square feet */
  areaSqft: number;
  /** Optional frontage x depth in feet, e.g. "30 x 50" */
  dimensions?: string;
  /** N / S / E / W / NE ... */
  facing?: string;
  /** Rate per sqft in rupees. Total = areaSqft * ratePerSqft */
  ratePerSqft?: number;
  /** Set this to override the calculated total price */
  priceOverride?: number;
  /** Corner / park-facing / main-road etc. — shown as chips */
  highlights?: string[];
  /**
   * Polygon outline in layout coordinates: [x1,y1, x2,y2, ...]
   * Coordinates are in the project's `viewBox` space.
   */
  points: number[];
}

export interface Zone {
  id: string;
  name: string;
  /** Accent colour used when "colour by zone" is on */
  color: string;
}

export interface Amenity {
  id: string;
  name: string;
  /** club | park | temple | gate | water | school | shop */
  icon: string;
  /** Label anchor in layout coordinates */
  x: number;
  y: number;
  /** If set, the amenity is drawn as a filled area [x, y, w, h] instead of a pin */
  rect?: [number, number, number, number];
}

/** A road is a centre-line polyline stroked at `width` feet. */
export interface Road {
  points: number[];
  width: number;
  /** Closed ring (perimeter road) */
  closed?: boolean;
  name?: string;
}

export interface Project {
  slug: string;
  name: string;
  developer: string;
  location: string;
  /** Shown as a chip in the header, e.g. "RERA: PRM/KA/…" */
  rera?: string;
  tagline?: string;

  /** Coordinate space of all plot polygons: [minX, minY, width, height] */
  viewBox: [number, number, number, number];

  /** Optional background layout image (put file in /public and use "/layout.png") */
  layoutImage?: string;
  /** Optional satellite image aligned to the same viewBox */
  satelliteImage?: string;

  /**
   * The sanctioned layout drawing, laid over the satellite image.
   *
   * Kept as an SVG so it stays sharp when a buyer zooms onto one plot, and
   * positioned by the same `geo` anchor as the plots — so nudging the anchor
   * moves the artwork and the polygons together and they can never drift apart.
   */
  layoutOverlay?: {
    url: string;
    /** Size of the drawing on the ground, in the same feet as `points`. */
    widthFt: number;
    heightFt: number;
    /** 0..1, default 0.85 */
    opacity?: number;
  };

  /**
   * Where this drawing sits on the earth. Set it once in the admin
   * georeference tool and every plot lands on the satellite image.
   */
  geo?: GeoRef;

  zones: Zone[];
  plots: Plot[];
  amenities?: Amenity[];
  roads?: Road[];

  gallery?: { type: 'image' | 'video'; url: string; caption?: string }[];
  brochureUrl?: string;
  approvals?: { name: string; url: string }[];

  /** Per-project sales contact — falls back to the Haathi Home config */
  salesContact?: { name?: string; phone?: string; whatsapp?: string };
}

/** Total price for a plot, in rupees. */
export function plotPrice(p: Plot): number | null {
  if (typeof p.priceOverride === 'number') return p.priceOverride;
  if (typeof p.ratePerSqft === 'number') return p.areaSqft * p.ratePerSqft;
  return null;
}

/** 4500000 -> "45.00 L" ; 12500000 -> "1.25 Cr" */
export function formatINR(n: number): string {
  if (n >= 1e7) return `${(n / 1e7).toFixed(2)} Cr`;
  if (n >= 1e5) return `${(n / 1e5).toFixed(2)} L`;
  return n.toLocaleString('en-IN');
}

/** Centroid of a polygon, used for labels and fly-to. */
export function centroid(points: number[]): { x: number; y: number } {
  let x = 0;
  let y = 0;
  const n = points.length / 2;
  for (let i = 0; i < points.length; i += 2) {
    x += points[i];
    y += points[i + 1];
  }
  return { x: x / n, y: y / n };
}

/** Bounding box of a polygon. */
export function bbox(points: number[]) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (let i = 0; i < points.length; i += 2) {
    minX = Math.min(minX, points[i]);
    maxX = Math.max(maxX, points[i]);
    minY = Math.min(minY, points[i + 1]);
    maxY = Math.max(maxY, points[i + 1]);
  }
  return { minX, minY, maxX, maxY, w: maxX - minX, h: maxY - minY };
}
