'use client';

import { useMemo, useState } from 'react';
import type { Project, PlotStatus } from '@/lib/types';
import { STATUS_META, formatINR, plotPrice } from '@/lib/types';
import type { Lead, LeadStatus, PlotState } from '@/lib/store/types';
import { LEAD_STATUS_META } from '@/lib/store/types';
import { HaathiMark } from '@/components/Logo';
import { IconArrow, IconClose, IconSearch, IconWhatsapp } from '@/components/viewer/icons';

const ALL_STATUSES: PlotStatus[] = ['available', 'reserved', 'booked', 'sold'];
const LEAD_STATUSES: LeadStatus[] = ['new', 'contacted', 'visit', 'negotiating', 'won', 'lost'];

export function CrmConsole({
  projects,
  project,
  initialStates,
  initialLeads,
  storeKind,
}: {
  projects: { slug: string; name: string }[];
  project: Project | null;
  initialStates: PlotState[];
  initialLeads: Lead[];
  storeKind: 'supabase' | 'json';
}) {
  const [tab, setTab] = useState<'inventory' | 'leads'>('inventory');
  const [states, setStates] = useState(initialStates);
  const [leads, setLeads] = useState(initialLeads);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<PlotStatus | 'all'>('all');
  const [editing, setEditing] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const stateById = useMemo(() => new Map(states.map((s) => [s.plotId, s])), [states]);
  const plotById = useMemo(
    () => new Map((project?.plots ?? []).map((p) => [p.id, p])),
    [project]
  );

  /* ---------------- numbers the owner actually cares about ---------------- */
  const stats = useMemo(() => {
    const byStatus: Record<PlotStatus, number> = {
      available: 0,
      reserved: 0,
      booked: 0,
      sold: 0,
    };
    let booked = 0;
    let listValue = 0;
    for (const s of states) {
      byStatus[s.status] += 1;
      if (s.status === 'booked' || s.status === 'sold') {
        const plot = plotById.get(s.plotId);
        booked += s.amount ?? (plot ? plotPrice(plot) ?? 0 : 0);
      }
      if (s.status === 'available') {
        const plot = plotById.get(s.plotId);
        listValue += plot ? plotPrice(plot) ?? 0 : 0;
      }
    }
    return { byStatus, booked, listValue, total: states.length };
  }, [states, plotById]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return states
      .filter((s) => (filter === 'all' ? true : s.status === filter))
      .filter((s) => {
        if (!q) return true;
        return (
          s.plotId.toLowerCase().includes(q) ||
          (s.buyerName ?? '').toLowerCase().includes(q) ||
          (s.buyerPhone ?? '').includes(q)
        );
      })
      .sort((a, b) => a.plotId.localeCompare(b.plotId, undefined, { numeric: true }));
  }, [states, filter, query]);

  /* ---------------- mutations ---------------- */
  const savePlot = async (plotId: string, patch: Partial<PlotState>) => {
    if (!project) return;
    setSaving(true);
    setError(null);
    try {
      const r = await fetch('/api/crm/plots', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ project: project.slug, plotId, patch }),
      });
      const d = await r.json();
      if (!d.ok) throw new Error(d.error ?? 'Save failed');
      setStates((prev) => prev.map((s) => (s.plotId === plotId ? d.state : s)));
    } catch (e) {
      setError(String(e instanceof Error ? e.message : e));
    } finally {
      setSaving(false);
    }
  };

  const saveLead = async (id: string, patch: Partial<Lead>) => {
    setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)));
    try {
      await fetch('/api/crm/leads', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, patch }),
      });
    } catch {
      setError('Could not save that lead change');
    }
  };

  if (!project) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-ink-100 px-5 text-center">
        <div>
          <p className="text-sm font-semibold text-ink-900">No projects yet</p>
          <a href="/admin" className="mt-3 inline-block text-sm font-bold text-gold-600 underline">
            Build your first project
          </a>
        </div>
      </main>
    );
  }

  const editState = editing ? stateById.get(editing) : null;
  const editPlot = editing ? plotById.get(editing) : null;

  return (
    <div className="min-h-screen bg-ink-100 text-ink-900">
      {/* ================= header ================= */}
      <header className="sticky top-0 z-30 border-b border-ink-300 bg-white">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2.5">
          <a href="/" className="flex shrink-0 items-center gap-2">
            <HaathiMark className="h-7 w-7 text-gold-600" />
            <span className="hidden text-[13px] font-bold sm:block">Sales CRM</span>
          </a>

          <div className="h-6 w-px bg-ink-300" />

          <select
            value={project.slug}
            onChange={(e) => {
              window.location.href = `/admin/crm?project=${e.target.value}`;
            }}
            className="rounded-lg border border-ink-300 bg-white px-2.5 py-1.5 text-[12px] font-semibold"
          >
            {projects.map((p) => (
              <option key={p.slug} value={p.slug}>
                {p.name}
              </option>
            ))}
          </select>

          <div className="ml-auto flex items-center gap-2">
            <span
              className={`hidden rounded-full px-2.5 py-1 text-[10px] font-bold sm:block ${
                storeKind === 'supabase'
                  ? 'bg-emerald-100 text-emerald-700'
                  : 'bg-amber-100 text-amber-700'
              }`}
              title={
                storeKind === 'supabase'
                  ? 'Changes are saved to Supabase'
                  : 'Saving to local JSON files — set up Supabase for multi-user access'
              }
            >
              {storeKind === 'supabase' ? 'Supabase' : 'Local files'}
            </span>
            <a
              href={`/p/${project.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 rounded-lg border border-ink-300 px-3 py-2 text-[12px] font-semibold hover:bg-ink-100"
            >
              Viewer <IconArrow className="h-3.5 w-3.5" />
            </a>
            <a
              href="/admin"
              className="rounded-lg border border-ink-300 px-3 py-2 text-[12px] font-semibold hover:bg-ink-100"
            >
              Builder
            </a>
          </div>
        </div>

        <div className="mx-auto flex max-w-6xl gap-1 px-4">
          {(['inventory', 'leads'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`relative px-3 py-2.5 text-[13px] font-semibold capitalize transition ${
                tab === t ? 'text-ink-900' : 'text-ink-500 hover:text-ink-700'
              }`}
            >
              {t === 'leads' ? `Leads (${leads.filter((l) => l.status === 'new').length})` : t}
              {tab === t && <span className="absolute inset-x-3 -bottom-px h-0.5 bg-gold-500" />}
            </button>
          ))}
        </div>
      </header>

      {error && (
        <div className="mx-auto max-w-6xl px-4 pt-3">
          <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>
        </div>
      )}

      <main className="mx-auto max-w-6xl px-4 py-5">
        {tab === 'inventory' ? (
          <>
            {/* ---------- stat tiles ---------- */}
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Tile label="Booked value" value={`₹${formatINR(stats.booked)}`} tone="emerald" />
              <Tile label="Available value" value={`₹${formatINR(stats.listValue)}`} tone="ink" />
              <Tile
                label="Sold + booked"
                value={`${stats.byStatus.sold + stats.byStatus.booked} / ${stats.total}`}
                tone="ink"
              />
              <Tile label="Available now" value={String(stats.byStatus.available)} tone="gold" />
            </div>

            {/* ---------- filters ---------- */}
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-2 rounded-lg border border-ink-300 bg-white px-3 py-2">
                <IconSearch className="h-4 w-4 text-ink-400" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Plot, buyer or phone"
                  className="w-44 text-[12px] outline-none"
                />
              </div>
              <button
                onClick={() => setFilter('all')}
                className={`rounded-lg border px-3 py-2 text-[12px] font-semibold ${
                  filter === 'all' ? 'border-ink-900 bg-ink-900 text-white' : 'border-ink-300 bg-white'
                }`}
              >
                All {stats.total}
              </button>
              {ALL_STATUSES.map((s) => (
                <button
                  key={s}
                  onClick={() => setFilter(s)}
                  className={`flex items-center gap-1.5 rounded-lg border px-3 py-2 text-[12px] font-semibold ${
                    filter === s ? 'border-ink-900 bg-ink-900 text-white' : 'border-ink-300 bg-white'
                  }`}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: STATUS_META[s].fill }}
                  />
                  {STATUS_META[s].label} {stats.byStatus[s]}
                </button>
              ))}
            </div>

            {/* ---------- table ---------- */}
            <div className="mt-4 overflow-x-auto rounded-xl border border-ink-300 bg-white">
              <table className="w-full min-w-[720px] text-left text-[13px]">
                <thead className="border-b border-ink-200 bg-ink-50 text-[10px] uppercase tracking-wider text-ink-500">
                  <tr>
                    <th className="px-4 py-2.5 font-bold">Plot</th>
                    <th className="px-4 py-2.5 font-bold">Size</th>
                    <th className="px-4 py-2.5 font-bold">List price</th>
                    <th className="px-4 py-2.5 font-bold">Status</th>
                    <th className="px-4 py-2.5 font-bold">Buyer</th>
                    <th className="px-4 py-2.5 font-bold">Deal value</th>
                    <th className="px-4 py-2.5" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-200">
                  {rows.map((s) => {
                    const plot = plotById.get(s.plotId);
                    const list = plot ? plotPrice(plot) : null;
                    return (
                      <tr key={s.plotId} className="hover:bg-ink-50">
                        <td className="px-4 py-2.5 font-bold">{s.plotId}</td>
                        <td className="px-4 py-2.5 text-ink-600">
                          {plot ? `${plot.areaSqft} sqft` : '—'}
                        </td>
                        <td className="px-4 py-2.5 text-ink-600">
                          {list ? `₹${formatINR(list)}` : '—'}
                        </td>
                        <td className="px-4 py-2.5">
                          <select
                            value={s.status}
                            onChange={(e) =>
                              savePlot(s.plotId, { status: e.target.value as PlotStatus })
                            }
                            className="rounded-md border border-ink-300 px-2 py-1 text-[12px] font-semibold"
                            style={{ color: STATUS_META[s.status].fill }}
                          >
                            {ALL_STATUSES.map((x) => (
                              <option key={x} value={x}>
                                {STATUS_META[x].label}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-4 py-2.5">
                          {s.buyerName ? (
                            <div>
                              <p className="font-semibold">{s.buyerName}</p>
                              {s.buyerPhone && (
                                <p className="text-[11px] text-ink-500">{s.buyerPhone}</p>
                              )}
                            </div>
                          ) : (
                            <span className="text-ink-400">—</span>
                          )}
                        </td>
                        <td className="px-4 py-2.5 font-semibold">
                          {s.amount ? `₹${formatINR(s.amount)}` : '—'}
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <button
                            onClick={() => setEditing(s.plotId)}
                            className="rounded-md border border-ink-300 px-2.5 py-1 text-[11px] font-semibold hover:bg-ink-100"
                          >
                            Edit
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {rows.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-4 py-10 text-center text-ink-500">
                        Nothing matches that filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          /* ================= leads ================= */
          <div className="space-y-2.5">
            {leads.length === 0 && (
              <div className="rounded-xl border border-dashed border-ink-300 bg-white p-10 text-center">
                <p className="text-sm font-semibold">No enquiries yet</p>
                <p className="mt-1.5 text-xs text-ink-500">
                  Every enquiry from the viewer lands here with the plot number attached.
                </p>
              </div>
            )}
            {leads.map((l) => (
              <div key={l.id} className="rounded-xl border border-ink-300 bg-white p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-[15px] font-bold">{l.name}</p>
                      {l.plotId && (
                        <span className="rounded-full bg-ink-900 px-2 py-0.5 text-[10px] font-bold text-white">
                          Plot {l.plotId}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[12px] text-ink-600">
                      {l.phone}
                      {l.budget ? ` · ${l.budget}` : ''}
                    </p>
                    {l.message && (
                      <p className="mt-2 max-w-lg text-[12px] leading-relaxed text-ink-600">
                        {l.message}
                      </p>
                    )}
                    <p className="mt-2 text-[10px] text-ink-400">
                      {new Date(l.receivedAt).toLocaleString('en-IN')}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={l.status}
                      onChange={(e) => saveLead(l.id, { status: e.target.value as LeadStatus })}
                      className="rounded-lg border border-ink-300 px-2.5 py-1.5 text-[12px] font-semibold"
                    >
                      {LEAD_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {LEAD_STATUS_META[s].label}
                        </option>
                      ))}
                    </select>
                    <a
                      href={`https://wa.me/${l.phone.replace(/[^\d]/g, '')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-[12px] font-bold text-white hover:bg-emerald-600"
                    >
                      <IconWhatsapp className="h-4 w-4" />
                      Chat
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* ================= edit drawer ================= */}
      {editState && (
        <PlotDrawer
          state={editState}
          listPrice={editPlot ? plotPrice(editPlot) : null}
          areaSqft={editPlot?.areaSqft ?? null}
          saving={saving}
          onClose={() => setEditing(null)}
          onSave={(patch) => savePlot(editState.plotId, patch)}
        />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */

function Tile({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: 'emerald' | 'gold' | 'ink';
}) {
  const tones = {
    emerald: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    gold: 'border-gold-300 bg-gold-50 text-gold-700',
    ink: 'border-ink-300 bg-white text-ink-900',
  } as const;
  return (
    <div className={`rounded-xl border p-4 ${tones[tone]}`}>
      <p className="text-[10px] font-bold uppercase tracking-wider opacity-70">{label}</p>
      <p className="mt-1 text-xl font-bold tabular-nums">{value}</p>
    </div>
  );
}

function PlotDrawer({
  state,
  listPrice,
  areaSqft,
  saving,
  onClose,
  onSave,
}: {
  state: PlotState;
  listPrice: number | null;
  areaSqft: number | null;
  saving: boolean;
  onClose: () => void;
  onSave: (patch: Partial<PlotState>) => void;
}) {
  const [form, setForm] = useState({
    status: state.status,
    buyerName: state.buyerName ?? '',
    buyerPhone: state.buyerPhone ?? '',
    amount: state.amount != null ? String(state.amount) : '',
    bookedAt: state.bookedAt ?? '',
    agent: state.agent ?? '',
    notes: state.notes ?? '',
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      status: form.status,
      buyerName: form.buyerName.trim() || null,
      buyerPhone: form.buyerPhone.trim() || null,
      amount: form.amount.trim() ? Number(form.amount) : null,
      bookedAt: form.bookedAt || null,
      agent: form.agent.trim() || null,
      notes: form.notes.trim() || null,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onClick={onClose}>
      <form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="sheet-in h-full w-full max-w-[380px] overflow-y-auto bg-white p-5 thin-scroll"
      >
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-xl font-bold">Plot {state.plotId}</h2>
            <p className="mt-0.5 text-xs text-ink-500">
              {areaSqft ? `${areaSqft} sqft` : ''}
              {listPrice ? ` · list ₹${formatINR(listPrice)}` : ''}
            </p>
          </div>
          <button type="button" onClick={onClose} className="rounded p-1 text-ink-500 hover:bg-ink-100">
            <IconClose />
          </button>
        </div>

        <div className="mt-5 space-y-3">
          <Field label="Status">
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value as PlotStatus })}
              className="w-full rounded-lg border border-ink-300 px-3 py-2 text-[13px]"
            >
              {ALL_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {STATUS_META[s].label}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Buyer name">
            <input
              value={form.buyerName}
              onChange={(e) => setForm({ ...form, buyerName: e.target.value })}
              className="w-full rounded-lg border border-ink-300 px-3 py-2 text-[13px]"
            />
          </Field>

          <Field label="Buyer phone">
            <input
              value={form.buyerPhone}
              onChange={(e) => setForm({ ...form, buyerPhone: e.target.value })}
              className="w-full rounded-lg border border-ink-300 px-3 py-2 text-[13px]"
            />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Deal value (₹)">
              <input
                type="number"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                placeholder={listPrice ? String(listPrice) : ''}
                className="w-full rounded-lg border border-ink-300 px-3 py-2 text-[13px]"
              />
            </Field>
            <Field label="Booked on">
              <input
                type="date"
                value={form.bookedAt}
                onChange={(e) => setForm({ ...form, bookedAt: e.target.value })}
                className="w-full rounded-lg border border-ink-300 px-3 py-2 text-[13px]"
              />
            </Field>
          </div>

          <Field label="Sales executive">
            <input
              value={form.agent}
              onChange={(e) => setForm({ ...form, agent: e.target.value })}
              className="w-full rounded-lg border border-ink-300 px-3 py-2 text-[13px]"
            />
          </Field>

          <Field label="Notes">
            <textarea
              rows={4}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Payment plan, documents pending, follow-up date…"
              className="w-full resize-none rounded-lg border border-ink-300 px-3 py-2 text-[13px]"
            />
          </Field>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="mt-5 w-full rounded-xl bg-ink-900 py-3 text-sm font-bold text-white hover:bg-ink-800 disabled:opacity-50"
        >
          {saving ? 'Saving…' : 'Save changes'}
        </button>

        <p className="mt-3 text-[10px] leading-relaxed text-ink-500">
          Status changes go live on the public viewer immediately.
        </p>
      </form>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-ink-500">
        {label}
      </label>
      {children}
    </div>
  );
}
