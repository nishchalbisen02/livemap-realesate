import type { Project } from '@/lib/types';
import type { GeoRef, LngLat } from '@/lib/geo';

export type ColorMode = 'status' | 'zone' | 'none';

export interface GpsFix {
  lat: number;
  lng: number;
  accuracy: number;
}

/** Imperative handle each map engine hands back to the shared chrome. */
export interface MapApi {
  fitProject: (animate?: boolean) => void;
  flyToPlot: (id: string) => void;
  flyTo: (center: LngLat, zoom?: number) => void;
  zoomBy: (delta: number) => void;
  setTilt: (deg: number) => void;
  getTilt: () => number;
  resetNorth: () => void;
}

export interface MapCanvasProps {
  project: Project;
  geo: GeoRef;
  /** Plot ids passing the current filters. Others render faint and inert. */
  visible: Set<string>;
  selectedId: string | null;
  colorMode: ColorMode;
  gps: GpsFix | null;
  onPlotClick: (id: string) => void;
  onBearing: (deg: number) => void;
  /** Fired when this engine cannot run, so the viewer can switch engines. */
  onEngineError: (message: string) => void;
  onReady: (api: MapApi) => void;
}
