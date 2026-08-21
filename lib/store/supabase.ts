import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { getProject } from '@/lib/projects';
import type { Lead, LeadPatch, PlotState, PlotStatePatch, Store } from './types';

/** Rows as they exist in Postgres — snake_case, unlike the app's camelCase. */
interface PlotStateRow {
  project_slug: string;
  plot_id: string;
  status: PlotState['status'];
  buyer_name: string | null;
  buyer_phone: string | null;
  amount: number | null;
  booked_at: string | null;
  agent: string | null;
  notes: string | null;
  updated_at: string;
}

interface LeadRow {
  id: string;
  received_at: string;
  name: string;
  phone: string;
  budget: string | null;
  message: string | null;
  project_slug: string | null;
  plot_id: string | null;
  status: Lead['status'];
  notes: string | null;
}

const toPlotState = (r: PlotStateRow): PlotState => ({
  projectSlug: r.project_slug,
  plotId: r.plot_id,
  status: r.status,
  buyerName: r.buyer_name,
  buyerPhone: r.buyer_phone,
  amount: r.amount,
  bookedAt: r.booked_at,
  agent: r.agent,
  notes: r.notes,
  updatedAt: r.updated_at,
});

const toLead = (r: LeadRow): Lead => ({
  id: r.id,
  receivedAt: r.received_at,
  name: r.name,
  phone: r.phone,
  budget: r.budget,
  message: r.message,
  projectSlug: r.project_slug,
  plotId: r.plot_id,
  status: r.status,
  notes: r.notes,
});

export function createSupabaseStore(url: string, serviceKey: string): Store {
  // The service-role key bypasses row-level security, so this client must only
  // ever be constructed on the server. It is never imported by a client file.
  const db: SupabaseClient = createClient(url, serviceKey, {
    auth: { persistSession: false },
  });

  return {
    kind: 'supabase',

    async getPlotStates(projectSlug) {
      const { data, error } = await db
        .from('plot_states')
        .select('*')
        .eq('project_slug', projectSlug);
      if (error) throw new Error(`plot_states read failed: ${error.message}`);

      const saved = new Map((data as PlotStateRow[]).map((r) => [r.plot_id, toPlotState(r)]));
      const project = getProject(projectSlug);
      if (!project) return [...saved.values()];

      const now = new Date().toISOString();
      return project.plots.map(
        (p) =>
          saved.get(p.id) ?? {
            projectSlug,
            plotId: p.id,
            status: p.status,
            buyerName: null,
            buyerPhone: null,
            amount: null,
            bookedAt: null,
            agent: null,
            notes: null,
            updatedAt: now,
          }
      );
    },

    async setPlotState(projectSlug, plotId, patch) {
      const row: Partial<PlotStateRow> = {
        project_slug: projectSlug,
        plot_id: plotId,
        updated_at: new Date().toISOString(),
      };
      if (patch.status !== undefined) row.status = patch.status;
      if (patch.buyerName !== undefined) row.buyer_name = patch.buyerName;
      if (patch.buyerPhone !== undefined) row.buyer_phone = patch.buyerPhone;
      if (patch.amount !== undefined) row.amount = patch.amount;
      if (patch.bookedAt !== undefined) row.booked_at = patch.bookedAt;
      if (patch.agent !== undefined) row.agent = patch.agent;
      if (patch.notes !== undefined) row.notes = patch.notes;

      const { data, error } = await db
        .from('plot_states')
        .upsert(row, { onConflict: 'project_slug,plot_id' })
        .select()
        .single();
      if (error) throw new Error(`plot_states write failed: ${error.message}`);
      return toPlotState(data as PlotStateRow);
    },

    async listLeads(projectSlug) {
      let q = db.from('leads').select('*').order('received_at', { ascending: false });
      if (projectSlug) q = q.eq('project_slug', projectSlug);
      const { data, error } = await q;
      if (error) throw new Error(`leads read failed: ${error.message}`);
      return (data as LeadRow[]).map(toLead);
    },

    async addLead(lead) {
      const { data, error } = await db
        .from('leads')
        .insert({
          received_at: lead.receivedAt,
          name: lead.name,
          phone: lead.phone,
          budget: lead.budget,
          message: lead.message,
          project_slug: lead.projectSlug,
          plot_id: lead.plotId,
          status: 'new',
        })
        .select()
        .single();
      if (error) throw new Error(`lead insert failed: ${error.message}`);
      return toLead(data as LeadRow);
    },

    async updateLead(id, patch: LeadPatch) {
      const { error } = await db.from('leads').update(patch).eq('id', id);
      if (error) throw new Error(`lead update failed: ${error.message}`);
    },
  };
}
