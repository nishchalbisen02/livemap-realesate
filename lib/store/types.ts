import type { PlotStatus } from '@/lib/types';

/**
 * The split that makes this workable:
 *
 *  - Plot GEOMETRY (polygons, zones, geo anchor) is authored content. It lives
 *    in data/projects/*.json, changes rarely, and belongs in git.
 *  - Plot STATE (who bought it, for how much, when) changes every day, needs
 *    several people editing at once, and belongs in a database.
 *
 * The viewer merges the two. If no database is configured the state falls back
 * to the status already written in the project JSON, so the app runs on a fresh
 * clone with zero setup.
 */
export interface PlotState {
  projectSlug: string;
  plotId: string;
  status: PlotStatus;
  buyerName: string | null;
  buyerPhone: string | null;
  /** Agreed sale value in rupees, which may differ from the list price. */
  amount: number | null;
  /** ISO date the plot was booked or sold. */
  bookedAt: string | null;
  /** Sales executive who owns this deal. */
  agent: string | null;
  notes: string | null;
  updatedAt: string;
}

export type PlotStatePatch = Partial<Omit<PlotState, 'projectSlug' | 'plotId' | 'updatedAt'>>;

export type LeadStatus = 'new' | 'contacted' | 'visit' | 'negotiating' | 'won' | 'lost';

export const LEAD_STATUS_META: Record<LeadStatus, { label: string; tone: string }> = {
  new: { label: 'New', tone: 'bg-blue-500' },
  contacted: { label: 'Contacted', tone: 'bg-amber-500' },
  visit: { label: 'Site visit', tone: 'bg-violet-500' },
  negotiating: { label: 'Negotiating', tone: 'bg-orange-500' },
  won: { label: 'Booked', tone: 'bg-emerald-500' },
  lost: { label: 'Lost', tone: 'bg-ink-500' },
};

export interface Lead {
  id: string;
  receivedAt: string;
  name: string;
  phone: string;
  budget: string | null;
  message: string | null;
  projectSlug: string | null;
  plotId: string | null;
  status: LeadStatus;
  notes: string | null;
}

export type LeadPatch = Partial<Pick<Lead, 'status' | 'notes'>>;

/** Everything the admin needs, independent of where the rows actually live. */
export interface Store {
  readonly kind: 'supabase' | 'json';
  getPlotStates(projectSlug: string): Promise<PlotState[]>;
  setPlotState(projectSlug: string, plotId: string, patch: PlotStatePatch): Promise<PlotState>;
  listLeads(projectSlug?: string): Promise<Lead[]>;
  addLead(lead: Omit<Lead, 'id' | 'status' | 'notes'>): Promise<Lead>;
  updateLead(id: string, patch: LeadPatch): Promise<void>;
}
