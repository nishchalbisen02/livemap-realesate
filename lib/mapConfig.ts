/**
 * Which base map the viewer draws on.
 *
 * "google" gives the exact look buyers already know (Hindi/English place
 * labels, Airbus/Maxar imagery) but needs a billed Google Cloud key.
 * "free" uses Esri World Imagery through MapLibre — no key, no bill, and it
 * still looks like satellite. The app works either way.
 */
export type MapProvider = 'google' | 'free';

export const GOOGLE_MAPS_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY ?? '';

export const MAP_PROVIDER: MapProvider =
  process.env.NEXT_PUBLIC_MAP_PROVIDER === 'google' && GOOGLE_MAPS_KEY ? 'google' : 'free';

/** Esri World Imagery — free to use with the attribution below. */
export const FREE_SATELLITE_TILES =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';

/** Transparent place-name layer drawn over the imagery. */
export const FREE_LABEL_TILES =
  'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}';

export const FREE_ATTRIBUTION =
  'Imagery © Esri, Maxar, Earthstar Geographics | © OpenStreetMap contributors';

/** Zoom at which individual plot numbers become readable. */
export const LABEL_MIN_ZOOM = 17.2;
/** Zoom at which the full plot detail block (area + facing) is drawn. */
export const DETAIL_MIN_ZOOM = 18.6;
