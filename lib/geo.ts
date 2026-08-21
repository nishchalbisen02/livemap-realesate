/**
 * Georeferencing: local layout coordinates <-> real world lat/lng.
 *
 * Plots are authored in LOCAL FEET, exactly as they appear on the sanctioned
 * layout drawing (a 30 x 50 plot is 30 x 50 units, y increasing downward like
 * a printed plan). A project then carries a `geo` anchor saying where that
 * drawing sits on the earth and how it is rotated, so the same polygons can be
 * painted on satellite imagery.
 *
 * Keeping the drawing in feet is deliberate: the developer's CAD file, the
 * dimensions printed on the plan and the areas on the price list all stay
 * directly comparable, and re-siting the layout is one small edit here rather
 * than a rewrite of every polygon.
 */

export interface GeoRef {
  /** Where local coordinate (0, 0) sits on the earth. */
  origin: { lat: number; lng: number };
  /** Clockwise rotation of the drawing on the map, in degrees. */
  rotationDeg: number;
  /** Fine scale correction. 1 means one layout unit is exactly one foot. */
  scale: number;
}

export const FEET_TO_M = 0.3048;
const M_PER_DEG_LAT = 111_320;

export type LngLat = [number, number];

/** Metres of longitude per degree at a given latitude. */
function mPerDegLng(lat: number) {
  return M_PER_DEG_LAT * Math.cos((lat * Math.PI) / 180);
}

/**
 * Local layout point (feet, y down) -> [lng, lat].
 * GeoJSON order is [lng, lat], which is what both map engines expect.
 */
export function localToLngLat(x: number, y: number, geo: GeoRef): LngLat {
  const t = (geo.rotationDeg * Math.PI) / 180;
  const cos = Math.cos(t);
  const sin = Math.sin(t);
  const s = geo.scale ?? 1;

  // rotate clockwise in screen space
  const rx = (x * cos - y * sin) * s;
  const ry = (x * sin + y * cos) * s;

  const eastM = rx * FEET_TO_M;
  // local y grows downward = southward
  const northM = -ry * FEET_TO_M;

  const lat = geo.origin.lat + northM / M_PER_DEG_LAT;
  const lng = geo.origin.lng + eastM / mPerDegLng(geo.origin.lat);
  return [lng, lat];
}

/** [lng, lat] -> local layout point (feet, y down). Inverse of localToLngLat. */
export function lngLatToLocal(lng: number, lat: number, geo: GeoRef): { x: number; y: number } {
  const eastM = (lng - geo.origin.lng) * mPerDegLng(geo.origin.lat);
  const northM = (lat - geo.origin.lat) * M_PER_DEG_LAT;

  const rx = eastM / FEET_TO_M;
  const ry = -northM / FEET_TO_M;

  const s = geo.scale ?? 1;
  const t = (-geo.rotationDeg * Math.PI) / 180;
  const cos = Math.cos(t);
  const sin = Math.sin(t);

  return {
    x: (rx * cos - ry * sin) / s,
    y: (rx * sin + ry * cos) / s,
  };
}

/** Flat polygon array [x1,y1,x2,y2,...] -> a closed GeoJSON linear ring. */
export function pointsToRing(points: number[], geo: GeoRef): LngLat[] {
  const ring: LngLat[] = [];
  for (let i = 0; i < points.length; i += 2) {
    ring.push(localToLngLat(points[i], points[i + 1], geo));
  }
  // GeoJSON polygons must close back on the first vertex
  if (ring.length) ring.push(ring[0]);
  return ring;
}

/** Bounding box of a set of local points, as [[west,south],[east,north]]. */
export function ringBounds(ring: LngLat[]): [LngLat, LngLat] {
  let w = Infinity;
  let s = Infinity;
  let e = -Infinity;
  let n = -Infinity;
  for (const [lng, lat] of ring) {
    w = Math.min(w, lng);
    e = Math.max(e, lng);
    s = Math.min(s, lat);
    n = Math.max(n, lat);
  }
  return [
    [w, s],
    [e, n],
  ];
}

/** Great-circle distance in metres — used for the dimension labels. */
export function haversine(a: LngLat, b: LngLat): number {
  const R = 6_371_000;
  const dLat = ((b[1] - a[1]) * Math.PI) / 180;
  const dLng = ((b[0] - a[0]) * Math.PI) / 180;
  const la1 = (a[1] * Math.PI) / 180;
  const la2 = (b[1] * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Compass bearing of a plot's front edge, turned into "NORTH FACING" etc. */
export function bearingToFacing(from: LngLat, to: LngLat): string {
  const y = Math.sin(((to[0] - from[0]) * Math.PI) / 180) * Math.cos((to[1] * Math.PI) / 180);
  const x =
    Math.cos((from[1] * Math.PI) / 180) * Math.sin((to[1] * Math.PI) / 180) -
    Math.sin((from[1] * Math.PI) / 180) *
      Math.cos((to[1] * Math.PI) / 180) *
      Math.cos(((to[0] - from[0]) * Math.PI) / 180);
  const deg = (((Math.atan2(y, x) * 180) / Math.PI) + 360) % 360;
  const names = ['NORTH', 'NORTH-EAST', 'EAST', 'SOUTH-EAST', 'SOUTH', 'SOUTH-WEST', 'WEST', 'NORTH-WEST'];
  return names[Math.round(deg / 45) % 8];
}

/** 1500 -> "1,500.00 ft²  ·  139.4 m²" pieces for the plot label. */
export function areaLabels(sqft: number) {
  return {
    ft: `${sqft.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ft²`,
    m: `${(sqft * 0.092903).toFixed(1)} m²`,
  };
}

/** Default anchor used when a project has no geo yet — centre of Bhopal. */
export const DEFAULT_GEO: GeoRef = {
  origin: { lat: 23.2599, lng: 77.4126 },
  rotationDeg: 0,
  scale: 1,
};
