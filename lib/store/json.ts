import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { getProject } from '@/lib/projects';
import type { Lead, LeadPatch, PlotState, PlotStatePatch, Store } from './types';

/**
 * File-backed store. Good enough for one person running the business off a
 * laptop, and it means the app works on a fresh clone with no accounts to
 * create. Swap in Supabase the moment two people need to edit at once.
 */
const DIR = path.join(process.cwd(), 'data', 'state');
const LEADS = path.join(process.cwd(), 'data', 'leads.json');

function readJson<T>(file: string, fallback: T): T {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf-8')) as T;
  } catch {
    return fallback;
  }
}

function writeJson(file: string, data: unknown) {
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    if (code === 'EROFS' || code === 'EACCES' || code === 'EPERM') {
      // Serverless hosts give you a read-only filesystem. Say so plainly
      // instead of surfacing a stack trace to whoever is running the CRM.
      throw new Error(
        'This deployment cannot save changes because its filesystem is read-only. ' +
          'Connect Supabase (see supabase/schema.sql) to run the CRM in production.'
      );
    }
    throw err;
  }
}

const stateFile = (slug: string) => path.join(DIR, `${slug}.json`);

function blank(projectSlug: string, plotId: string, status: PlotState['status']): PlotState {
  return {
    projectSlug,
    plotId,
    status,
    buyerName: null,
    buyerPhone: null,
    amount: null,
    bookedAt: null,
    agent: null,
    notes: null,
    updatedAt: new Date().toISOString(),
  };
}

export const jsonStore: Store = {
  kind: 'json',

  async getPlotStates(projectSlug) {
    const saved = readJson<Record<string, PlotState>>(stateFile(projectSlug), {});
    const project = getProject(projectSlug);
    if (!project) return Object.values(saved);

    // Seed from the authored JSON so a project with no saved state still
    // reports the statuses the layout was published with.
    return project.plots.map(
      (p) => saved[p.id] ?? blank(projectSlug, p.id, p.status)
    );
  },

  async setPlotState(projectSlug, plotId, patch) {
    const saved = readJson<Record<string, PlotState>>(stateFile(projectSlug), {});
    const project = getProject(projectSlug);
    const authored = project?.plots.find((p) => p.id === plotId);

    const current = saved[plotId] ?? blank(projectSlug, plotId, authored?.status ?? 'available');
    const next: PlotState = {
      ...current,
      ...patch,
      projectSlug,
      plotId,
      updatedAt: new Date().toISOString(),
    };

    saved[plotId] = next;
    writeJson(stateFile(projectSlug), saved);
    return next;
  },

  async listLeads(projectSlug) {
    const all = readJson<Lead[]>(LEADS, []);
    const rows = projectSlug ? all.filter((l) => l.projectSlug === projectSlug) : all;
    return rows.sort((a, b) => b.receivedAt.localeCompare(a.receivedAt));
  },

  async addLead(lead) {
    const all = readJson<Lead[]>(LEADS, []);
    const row: Lead = { ...lead, id: randomUUID(), status: 'new', notes: null };
    all.push(row);
    writeJson(LEADS, all);
    return row;
  },

  async updateLead(id, patch) {
    const all = readJson<Lead[]>(LEADS, []);
    const i = all.findIndex((l) => l.id === id);
    if (i === -1) return;
    all[i] = { ...all[i], ...patch };
    writeJson(LEADS, all);
  },
};
